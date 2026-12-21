'use client'

import { useId, useMemo, useState } from 'react'
import { observedStability, readArray, sortingNames, sortingStability, sortTrace, type SortFrame } from '@/lib/sequence-algorithms'
import { GraphTraceControls, useTracePlayback } from './graph-trace-controls'
import base from './graph-algorithm-lab.module.css'
import styles from './sequence-labs.module.css'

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
        return <li key={i} data-position={state}>
          <span className="sr-only">{i}. index{state && `, ${state}`}: </span>{entry.value}
          {duplicates.has(entry.value) && <small className={styles.arrayIndex}>eredeti {entry.originalIndex + 1}.</small>}
          {state === 'pivot' && <small className={styles.arrayIndex}>pivot</small>}
        </li>
      })}
    </ol>
    {frame.buffer && <p>Az összefésülés segédtömbje: {frame.buffer.map(entry => entry.value).join(', ')}.</p>}
    {frame.held && <p>Félretett elem: {frame.held.value} (eredeti {frame.held.originalIndex + 1}.).</p>}
  </>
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
