'use client'

import { useId, useState } from 'react'
import { dependencies, traceBinaryDecomposition } from '@/lib/attribute-closure'
import { GraphTraceControls, GraphTraceStatus } from './graph-trace-controls'

const left = ['A', 'B'] as const
const choices = {
  ACD: ['A', 'C', 'D'],
  BCD: ['B', 'C', 'D'],
} as const

export function LosslessJoinLab() {
  const title = useId()
  const [choice, setChoice] = useState<keyof typeof choices>('ACD')
  const [index, setIndex] = useState(0)
  const { common, steps, coversLeft, coversRight } = traceBinaryDecomposition(left, choices[choice])
  const last = steps.length + 1
  const frame = steps[index - 1]

  return <section className="lab" aria-labelledby={title}>
    <h3 id={title}>Veszteségmentes felbontás ellenőrzése</h3>
    <p>R(A, B, C, D) · F = {'{'}{dependencies.map(({ from, to }) => `${from} → ${to}`).join(', ')}{'}'}</p>
    <div className="lab-controls">
      <label>
        Felbontás{' '}
        <select value={choice} onChange={event => {
          setChoice(event.target.value === 'BCD' ? 'BCD' : 'ACD')
          setIndex(0)
        }}>
          <option value="ACD">AB és ACD</option>
          <option value="BCD">AB és BCD</option>
        </select>
      </label>
    </div>
    <GraphTraceStatus title={index === 0 ? 'Közös attribútumok' : index === last ? 'Döntés' : 'Attribútumlezárás'}
      progress={{ index, last }}>
      {index === 0 && <p>AB ∩ {choice} = {'{'}{common.join(', ')}{'}'}</p>}
      {frame && <>
        <p>A lezárás aktuális halmaza {'{'}{frame.known.join(', ')}{'}'}.</p>
        <p>{frame.applied ? `Alkalmazott függés: ${frame.applied.from} → ${frame.applied.to}.` : 'Indulj a közös attribútumokból.'}</p>
      </>}
      {index === last && <>
        <p>{common.join('')}⁺ = {'{'}{steps[steps.length - 1].known.join(', ')}{'}'}. Az AB sémát {coversLeft ? 'lefedi' : 'nem fedi le'}, a {choice} sémát {coversRight ? 'lefedi' : 'nem fedi le'}.</p>
        <p><strong>A felbontás {coversLeft || coversRight ? 'veszteségmentes' : 'veszteséges'}.</strong></p>
      </>}
    </GraphTraceStatus>
    <GraphTraceControls index={index} last={last} onMove={setIndex} />
  </section>
}
