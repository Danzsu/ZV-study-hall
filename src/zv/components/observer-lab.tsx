'use client'

import { useId, useState } from 'react'
import { observerTrace } from '@/lib/observer-trace'
import { LabStep } from './lab-step'
import { GraphTraceControls, useTracePlayback } from './graph-trace-controls'
import base from './graph-degree-lab.module.css'
import styles from './graph-algorithm-lab.module.css'
import observerStyles from './observer-lab.module.css'

const names = { viewer: 'Néző', logger: 'Naplózó' }
const titles = {
  start: 'Kezdőállapot',
  subscribe: 'Feliratkozás',
  unsubscribe: 'Leiratkozás',
}

export function ObserverLab() {
  const title = useId()
  const [unsubscribeViewer, setUnsubscribeViewer] = useState(true)
  const [index, setIndex] = useState(0)
  const frames = observerTrace(unsubscribeViewer)
  const frame = frames[index]
  const last = frames.length - 1
  const player = useTracePlayback(index, last, setIndex, 1800)
  const notifications = frames.slice(0, index + 1).filter(step => step.action === 'notify')
  const stepTitle = frame.action === 'notify' ? `${notifications.length}. készletváltozás` : titles[frame.action]

  const next = frames[index + 1]
  const nextTitle = next && (next.action === 'notify' ? 'Készletváltozás jelzése' : titles[next.action] + (next.observer ? ' · ' + names[next.observer] : ''))

  return <section className={`lab ${base.lab} ${styles.lab}`} aria-labelledby={title}>
    <h3 id={title}>Observer – készletértesítések</h3>
    <p>A kiadó két készletváltozást jelez. Lépés előtt tippeld meg, kik fognak értesülni az aktuális változásról.</p>
    <label className={styles.flowToggle}>
      <input type="checkbox" checked={unsubscribeViewer} onChange={event => {
        setUnsubscribeViewer(event.target.checked)
        player.move(0)
      }} />
      A Néző leiratkozik az első értesítés után
    </label>
    <GraphTraceControls {...player.controls} />
    <LabStep visual={<><figure className={observerStyles.network}>
      <figcaption>Készletkiadó</figcaption>
      {(['viewer', 'logger'] as const).map(observer => <div key={observer} data-receives={frame.recipients.includes(observer) || undefined}
        data-connected={frame.subscribers.includes(observer) || undefined}>
        <span key={index} aria-hidden="true" className={observerStyles.wire} />
        <b>{names[observer]}</b><small>{frame.observer === observer
          ? frame.action === 'subscribe' ? 'Most csatlakozott' : 'Most leiratkozott'
          : frame.recipients.includes(observer) ? 'értesítve' : frame.subscribers.includes(observer) ? 'feliratkozva' : 'kapcsolat nélkül'}</small>
      </div>)}
    </figure><dl className={styles.traversal}>
      <div>
        <dt>Aktív feliratkozók</dt>
        <dd>{frame.subscribers.map(observer => names[observer]).join(', ') || 'Nincsenek'}</dd>
      </div>
      <div>
        <dt>Elküldött értesítések</dt>
        <dd>{notifications.length === 0 ? 'Még nincs' : <ul className={observerStyles.notifications} role="list">
          {notifications.map(({ recipients }, eventIndex) => <li key={eventIndex}>
            <strong>{eventIndex + 1}. készletváltozás</strong>
            <span>{recipients.map(observer => names[observer]).join(', ')}</span>
          </li>)}
        </ul>}</dd>
      </div>
    </dl></>} next={nextTitle} title={stepTitle} progress={{ index, last }}>
      {frame.action === 'start' && <p>A kiadó még senkinek sem küldött értesítést.</p>}
      {frame.action === 'subscribe' && frame.observer && <p>A {names[frame.observer]} felkerült a feliratkozók listájára.</p>}
      {frame.action === 'unsubscribe' && frame.observer && <p>A {names[frame.observer]} lekerült a listáról. A korábban elküldött értesítések megmaradnak.</p>}
      {frame.action === 'notify' && <p>Címzettek: {frame.recipients.map(observer => names[observer]).join(', ')}.</p>}
      <p>Az eseményt a küldés pillanatában aktív feliratkozók kapják meg.</p>
    </LabStep>
    <details className="recap">
      <summary>Szöveges megoldás</summary>
      <p>Az első eseménynél a Néző és a Naplózó is aktív. Ha a Néző ezután leiratkozik, a második eseménynél csak a Naplózó kap értesítést. Leiratkozás nélkül mindkét eseményről mindketten értesülnek.</p>
    </details>
  </section>
}
