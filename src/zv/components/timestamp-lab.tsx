'use client'

import { useId, useState } from 'react'
import { GraphTraceControls } from './graph-trace-controls'
import { LabStep } from './lab-step'
import { readOperations, timestampPresets, timestampTrace, type TimestampCase, type TimestampPreset } from './timestamp-lab.trace'
import { withSubscripts as sub } from './transaction-label'
import controlStyles from './sequence-labs.module.css'
import styles from './transaction-lab.module.css'

const presetKeys = Object.keys(timestampPresets) as TimestampPreset[]
const maxTimestamp = 999

const presetNotes: Record<TimestampPreset, string> = {
  gajdos: 'A tankönyv példája: mindkét tranzakció A := A + 1 értéket írna.',
  timestampOnly: 'Kétfázisú zárakkal nem sorosítható: T2-nek a (2) és (3) lépés között fel kell oldania A-t, a (4) és (5) között pedig zárolnia kell B-t.',
  lockingOnly: 'Kétfázisú zárakkal sorosítható, soros ekvivalense T2, T1.',
  neither: 'Kétfázisú zárakkal sem sorosítható: T2-nek fel kellene oldania A RLOCK-ját, majd WLOCK-ot kérnie.',
}

// Book's decision table, 10.9.1. The allowed row uses ≥, since equality means T itself read or wrote A last.
const cases: Record<TimestampCase, { condition: string; result: string }> = {
  1: { condition: 't(T) < R(A) és t(T) < W(A)', result: 'Egy később indult tranzakció már írta A-t, ezért T nem olvashatja.' },
  2: { condition: 't(T) < R(A) és t(T) < W(A)', result: 'Egy később indult tranzakció már olvasta A-t, ezért T nem írhatja.' },
  3: { condition: 't(T) < R(A) és t(T) ≥ W(A)', result: 'T olvashatja A-t, de R(A) nem változik: a későbbi olvasó időbélyege marad.' },
  4: { condition: 't(T) < R(A) és t(T) ≥ W(A)', result: 'Mint (2): egy később indult tranzakció már olvasta A-t.' },
  5: { condition: 't(T) ≥ R(A) és t(T) < W(A)', result: 'Mint (1): egy később indult tranzakció már írta A-t.' },
  6: { condition: 't(T) ≥ R(A) és t(T) < W(A)', result: 'Egy később indult tranzakció már írta A-t, T nem írhatja felül.' },
  read: { condition: 't(T) ≥ R(A) és t(T) ≥ W(A)', result: 'T olvassa A-t, és R(A) := t(T).' },
  write: { condition: 't(T) ≥ R(A) és t(T) ≥ W(A)', result: 'T írja A-t, és W(A) := t(T).' },
}

function presetInputs(preset: TimestampPreset): Record<string, string> {
  return Object.fromEntries(Object.entries(timestampPresets[preset].timestamps).map(([tx, t]) => [tx, String(t)]))
}

function readTimestamps(inputs: Record<string, string>) {
  const values = Object.values(inputs)
  const valid = values.every(value => /^\d+$/.test(value) && Number(value) >= 1 && Number(value) <= maxTimestamp)
    && new Set(values.map(Number)).size === values.length
  return valid ? Object.fromEntries(Object.entries(inputs).map(([tx, value]) => [tx, Number(value)])) : undefined
}

