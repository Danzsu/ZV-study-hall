'use client'

import { useId, useMemo, useState, useSyncExternalStore } from 'react'
import { TraceInstruction, TraceProgram } from './trace-instruction'
import { binarySearchTrace, observedStability, readArray, sortingNames, sortingStability, sortTrace, type SortAlgorithm, type SortFrame } from '@/lib/sequence-algorithms'
import { GraphTraceControls, LabHistory, useTracePlayback } from './graph-trace-controls'
import { SortDiagram, sortingGuide } from './sort-diagram'
import base from './graph-algorithm-lab.module.css'
import styles from './sequence-labs.module.css'

const subscribeToReadiness = () => () => {}
const clientIsReady = () => true
const serverIsReady = () => false

export function BinarySearch({ values, target, allowTargetChange }: {
  values: readonly number[]; target: number; allowTargetChange: boolean
}) {
  const id = useId()
  const sample = values.join(', ')
  const [arrayInput, setArrayInput] = useState(sample)
  const [targetInput, setTargetInput] = useState(String(target))
  const [index, setIndex] = useState(0)
  const array = useMemo(() => readArray(arrayInput, 24), [arrayInput])
  const numericTarget = Number(targetInput)
  const goal = targetInput.trim() && Number.isSafeInteger(numericTarget) ? numericTarget : null
  let arrayError = ''
  if (!array) arrayError = 'Adj meg 1–24 egész számot, vesszővel vagy szóközzel elválasztva.'
  else if (array.some((value, i) => i > 0 && value < array[i - 1])) arrayError = 'A bináris kereséshez a tömb legyen nemcsökkenő sorrendben.'
  const steps = useMemo(() => array && !arrayError && goal !== null ? binarySearchTrace(array, goal) : [],
    [array, arrayError, goal])
  const frame = steps[index]
  const player = useTracePlayback(index, steps.length - 1, setIndex, 1800)

  return <section className={`lab ${base.lab}`} aria-label="Bináris keresés szimulációja">
    <h3>Keresd meg a célértéket</h3>
    <div className={base.editor}>
      <div>
        <label htmlFor={`${id}-values`}>Keresési tömb</label>
        <input id={`${id}-values`} value={arrayInput} maxLength={520} spellCheck={false}
          aria-invalid={Boolean(arrayError) || undefined}
          aria-describedby={arrayError ? `${id}-array-error` : undefined}
          onChange={event => { setArrayInput(event.target.value); player.move(0) }} />
        {arrayError && <p id={`${id}-array-error`} role="alert">{arrayError}</p>}
      </div>
      <div>
        <label htmlFor={`${id}-goal`}>Célérték</label>
        <input id={`${id}-goal`} type="number" step={1} value={targetInput} readOnly={!allowTargetChange}
          aria-invalid={goal === null || undefined}
          aria-describedby={goal === null ? `${id}-goal-error` : undefined}
          onChange={event => { setTargetInput(event.target.value); player.move(0) }} />
        {goal === null && <p id={`${id}-goal-error`} role="alert">Adj meg egy egész célértéket.</p>}
      </div>
      <button className="button" type="button" onClick={() => {
        setArrayInput(sample)
        setTargetInput(String(target))
        player.move(0)
      }}>Példa visszaállítása</button>
    </div>
    {array && frame && <>
      <GraphTraceControls {...player.controls} resetLabel="Újrakezdés" />
      <p className={base.feedback} role="status"><strong>{index}/{steps.length - 1}. lépés. </strong>{frame.message}</p>
      <ol className={`number-strip ${styles.binary}`} aria-label="Rendezett tömb">
        {array.map((value, i) => {
          const state = frame.mid === i ? (frame.found ? 'találat' : 'vizsgált elem')
            : i >= frame.low && i <= frame.high ? 'tartományban' : 'kizárva'
          return <li key={i} data-position={state}>
            <span className="sr-only">{state}, </span>{value}<small className={styles.arrayIndex}>{i}. index</small>
          </li>
        })}
      </ol>
      <p>{frame.low <= frame.high ? `Megmaradt tartomány: ${frame.low}–${frame.high}. index.` : 'A keresési tartomány üres.'}
        {frame.mid !== null && ` Vizsgált index: ${frame.mid}.`}</p>
      <LabHistory index={index} onMove={player.move} onPause={() => player.setPlaying(false)} describe={i => steps[i].message} />
    </>}
  </section>
}

const sortSample = '4, 2, 4, 1, 3'

