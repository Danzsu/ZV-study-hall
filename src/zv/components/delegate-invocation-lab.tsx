'use client'

import { useId, useState } from 'react'
import { delegateTrace } from '@/lib/delegate-invocation'
import { GraphTraceControls, useTracePlayback } from './graph-trace-controls'
import { LabStep } from './lab-step'
import base from './graph-degree-lab.module.css'
import panel from './graph-algorithm-lab.module.css'
import styles from './csharp-trace.module.css'

export function DelegateInvocationLab() {
  const id = useId()
  const [screenThrows, setScreenThrows] = useState(false)
  const [index, setIndex] = useState(0)
  const frames = delegateTrace(screenThrows)
  const last = frames.length - 1
  const player = useTracePlayback(index, last, setIndex, 2000)
  const frame = frames[index]
  const stateOf = (i: number) => frame.failed === i ? 'failed'
    : frame.calling === i ? 'calling'
    : frame.called.includes(i) ? 'called'
    : frame.failed !== null && i > frame.failed ? 'skipped' : undefined

  return <section className={`lab ${base.lab}`} aria-labelledby={id}>
    <h3 id={id}>A delegált híváslistája</h3>
    <p>Egy Action&lt;string&gt; delegáltra három metódust fűzünk, meghívjuk, majd eltávolítunk belőle. Lépés előtt tippeld meg, mi lesz a listán.</p>
    <label className={panel.flowToggle}>
      <input type="checkbox" checked={screenThrows} onChange={event => {
        setScreenThrows(event.target.checked)
        player.move(0)
      }} />
      A Screen.Show kivételt dob
    </label>
    <GraphTraceControls {...player.controls} />
    <LabStep title={frame.title} progress={{ index, last }} next={frames[index + 1]?.title} visual={<figure className={styles.figure}>
      <p className={styles.line}><small>Végrehajtott sor</small>{frame.code}</p>
      <figcaption>Híváslista (GetInvocationList)</figcaption>
      {frame.list.length === 0 ? <p className={styles.empty}>notify == null</p> : <ol className={styles.list} aria-label="A híváslista bejegyzései">
        {frame.list.map((entry, i) => <li key={entry.method} data-state={stateOf(i)}>
          <small>Target: {entry.target ?? 'null (statikus)'}</small>
          <span>Method: {entry.method}</span>
        </li>)}
      </ol>}
      {frame.output.length > 0 && <p className={styles.line}><small>Eddig lefutott hívások</small>{frame.output.join('\n')}</p>}
    </figure>}>
      <p>{frame.description}</p>
    </LabStep>
    <details className="recap">
      <summary>Szöveges megoldás</summary>
      <p>A híváslista a felvétel sorrendjében tárolja a (Target, Method) párokat, a statikus metódus Targetje null. A hívás ugyanazon a szálon, sorban futtatja őket. Ha a Screen.Show kivételt dob, a FileLog.Append már nem fut le. A -= a legutóbb felvett egyező bejegyzést veszi ki. Üres lista esetén a delegált null, ezért kell a ?.Invoke.</p>
    </details>
  </section>
}