export function TimestampLab({ headingLevel }: { headingLevel?: '3' | '4' } = {}) {
  const Heading = headingLevel === '4' ? 'h4' : 'h3'
  const id = useId()
  const [preset, setPreset] = useState<TimestampPreset>('gajdos')
  const [inputs, setInputs] = useState(() => presetInputs('gajdos'))
  const [index, setIndex] = useState(0)
  const timestamps = readTimestamps(inputs)
  const transactions = Object.keys(inputs)
  const operations = readOperations(timestampPresets[preset].operations)
  const last = operations.length

  function choose(next: TimestampPreset) {
    setPreset(next)
    setInputs(presetInputs(next))
    setIndex(0)
  }

  const setup = <>
    <div className="lab-controls">
      <label htmlFor={id + '-preset'}>Ütemezés</label>
      <select className={controlStyles.select} id={id + '-preset'} value={preset} onChange={event => {
        const key = presetKeys.find(option => option === event.target.value)
        if (key) choose(key)
      }}>
        {presetKeys.map(key => <option key={key} value={key}>{timestampPresets[key].label}</option>)}
      </select>
    </div>
    <p>{sub(presetNotes[preset])}</p>
    <fieldset>
      <legend>Időbélyegek</legend>
      <div className="lab-controls">
        {transactions.map(tx => <label key={tx}>t({sub(tx)})
          <input type="number" min={1} max={maxTimestamp} step={1} value={inputs[tx]}
            aria-invalid={!timestamps || undefined} aria-describedby={timestamps ? undefined : id + '-error'}
            onChange={event => {
              setInputs({ ...inputs, [tx]: event.target.value })
              setIndex(0)
            }} />
        </label>)}
      </div>
      {!timestamps && <p id={id + '-error'} role="alert">Az időbélyegek 1 és {maxTimestamp} közötti, különböző egész számok legyenek.</p>}
    </fieldset>
  </>

  const intro = <p>Időbélyeges R/W modell. Kezdetben minden adategységen R(A) = W(A) = 0. A Thomas-féle írási szabály
    nem része a tankönyvi modellnek: elavult írásnál (6) is abortál a tranzakció.</p>

  if (!timestamps) {
    return <section className="lab" aria-labelledby={id}>
      <Heading id={id}>Időbélyeges ütemező lépésenként</Heading>
      {intro}
      {setup}
    </section>
  }

  const { frames, items, aborted } = timestampTrace(operations, timestamps)
  const frame = frames[index - 1]
  const times = frame?.after ?? Object.fromEntries(items.map(item => [item, { R: 0, W: 0 }]))
  const serialOrder = [...transactions].sort((a, b) => timestamps[a] - timestamps[b])
  const title = (step: number) => {
    if (step === 0) return 'Kezdőállapot'
    const { tx, action, item } = frames[step - 1].operation
    return `${step}. ${sub(tx)} ${action} ${item}`
  }
  const summary = aborted.length
    ? sub(`Abortált: ${aborted.join(', ')}. A megadott időbélyegekkel az ütemezés nem futhat le, időbélyegesen nem sorosítható.`)
    : sub(`Minden művelet engedélyezett. Az ütemezés időbélyegesen sorosítható, soros ekvivalense a növekvő t(T) szerinti sorrend: ${serialOrder.join(', ')}.`)

  let explanation = <p>Az ütemező minden olvasás és írás előtt összeveti t(T)-t az adategység R és W idejével.</p>
  if (frame && frame.outcome.kind === 'skipped') {
    explanation = <p>{sub(`${frame.operation.tx} már abortált, ez a művelete elmarad.`)}</p>
  } else if (frame && frame.outcome.kind === 'decided') {
    const { tx, item } = frame.operation
    const { R, W } = frame.before[item]
    const rule = cases[frame.outcome.case]
    const label = typeof frame.outcome.case === 'number' ? `(${frame.outcome.case})` : 'Engedélyezett sor'
    explanation = <>
      <p>{sub(`t(${tx}) = ${timestamps[tx]}, R(${item}) = ${R}, W(${item}) = ${W}.`)}</p>
      <p>{label} · {rule.condition}</p>
      <p><strong>{frame.outcome.abort ? sub(`Abort ${tx}.`) : 'Engedélyezett.'}</strong> {rule.result}</p>
    </>
  }

  return <section className="lab" aria-labelledby={id}>
    <Heading id={id}>Időbélyeges ütemező lépésenként</Heading>
    {intro}
    {setup}
    <GraphTraceControls index={index} last={last} onMove={setIndex} onReset={() => choose(preset)} />
    <LabStep title={title(index)} progress={{ index, last }} next={index < last ? title(index + 1) : undefined}
      visual={<div className="table-scroll" tabIndex={0} role="region" aria-label="Olvasási és írási idők">
        <table className={styles.times}>
          <caption>{frame ? 'Időbélyegek a lépés előtt → után' : 'Kezdeti időbélyegek'}</caption>
          <thead><tr><th scope="col">Adategység</th><th scope="col">R</th><th scope="col">W</th></tr></thead>
          <tbody>{items.map(item => {
            const before = frame?.before[item] ?? times[item]
            const after = times[item]
            return <tr key={item}>
              <th scope="row">{item}</th>
              <td data-changed={before.R !== after.R || undefined}>{before.R === after.R ? after.R : `${before.R} → ${after.R}`}</td>
              <td data-changed={before.W !== after.W || undefined}>{before.W === after.W ? after.W : `${before.W} → ${after.W}`}</td>
            </tr>
          })}</tbody>
        </table>
      </div>}>
      {explanation}
      {index === last && <p>{summary}</p>}
    </LabStep>
    <div className={`table-scroll ${styles.schedule}`} tabIndex={0} role="region" aria-label="Az ütemezés">
      <table>
        <caption>Ütemezés időbélyegekkel</caption>
        <thead><tr><th scope="col">Lépés</th>{transactions.map(tx => <th scope="col" key={tx}>{sub(tx)} · t = {timestamps[tx]}</th>)}</tr></thead>
        <tbody>{frames.map(({ step, operation, outcome }) => {
          const done = step <= index
          return <tr key={step} aria-current={step === index ? 'step' : undefined} data-future={!done || undefined}>
            <th scope="row">{step}.</th>
            {transactions.map(tx => {
              if (tx !== operation.tx) return <td key={tx} />
              const text = `${operation.action} ${operation.item}`
              if (!done) return <td key={tx}>{text}</td>
              if (outcome.kind === 'skipped') return <td key={tx} data-skipped>{text}<small>{sub(tx)} már abortált</small></td>
              return <td key={tx} data-abort={outcome.abort || undefined}>{text}
                <small>{outcome.abort ? `abort · (${outcome.case})` : typeof outcome.case === 'number' ? `(${outcome.case}) · engedélyezett` : 'engedélyezett'}</small>
              </td>
            })}
          </tr>
        })}</tbody>
      </table>
    </div>
    <details className="recap">
      <summary>Teljes levezetés léptetés nélkül</summary>
      <ol>{frames.map(({ step, operation, outcome }) => <li key={step}>
        {sub(`${operation.tx} ${operation.action} ${operation.item}`)} · {outcome.kind === 'skipped' ? 'elmarad, a tranzakció már abortált'
          : `${typeof outcome.case === 'number' ? `(${outcome.case})` : 'engedélyezett sor'} · ${outcome.abort ? 'abort' : 'végrehajtva'}`}
      </li>)}</ol>
      <p>{summary}</p>
    </details>
  </section>
}
