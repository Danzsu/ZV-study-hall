'use client'

import { useId, useState } from 'react'
import { uiModes, uiTrace, type UiMode } from '@/lib/ui-responsiveness'
import { GraphTraceControls, useTracePlayback } from './graph-trace-controls'
import { LabStep } from './lab-step'
import base from './graph-degree-lab.module.css'
import styles from './csharp-trace.module.css'

export function UiResponsivenessLab({ headingLevel }: { headingLevel?: '3' | '4' } = {}) {
  const Heading = headingLevel === '4' ? 'h4' : 'h3'
  const id = useId()
  const [mode, setMode] = useState<UiMode>('blocking')
  const [index, setIndex] = useState(0)
  const frames = uiTrace(mode)
  const last = frames.length - 1
  const player = useTracePlayback(index, last, setIndex, 2200)
  const frame = frames[index]
  const frozen = frame.window === 'nem válaszol'

  return <section className={`lab ${base.lab}`} aria-labelledby={id}>
    <Heading id={id}>Befagy-e a felület?</Heading>
    <p>A gombkezelő három időegységig tölt le. Közben a felhasználó arrébb húzza az ablakot, majd a Mégse gombra kattint. Hasonlítsd össze a három megoldást!</p>
    <label htmlFor={id + '-mode'}>Megoldás</label>{' '}
    <select className={base.startSelect} id={id + '-mode'} value={mode} onChange={event => {
      setMode(event.target.value as UiMode)
      player.move(0)
    }}>
      {(Object.keys(uiModes) as UiMode[]).map(key => <option key={key} value={key}>{uiModes[key].label}</option>)}
    </select>
    <GraphTraceControls {...player.controls} />
    <LabStep title={frame.title} progress={{ index, last }} next={frames[index + 1]?.title} visual={<figure className={styles.figure}>
      <pre className={styles.line}>{uiModes[mode].code}</pre>
      <figcaption>{frame.time}. időegység</figcaption>
      <div className={styles.lanes}>
        <div className={styles.lane} data-busy={frame.ui !== 'üresjárat' || undefined} data-stuck={frozen || undefined}>
          <small>UI-szál</small><b>{frame.ui}</b>
        </div>
        <div className={styles.lane} data-busy={frame.worker !== null || undefined}>
          <small>{mode === 'async' ? 'Folyamatban lévő I/O' : 'Háttérszál'}</small><b>{frame.worker ?? '—'}</b>
        </div>
        <div className={styles.lane}>
          <small>Üzenetsor</small>
          {frame.queue.length === 0 ? <b>üres</b> : <ul className={styles.queue}>{frame.queue.map(message => <li key={message}>{message}</li>)}</ul>}
        </div>
      </div>
      <div className={styles.window} data-frozen={frozen || undefined}>
        <span>Ablak: {frame.window}</span><span>statusLabel: {frame.label}</span>
      </div>
    </figure>}>
      <p>{frame.description}</p>
    </LabStep>
    <details className="recap">
      <summary>Szöveges megoldás</summary>
      <p>A blokkoló gombkezelő a letöltés idejére lefoglalja a UI-szálat: az üzenetek feltorlódnak, az ablak nem válaszol, a Mégse későn érkezik. Háttérszállal a UI-szál szabad, a vezérlőt a BeginInvoke-kal visszaküldött hívás frissíti. Az async/await ugyanezt szál nélkül éri el: az await visszaadja a vezérlést, és a folytatás a UI-szálon fut.</p>
    </details>
  </section>
}