function SortingInput({ id, value, valid, onChange }: {
  id: string; value: string; valid: boolean; onChange: (value: string) => void
}) {
  return <div>
    <label htmlFor={id}>Rendezendő tömb</label>
    <input id={id} value={value} maxLength={350} spellCheck={false}
      aria-invalid={!valid || undefined} aria-describedby={`${id}-help`}
      onChange={event => onChange(event.target.value)} />
    <p id={`${id}-help`} role={valid ? undefined : 'alert'}>Adj meg 1–16 egész számot, vesszővel vagy szóközzel elválasztva.</p>
  </div>
}

function SortingFrame({ frame, duplicates }: { frame: SortFrame; duplicates: ReadonlySet<number> }) {
  return <>
    <ol className={`number-strip ${styles.numberStrip}`} aria-label="A tömb aktuális állapota">
      {frame.entries.map((entry, i) => {
        const state = frame.pivot === i ? 'pivot' : frame.compared.includes(i) ? 'vizsgált elem' : undefined
        const finalized = frame.finalFrom !== undefined && i >= frame.finalFrom
        return <li key={i} data-position={state} data-finalized={finalized || undefined}>
          <span className="sr-only">{i}. index{state && `, ${state}`}: </span>{entry.value}
          {duplicates.has(entry.value) && <small className={styles.arrayIndex}>eredeti {entry.originalIndex + 1}.</small>}
          {state === 'pivot' && <small className={styles.arrayIndex}>pivot</small>}
          {finalized && <small className={styles.arrayIndex}>végleges</small>}
        </li>
      })}
    </ol>
    {frame.buffer && <p>Az összefésülés segédtömbje: {frame.buffer.map(entry => entry.value).join(', ')}.</p>}
    {frame.held && <p>Félretett elem: {frame.held.value} (eredeti {frame.held.originalIndex + 1}.).</p>}
  </>
}

export function SortingLab({ initial, initialValues = sortSample }: { initial: SortAlgorithm; initialValues?: string }) {
  const ready = useSyncExternalStore(subscribeToReadiness, clientIsReady, serverIsReady)
  const id = useId()
  const [algorithm, setAlgorithm] = useState(initial)
  const [input, setInput] = useState(initialValues)
  const [index, setIndex] = useState(0)
  const [delay, setDelay] = useState(900)
  const values = useMemo(() => readArray(input, 16), [input])
  const steps = useMemo(() => values ? sortTrace(values, algorithm) : [], [values, algorithm])
  const frame = steps[index]
  const duplicates = new Set(values?.filter((value, i) => values.indexOf(value) !== i))

  const last = steps.length - 1
  const { controls, move, setPlaying } = useTracePlayback(index, last, setIndex, delay)

  const guide = sortingGuide[algorithm]
  const program = {
    lines: ['Olvasd be a tömböt.', ...guide.lines, 'Add vissza a rendezett tömböt.'],
    active: frame?.codeLine === undefined ? (index === 0 ? 0 : guide.lines.length + 1) : frame.codeLine + 1,
  }
  const previous = steps[index - 1]
  const changed = frame?.entries.flatMap((item, i) => previous && previous.entries[i].originalIndex !== item.originalIndex ? [i] : []) ?? []

  return <section className={`lab ${base.lab}`} aria-labelledby={`${id}-title`}>
    <h3 id={`${id}-title`}>Rendezési labor</h3>
    <fieldset className={styles.sortControls} disabled={!ready} aria-label="Rendezés beállítása és léptetése">
      <div className={`${base.editor} ${styles.sortEditor}`}>
        <div>
          <label htmlFor={`${id}-order`}>Rendezési algoritmus</label>
          <select id={`${id}-order`} className={styles.select} value={algorithm} onChange={event => {
            setAlgorithm(event.target.value as SortAlgorithm)
            move(0)
          }}>
            {Object.entries(sortingNames).map(([key, title]) => <option key={key} value={key}>{title}</option>)}
          </select>
        </div>
        <SortingInput id={`${id}-input`} value={input} valid={Boolean(values)}
          onChange={value => { setInput(value); move(0) }} />
        <button className="button" type="button" onClick={() => {
          setInput(initialValues)
          setAlgorithm(initial)
          move(0)
        }}>Példa visszaállítása</button>
      </div>
      {frame && <div className={styles.sortStep}>
        <GraphTraceControls {...controls} workspace={{
          visual: <SortDiagram domain={values!} frame={frame} previous={previous} algorithm={algorithm}
            changed={changed} finished={index === steps.length - 1} />,
          status: <p className={base.feedback} role="status" aria-atomic="true">
            <strong>{index}/{steps.length - 1}. lépés. </strong>{frame.message}
            <TraceInstruction {...program} />
          </p>,
          speed: <label className={base.speed}>Tempó
            <select className={styles.select} value={delay} onChange={event => setDelay(Number(event.target.value))}>
              <option value={1500}>Lassú</option><option value={900}>Normál</option><option value={450}>Gyors</option>
            </select>
          </label>,
        }} />
      </div>}
    </fieldset>
    <noscript><p>A léptethető rendezéshez engedélyezni kell a JavaScriptet. A lecke kidolgozott példája végigvezeti a műveleteket.</p></noscript>
    {frame && <>
      <div className={styles.reason}>
        <p>Összehasonlítások: <b>{frame.comparisons}</b>. Tömbírások: <b>{frame.writes}</b>.{frame.range && ` Aktuális rész: ${frame.range[0]}–${frame.range[1]}. index.`}</p>
        <SortingFrame frame={frame} duplicates={duplicates} />
        {duplicates.size > 0 && <small>Az egyenlő kulcsok alatt az eredeti sorszámuk látszik.</small>}
      </div>
      <LabHistory index={index} onMove={move} onPause={() => setPlaying(false)} describe={i => steps[i].message} />
      <TraceProgram {...program} className={base.code} />
      <p><strong>Időigény</strong> {guide.time}. <strong>Segédtár</strong> {guide.space}. {sortingStability[algorithm] ? 'Stabil' : 'Nem stabil'} rendezés.</p>
    </>}
  </section>
}

