'use client'

import { useId, useState } from 'react'
import { eventTrace } from '@/lib/event-access'
import { GraphTraceControls, useTracePlayback } from './graph-trace-controls'
import { LabStep } from './lab-step'
import base from './graph-degree-lab.module.css'
import styles from './csharp-trace.module.css'

export function EventAccessLab() {
  const id = useId()
  const [isEvent, setIsEvent] = useState(true)
  const [index, setIndex] = useState(0)
  const frames = eventTrace(isEvent)
  const last = frames.length - 1
  const player = useTracePlayback(index, last, setIndex, 2200)
  const frame = frames[index]

  return <section className={`lab ${base.lab}`} aria-labelledby={id}>
    <h3 id={id}>Esemény vagy publikus delegáltmező?</h3>
    <p>A Logger és az App példája. Ugyanazt a kódot futtatjuk mindkét deklarációval: mit tehet meg a Loggeren kívüli kód?</p>
    <label htmlFor={id + '-mode'}>A Log tag deklarációja</label>{' '}
    <select className={base.startSelect} id={id + '-mode'} value={isEvent ? 'event' : 'field'} onChange={event => {
      setIsEvent(event.target.value === 'event')
      player.move(0)
    }}>
      <option value="event">public event LogHandler Log;</option>
      <option value="field">public LogHandler Log;</option>
    </select>
    <GraphTraceControls {...player.controls} />
    <LabStep title={frame.title} progress={{ index, last }} next={frames[index + 1]?.title} visual={<figure className={styles.figure}>
      <p className={styles.line}><small>{frame.where === 'Kívülről' ? 'Idegen osztály kódja' : `Kód a(z) ${frame.where} osztályban`}</small>{frame.code}</p>
      <figcaption>A Log híváslistája</figcaption>
      {frame.handlers.length === 0 ? <p className={styles.empty}>Log == null</p> : <ol className={styles.list} aria-label="Feliratkozott kezelők">
        {frame.handlers.map(handler => <li key={handler} data-state={frame.delivered.includes(handler) ? 'calling' : undefined}>
          <small>{frame.delivered.includes(handler) ? 'meghívva' : 'feliratkozva'}</small>
          <span>{handler}</span>
        </li>)}
      </ol>}
      {(frame.rejected || frame.harm) && <p className={styles.verdict} data-bad={frame.harm || undefined}>
        {frame.rejected ? 'A fordító elutasítja: a sor nem fut le.' : 'Lefordul és lefut: ezt a Logger nem tudja megakadályozni.'}
      </p>}
    </figure>}>
      <p>{frame.description}</p>
    </LabStep>
    <details className="recap">
      <summary>Szöveges megoldás</summary>
      <p>Mindkét változatban működik a += és a -=, és a Logger belülről elsütheti az eseményt. Publikus delegáltmezőnél azonban bármely osztály meghívhatja a delegáltat (hamis értesítés), vagy = értékadással lecserélheti a teljes híváslistát. Az event kulcsszóval mindkettő fordítási hiba.</p>
    </details>
  </section>
}
