'use client'

import { useId, useState } from 'react'
import { propertyProgram, propertyTrace } from '@/lib/property-access'
import { GraphTraceControls, useTracePlayback } from './graph-trace-controls'
import { LabStep } from './lab-step'
import base from './graph-degree-lab.module.css'
import styles from './csharp-trace.module.css'

const frames = propertyTrace()
const last = frames.length - 1

export function PropertyAccessLab() {
  const id = useId()
  const [index, setIndex] = useState(0)
  const player = useTracePlayback(index, last, setIndex, 2000)
  const frame = frames[index]
  const branchState = frame.outcome === 'compile-error' ? 'error' : frame.branch ? 'active' : 'idle'
  const checkState = frame.outcome === 'exception' ? 'error' : frame.check ? 'active' : 'idle'

  return <section className={`lab ${base.lab}`} aria-labelledby={id}>
    <h3 id={id}>A tulajdonság útja a mezőig</h3>
    <p>A Person példa sorai. Kövesd, melyik ág fut, és mikor változik a háttérmező.</p>
    <GraphTraceControls {...player.controls} />
    <LabStep title={frame.title} progress={{ index, last }} next={frames[index + 1]?.title} visual={<figure className={styles.figure}>
      <figcaption>Hívó kód</figcaption>
      <ol className={styles.code} aria-label="A hívó kód sorai">
        {propertyProgram.map((line, i) => <li key={line} aria-current={i === frame.line ? 'step' : undefined} data-done={i < frame.line || undefined}>{line}</li>)}
      </ol>
      <div className={styles.path}>
        <div className={styles.slot} data-state={branchState}>
          <small>Tulajdonság ága</small>
          <b>{frame.outcome === 'compile-error' ? 'Age: nincs set ág' : frame.branch ? `${frame.property}.${frame.branch}` : '—'}</b>
          {frame.value && frame.branch === 'set' && <small>value = {frame.value}</small>}
        </div>
        <div className={styles.slot} data-state={checkState}>
          <small>{frame.branch === 'get' ? 'Számítás' : 'Validáció'}</small>
          <b>{frame.branch === 'get' ? frame.result : frame.check ?? '—'}</b>
          {frame.outcome === 'exception' && <small>{frame.result}</small>}
        </div>
        <div className={styles.slot} data-state={frame.fieldChanged ? 'changed' : 'idle'}>
          <small>Háttérmező</small>
          <b>yearOfBirth = {frame.field}</b>
        </div>
      </div>
    </figure>}>
      <p>{frame.description}</p>
    </LabStep>
    <details className="recap">
      <summary>Szöveges megoldás</summary>
      <p>Az értékadás a set ágat, a lekérdezés a get ágat hívja. A YearOfBirth set ága 1995-öt elfogad és beírja a mezőbe, 1000-nél kivételt dob, és a mező 1995 marad. Az Age-nek nincs mezője, a get ág számolja. Mivel nincs set ága, az értékadás már fordításkor hiba.</p>
    </details>
  </section>
}