const comparisonSample = '2, 2, 1'
const comparedSorts = ['insertion', 'merge', 'quick'] as const

export function SortingComparison() {
  const id = useId()
  const [input, setInput] = useState(comparisonSample)
  const [index, setIndex] = useState(0)
  const values = useMemo(() => readArray(input, 16), [input])
  const runs = useMemo(() => values ? comparedSorts.map(algorithm => ({ algorithm, frames: sortTrace(values, algorithm) })) : [], [values])
  const last = runs.reduce((longest, { frames }) => Math.max(longest, frames.length - 1), 0)
  const duplicates = new Set(values?.filter((value, i) => values.indexOf(value) !== i))
  const { controls, move } = useTracePlayback(index, last, setIndex, 850)

  function edit(value: string) {
    setInput(value)
    move(0)
  }

  return <section className={`lab ${base.lab} ${styles.comparison}`} aria-labelledby={`${id}-title`}>
    <h3 id={`${id}-title`}>Rendezések összehasonlítása</h3>
    <div className={`${base.editor} ${styles.singleInput}`}>
      <SortingInput id={`${id}-input`} value={input} valid={Boolean(values)} onChange={edit} />
      <button className="button" type="button" onClick={() => edit(comparisonSample)}>Példa visszaállítása</button>
    </div>
    {runs.length > 0 && <>
      <p>Minden lépés a még futó rendezéseket viszi előre. A zárójel az adott lépés növekményét mutatja. Egy csere a fő tömbben két írás.</p>
      <GraphTraceControls {...controls} />
      <p role="status" aria-atomic="true">{index === last ? 'Mindhárom rendezés kész.' : `Közös bemutatási lépés: ${index}/${last}.`}
        {duplicates.size > 0 && ' Az egyenlő kulcsok alatt az eredeti sorszámot látod.'}</p>
      <div className={styles.comparisonGrid} role="region" aria-label="Egymás melletti futtatások">
          {runs.map(({ algorithm, frames }) => {
            const ownLast = frames.length - 1
            const ownIndex = Math.min(index, ownLast)
            const frame = frames[ownIndex]
            const finished = ownIndex === ownLast
            const observed = finished ? observedStability(frame.entries) : null
            const previous = frames[Math.max(0, Math.min(ownLast, index - 1))]
            return <section className={styles.comparisonCard} key={algorithm} aria-labelledby={`${id}-${algorithm}`}>
              <h4 id={`${id}-${algorithm}`}>{sortingNames[algorithm]}</h4>
              <SortingFrame frame={frame} duplicates={duplicates} />
              <p className={base.feedback}><strong>{ownIndex}/{ownLast}. lépés. </strong>{frame.message}</p>
              <dl className={styles.comparisonMetrics}>
                <div><dt>Összehasonlítások</dt><dd>{frame.comparisons}
                  {frame.comparisons>previous.comparisons && <small> (+{frame.comparisons-previous.comparisons})</small>}</dd></div>
                <div><dt>Tömbírások</dt><dd>{frame.writes}
                  {frame.writes>previous.writes && <small> (+{frame.writes-previous.writes})</small>}</dd></div>
                <div><dt>Algoritmus stabilitása</dt><dd>{sortingStability[algorithm] ? 'Stabil' : 'Nem stabil'}</dd></div>
                {finished && <div><dt>Egyenlő kulcsok ebben a futásban</dt><dd>{duplicates.size === 0 ? 'Nincs egyenlő kulcs'
                  : observed ? 'Sorrendjük megmaradt' : 'Sorrendjük felcserélődött'}</dd></div>}
              </dl>
            </section>
          })}
      </div>
    </>}
  </section>
}
