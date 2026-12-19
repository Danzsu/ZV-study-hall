'use client'

import { useId, useState } from 'react'
import { attributes, classifyKey, closureTrace, dependencies } from '@/lib/attribute-closure'
import { GraphTraceControls } from './graph-trace-controls'

const messages = {
  incomplete: 'A kezdőhalmaz nem szuperkulcs.',
  superkey: 'A kezdőhalmaz szuperkulcs. Legalább egy attribútum elhagyható.',
  candidate: 'A kezdőhalmaz jelölt kulcs. Bármely attribútum elhagyásával hiányos lesz a lezárás.',
}

function showSet(values: readonly string[]) {
  return values.length ? `{${values.join(', ')}}` : '∅'
}

export function AttributeClosureLab() {
  const title = useId()
  const [selected, setSelected] = useState<(typeof attributes[number])[]>(['A'])
  const [index, setIndex] = useState(0)
  const steps = closureTrace(selected)
  const frame = steps[index]
  const last = steps.length - 1

  return <section className="lab" aria-labelledby={title}>
    <h3 id={title}>Attribútumlezárás lépésenként</h3>
    <p>Séma: R(A, B, C, D). Függőségek: {dependencies.map(({ from, to }) => `${from} → ${to}`).join(', ')}.</p>
    <fieldset>
      <legend>Kezdő attribútumok</legend>
      <div className="lab-controls">
        {attributes.map(attribute => <label key={attribute}>
          <input type="checkbox" checked={selected.includes(attribute)} onChange={event => {
            setSelected(event.target.checked ? [...selected, attribute] : selected.filter(item => item !== attribute))
            setIndex(0)
          }} />{attribute}
        </label>)}
      </div>
    </fieldset>
    <div role="status">
      <p><strong>{index}. lépés / {last}. A lezárás eddig {showSet(frame.known)}.</strong></p>
      {frame.applied && <p>Az alkalmazott függőség {frame.applied.from} → {frame.applied.to}.</p>}
      {index === last && <p>{messages[classifyKey(selected)]}</p>}
    </div>
    <GraphTraceControls index={index} last={last} onMove={setIndex} />
  </section>
}
