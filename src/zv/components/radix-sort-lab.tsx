'use client'

import { useId, useMemo, useState } from 'react'
import { decimalRadixTrace, readArray } from '@/lib/sequence-algorithms'
import { LabStep } from './lab-step'
import { GraphTraceControls } from './graph-trace-controls'
import base from './graph-algorithm-lab.module.css'
import styles from './sequence-labs.module.css'

const sample = '214, 101, 214, 132, 205'
const places = ['Egyesek', 'Tízesek', 'Százasok']

export function RadixSortLab({ initialValues = sample }: { initialValues?: string }) {
  const id = useId()
  const [input, setInput] = useState(initialValues)
  const [index, setIndex] = useState(0)
  const frames = useMemo(() => {
    const values = readArray(input, 8)
    return values ? decimalRadixTrace(values) : []
  }, [input])
  const frame = frames[index]
  const last = frames.length - 1
  const duplicates = new Set(frames[0]?.entries.filter(({ value }, i, entries) =>
    entries.findIndex(entry => entry.value === value) < i).map(entry => entry.value))

  function edit(value: string) {
    setInput(value)
    setIndex(0)
  }

  return <section className={`lab ${base.lab}`} aria-labelledby={`${id}-title`}>
    <h3 id={`${id}-title`}>Radixrendezés lépésenként</h3>
    <div className={base.editor}>
      <div>
        <label htmlFor={`${id}-input`}>Rendezendő kulcsok</label>
        <input id={`${id}-input`} value={input} maxLength={60} spellCheck={false}
          aria-invalid={!frame || undefined} aria-describedby={`${id}-help`}
          onChange={event => edit(event.target.value)} />
        <p id={`${id}-help`} role={frame ? undefined : 'alert'}>
          Adj meg 1–8 egész számot 0 és 999 között, vesszővel vagy szóközzel elválasztva.
        </p>
      </div>
      <button className="button" type="button" onClick={() => edit(initialValues)}>Példa visszaállítása</button>
    </div>
    {frame && <>
      <GraphTraceControls index={index} last={last} onMove={setIndex} />
      <LabStep visual={<>{frame.place !== null && <dl className={styles.radixBuckets} aria-label="Nem üres ládák kiolvasási sorrendben">
        {frame.buckets.map((bucket, digit) => bucket.length > 0 && <div key={digit}>
          <dt>{digit}. láda</dt>
          <dd>{bucket.map(({ value, originalIndex }) =>
            duplicates.has(value) ? `${value} (${originalIndex + 1}.)` : String(value)).join(', ')}</dd>
        </div>)}
      </dl>}
      <ol className="number-strip" aria-label="A kulcsok aktuális sorrendje">
        {frame.entries.map(({ value, originalIndex }, position) => {
          const previous = index > 0 ? frames[index-1].entries.findIndex(entry => entry.originalIndex === originalIndex) : position
          const written = String(value).padStart(last, '0')
          const active = frame.place === null ? -1 : written.length - frame.place - 1
          return <li key={originalIndex}>
            {active < 0 ? written : <>{written.slice(0, active)}<span className={styles.radixDigit}>
              {written[active]}</span>{written.slice(active + 1)}</>}
            {duplicates.has(value) && <small className={styles.arrayIndex}>eredeti {originalIndex + 1}.</small>}
            {previous !== position && <small className={styles.arrayIndex}>{previous + 1}. → {position + 1}. hely</small>}
          </li>
        })}
      </ol></>} next={index < last ? places[index] + ' szerinti szétosztás' : undefined} progress={{ index, last }}
        title={frame.place === null ? 'Kiinduló sorrend' : `${places[frame.place]} menete`}>
        <p>{frame.place === null
          ? 'Tízes alapban az egyesekkel kezdünk.'
          : 'A ládákat növekvő számmal olvassuk ki. Egy ládán belül a beérkezési sorrend marad.'}
        {index === last && ' A rendezés kész.'}</p>
      </LabStep>
    </>}
  </section>
}
