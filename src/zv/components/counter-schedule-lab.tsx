'use client'

import { useId, useState } from 'react'
import { counterSchedule } from '@/lib/counter-schedule'
import { GraphTraceControls } from './graph-trace-controls'
import { LabStep } from './lab-step'
import styles from './software-trace.module.css'

export function CounterScheduleLab({ headingLevel }: { headingLevel?: '3' | '4' } = {}) {
  const Heading = headingLevel === '4' ? 'h4' : 'h3'
  const id = useId()
  const [useLock, setUseLock] = useState(false)
  const [index, setIndex] = useState(0)
  const frames = counterSchedule(useLock)
  const last = frames.length - 1
  const frame = frames[index]
  const prev = frames[Math.max(0, index - 1)]
  const cells = [
    ['T₁ helyi', prev.local['T₁'], frame.local['T₁']],
    ['Közös számláló', prev.shared, frame.shared],
    ['T₂ helyi', prev.local['T₂'], frame.local['T₂']],
    ...(useLock ? [['Zár birtokosa', prev.owner, frame.owner], ['Várakozó', prev.waiting, frame.waiting]] : []),
  ]

  return <section className="lab" aria-labelledby={id}>
    <Heading id={id}>Két szál növeli a számlálót</Heading>
    <p>A két rögzített ütemezés ugyanazt a két növelést mutatja. Kövesd, mikor változik a közös érték.</p>
    <label htmlFor={id + '-mode'}>Védelem</label>{' '}
    <select className={styles.select} id={id + '-mode'} value={useLock ? 'lock' : 'unlocked'} onChange={event => {
      setUseLock(event.target.value === 'lock')
      setIndex(0)
    }}>
      <option value="unlocked">Zárolás nélkül</option>
      <option value="lock">Közös zár használatával</option>
    </select>
    <GraphTraceControls index={index} last={last} onMove={setIndex} />
    <LabStep title={frame.title} progress={{index, last}} next={frames[index + 1]?.title} visual={
      <figure className={styles.figure}><figcaption>Helyi és megosztott állapot</figcaption><div className={styles.nodes}>
        {cells.map(([label, before, after]) => <div key={label} aria-current={before !== after ? 'step' : undefined}>
          <small>{label}</small><b>{before !== after ? `${before ?? '—'} → ${after ?? '—'}` : after ?? '—'}</b>
        </div>)}
      </div>{!useLock && index === last && <p>Második visszaírás · {prev.shared} → {frame.shared}. T₂ a korábban beolvasott példányából számolt.</p>}</figure>}>
      <p>{frame.description}</p>
      {index === last && <p>{useLock ? 'Mindkét növelés érvényesült.' : 'Ebben az ütemezésben az egyik növelés elveszett.'}</p>}
    </LabStep>
    <div className="table-scroll" tabIndex={0} role="region" aria-label="A számláló és a szálak állapota">
      <table>
        <caption>Állapot a kiválasztott lépésben</caption>
        <tbody>
          <tr><th scope="row">Közös számláló</th><td>{frame.shared}</td></tr>
          <tr><th scope="row">T₁ helyi értéke</th><td>{frame.local['T₁'] ?? 'Még nem olvasott'}</td></tr>
          <tr><th scope="row">T₂ helyi értéke</th><td>{frame.local['T₂'] ?? 'Még nem olvasott'}</td></tr>
          <tr><th scope="row">Zár birtokosa</th><td>{frame.owner ?? 'Nincs'}</td></tr>
          <tr><th scope="row">Zárra vár</th><td>{frame.waiting ?? 'Senki'}</td></tr>
        </tbody>
      </table>
    </div>
  </section>
}
