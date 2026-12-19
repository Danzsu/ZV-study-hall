'use client'

import { useId, useState } from 'react'
import { rowLockTrace } from '@/lib/row-lock-trace'
import { GraphTraceControls, GraphTraceStatus } from './graph-trace-controls'

export function RowLockLab({ headingLevel }: { headingLevel?: '3' | '4' } = {}) {
  const Heading = headingLevel === '4' ? 'h4' : 'h3'
  const id = useId()
  const [outcome, setOutcome] = useState<'commit' | 'rollback'>('commit')
  const [index, setIndex] = useState(0)
  const frames = rowLockTrace(outcome)
  const last = frames.length - 1
  const frame = frames[index]

  return <section className="lab" aria-labelledby={id}>
    <Heading id={id}>Két tranzakció egy soron</Heading>
    <p>T₁ 30-at, T₂ 20-at adna a készlethez. Figyeld meg a commitolt és a még nem commitolt értéket.</p>
    <label htmlFor={id + '-outcome'}>T₁ befejezése</label>{' '}
    <select id={id + '-outcome'} value={outcome} onChange={event => {
      setOutcome(event.target.value === 'rollback' ? 'rollback' : 'commit')
      setIndex(0)
    }}>
      <option value="commit">COMMIT</option>
      <option value="rollback">ROLLBACK</option>
    </select>
    <GraphTraceControls index={index} last={last} onMove={setIndex} />
    <GraphTraceStatus title={frame.title} progress={{ index, last }}>
      <p>{frame.action}</p>
    </GraphTraceStatus>
    <div className="table-scroll" tabIndex={0} role="region" aria-label="A sor állapota a kiválasztott lépésben">
      <table>
        <caption>A készlet sorának állapota</caption>
        <tbody>
          <tr><th scope="row">Commitolt készlet</th><td>{frame.committed}</td></tr>
          <tr><th scope="row">Nem commitolt készlet</th><td>{frame.pending ?? 'Nincs'}</td></tr>
          <tr><th scope="row">A sorzár birtokosa</th><td>{frame.owner ?? 'Nincs'}</td></tr>
          <tr><th scope="row">Várakozás</th><td>{frame.waiting ? 'T₂ vár T₁-re' : 'Nincs'}</td></tr>
        </tbody>
      </table>
    </div>
  </section>
}
