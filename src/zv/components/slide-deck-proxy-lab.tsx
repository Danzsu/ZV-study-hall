'use client'

import { useId, useState } from 'react'
import { loadedMegabytes, proxyTrace, slideDecks, type DeckState } from '@/lib/slide-deck-proxy'
import { GraphTraceControls, useTracePlayback } from './graph-trace-controls'
import { LabStep } from './lab-step'
import base from './graph-degree-lab.module.css'
import styles from './csharp-trace.module.css'

const stateLabel: Record<DeckState, string> = { proxy: 'csak proxy', loading: 'betöltés…', loaded: 'betöltve' }

export function SlideDeckProxyLab() {
  const id = useId()
  const [useProxy, setUseProxy] = useState(true)
  const [index, setIndex] = useState(0)
  const frames = proxyTrace(useProxy)
  const last = frames.length - 1
  const player = useTracePlayback(index, last, setIndex, 2200)
  const frame = frames[index]
  const loadedCount = frame.states.filter(state => state === 'loaded').length

  return <section className={`lab ${base.lab}`} aria-labelledby={id}>
    <h3 id={id}>Lusta betöltés a diavetítőben</h3>
    <p>A kurzus első négy diapaklija. Ugyanazt a kattintássorozatot futtatjuk proxyval és nélküle: mikor töltődik be egy PDF, és mennyit kell rá várni?</p>
    <label htmlFor={id + '-mode'}>A lista elemei</label>{' '}
    <select className={base.startSelect} id={id + '-mode'} value={useProxy ? 'proxy' : 'naive'} onChange={event => {
      setUseProxy(event.target.value === 'proxy')
      player.move(0)
    }}>
      <option value="proxy">SlideDeckProxy (lusta betöltés)</option>
      <option value="naive">PdfSlideDeck (minden azonnal)</option>
    </select>
    <GraphTraceControls {...player.controls} />
    <LabStep title={frame.title} progress={{ index, last }} next={frames[index + 1]?.title} visual={<figure className={styles.figure}>
      <p className={styles.line}><small>Kód a(z) {frame.where} osztályban</small>{frame.code}</p>
      <figcaption>A paklik a memóriában</figcaption>
      <ul className={styles.path} aria-label="Diapaklik">
        {slideDecks.map((deck, position) => {
          const state = frame.states[position]
          return <li key={deck.title} className={styles.slot}
            data-state={position === frame.active ? 'active' : state === 'loaded' ? 'changed' : 'idle'}>
            <small>{deck.title}</small>
            <b>{stateLabel[state]}</b>
            <small>{state === 'loaded' ? `${deck.megabytes.toLocaleString('hu-HU')} MB` : 'néhány bájt'}</small>
          </li>
        })}
      </ul>
      <p className={styles.window}>
        <span>Betöltött PDF: {loadedCount} / {slideDecks.length}</span>
        <span>{loadedMegabytes(frame.states).toLocaleString('hu-HU', { maximumFractionDigits: 1 })} MB</span>
        <span>Eddigi várakozás: {frame.waitSeconds.toLocaleString('hu-HU', { maximumFractionDigits: 1 })} s</span>
      </p>
      {frame.wasteful && <p className={styles.verdict} data-bad>A hallgató ezekből a paklikból még semmit nem kért.</p>}
    </figure>}>
      <p>{frame.description}</p>
    </LabStep>
    <details className="recap">
      <summary>Szöveges megoldás</summary>
      <p>Proxyval a lista azonnal megnyílik, a címeket a proxy maga adja vissza, és egy PDF csak az első RenderPage hívásnál töltődik be; a következő hívások már a betöltött PdfSlideDecknek továbbítódnak. A négy pakliból így csak a két megnyitott foglal memóriát (11,3 MB, 2,2 s várakozás). Proxy nélkül mind a négy betöltődik a lista megnyitásakor (29,4 MB, 5,7 s), akkor is, ha a hallgató kettőhöz hozzá sem nyúl.</p>
    </details>
  </section>
}
