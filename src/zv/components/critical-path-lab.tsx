'use client'

import { useId, useState } from 'react'
import { criticalPathSchedule, type ScheduleDurations } from '@/lib/critical-path'
import { GraphTraceControls } from './graph-trace-controls'
import { LabStep } from './lab-step'
import styles from './software-trace.module.css'
import { LessonHorizontalScroll } from './lesson-horizontal-scroll'
import table from './trace-table.module.css'

export function CriticalPathLab({ durations }: { durations: ScheduleDurations }) {
  const id = useId()
  const [adapter, setAdapter] = useState(durations.adapter)
  const [index, setIndex] = useState(0)
  const { rows, finish, criticalPaths } = criticalPathSchedule({ ...durations, adapter })
  const last = rows.length * 2
  const forward = index <= rows.length
  const current = rows[forward ? index - 1 : last - index]
  const options = [...new Set([durations.adapter, durations.rules, durations.rules + 1])].sort((a, b) => a - b)

  return <section className="lab" aria-labelledby={id}>
    <h3 id={id}>A kritikus út kiszámítása</h3>
    <p>A után B és C párhuzamosan futhat. D mindkettőre vár. Módosítsd C időtartamát, és figyeld meg a tartalékokat.</p>
    <label htmlFor={id + '-duration'}>C időtartama</label>{' '}
    <select className={styles.select} id={id + '-duration'} value={adapter} onChange={event => {
      setAdapter(Number(event.target.value))
      setIndex(0)
    }}>
      {options.map(days => <option key={days} value={days}>{days} nap</option>)}
    </select>
    <GraphTraceControls index={index} last={last} onMove={setIndex} />
    <LabStep title={current ? `${forward ? 'Előreszámolás' : 'Hátraszámolás'} · ${current.activity}` : 'Kezdőállapot'}
      visual={<figure className={styles.figure}><figcaption>Feladatok és függőségeik</figcaption><div className={`${styles.nodes} ${styles.dependencies}`}>
        {rows.map((row,i) => <div key={row.activity} aria-current={row === current ? 'step' : undefined}>
          <b>{row.activity} · {row.duration} nap</b>
          <small>{row.activity === 'A' ? 'Projektkezdés' : row.activity === 'D' ? '↓ B és C után' : '↓ A után'}</small>
          <small>{index > i ? 'Korán: ' + row.es + '–' + row.ef : 'Időpontja nyitott'}</small>
          {index >= last-i && <small>Későn: {row.ls}–{row.lf} · tartalék {row.slack}</small>}
          {row === current && <strong>{forward ? 'Most: ES, EF' : 'Most: LS, LF'}</strong>}
        </div>)}</div></figure>}
      next={index < last ? (index < rows.length ? 'Előreszámolás · ' + rows[index].activity : 'Hátraszámolás · ' + rows[last-index-1].activity) : undefined}
      progress={{ index, last }}>
      {current && (forward
        ? <p>ES = {current.es} ({current.esRule}). EF = {current.es} + {current.duration} = {current.ef} nap.</p>
        : <p>LF = {current.lf} ({current.lfRule}). LS = {current.lf} − {current.duration} = {current.ls} nap.</p>)}
      {index === last && <p>Befejezés: {finish} nap. {criticalPaths.length === 1 ? 'Kritikus út' : 'Kritikus utak'}: {criticalPaths.join(' és ')}.</p>}
      {index === 0 && <p>Az előreszámolás A feladattal indul, mert annak nincs elődje.</p>}
    </LabStep>
    <LessonHorizontalScroll kind="table" label="Projektütemezési táblázat" className={table.table} focusOnlyWhenOverflowing>
      <table className={table.numeric}>
        <caption>Legkorábbi és legkésőbbi időpontok napokban
          <span className={table.short}>F = feladat · t = időtartam · T = tartalék</span>
        </caption>
        <thead><tr>
          <th scope="col" aria-label="Feladat"><span className={table.full}>Feladat</span><span className={table.short}>F</span></th>
          <th scope="col" aria-label="Időtartam"><span className={table.full}>Időtartam</span><span className={table.short}>t</span></th>
          <th scope="col">ES</th><th scope="col">EF</th><th scope="col">LS</th><th scope="col">LF</th>
          <th scope="col" aria-label="Tartalék"><span className={table.full}>Tartalék</span><span className={table.short}>T</span></th>
        </tr></thead>
        <tbody>{rows.map((row, position) => {
          const early = index > position
          const late = index >= last - position
          return <tr key={row.activity} aria-current={row === current ? 'step' : undefined}>
            <th scope="row">{row.activity}</th><td>{row.duration}</td><td>{early ? row.es : '—'}</td>
            <td>{early ? row.ef : '—'}</td><td>{late ? row.ls : '—'}</td><td>{late ? row.lf : '—'}</td><td>{late ? row.slack : '—'}</td>
          </tr>
        })}</tbody>
      </table>
    </LessonHorizontalScroll>
  </section>
}
