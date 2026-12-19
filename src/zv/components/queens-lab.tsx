'use client'

import { useId, useMemo, useState } from 'react'
import { queensTrace } from '@/lib/queens-trace'
import { GraphTraceControls, GraphTraceStatus } from './graph-trace-controls'
import { TraceInstruction, TraceProgram } from './trace-instruction'
import base from './graph-algorithm-lab.module.css'
import controls from './sequence-labs.module.css'
import styles from './queens-lab.module.css'

const titles = { start: 'Üres tábla', reject: 'Ütközés', place: 'Királynő elhelyezése', back: 'Visszalépés',
  solved: 'Független halmaz', exhausted: 'Minden ágat bejártunk' }
const square = (r: number, c: number) => String.fromCharCode(97 + c) + (r + 1)
const lines = [
  'Indulj az első sorból üres táblával.',
  'Ha kész az utolsó sor, add vissza a mezőket.',
  'Támadott mezőnél próbáld a következő oszlopot.',
  'Tedd le a királynőt, lépj egy sort.',
  'Zsákutcában vond vissza az utolsó lépést.',
  'Ha minden lehetőség elfogyott, jelezd, hogy nincs megoldás.',
]
const lineFor = { start: 0, solved: 1, reject: 2, place: 3, back: 4, exhausted: 5 }

export function QueensLab() {
  const id = useId()
  const [size, setSize] = useState(4)
  const [index, setIndex] = useState(0)
  const steps = useMemo(() => queensTrace(size), [size])
  const f = steps[index]
  const at = square(f.row, f.column)
  const queen = f.conflict >= 0 && square(f.conflict, f.columns[f.conflict])
  const reason = {
    start: 'Az első sorból indulunk. Soronként balról jobbra próbáljuk a mezőket.',
    reject: `${at} mezőt támadja az itt álló királynő: ${queen}. A mező kimarad.`,
    place: `${at} oszlopa és mindkét átlója szabad.`,
    back: `Nincs folytatás. ${at} kiürül, új oszlopot próbálunk.`,
    solved: 'A királynők nem támadják egymást, így a mezők közt nincs él.',
    exhausted: `Ezen a ${size} × ${size} táblán nincs ${size} elemű megoldás.`,
  }
  return <section className="lab" aria-labelledby={id}>
    <h3 id={id}>N királynő · független mezők</h3>
    <p>A mezők a gráf csúcsai. Két mezőt akkor köt össze él, ha azonos soron, oszlopon vagy átlón vannak.</p>
    <label>Táblaméret <select className={controls.select} value={size} onChange={event => { setSize(Number(event.target.value)); setIndex(0) }}>
      {[2, 3, 4, 5, 6].map(n => <option key={n}>{n}</option>)}
    </select></label>
    <GraphTraceControls index={index} last={steps.length - 1} onMove={setIndex} workspace={{
      visual: <div className={styles.board} style={{ gridTemplateColumns: `repeat(${size}, 1fr)` }} aria-hidden="true">
        {Array.from({ length: size * size }, (_, i) => {
          const r = Math.floor(i / size), c = i % size
          const active = r === f.row && c === f.column
          return <span key={i} data-shade={(r + c) % 2 || undefined} data-active={active || undefined}
            data-attacker={(f.conflict === r && f.columns[r] === c) || undefined}>
            <small>{square(r, c)}</small>{f.columns[r] === c ? '♛' : active ? '×' : ''}
          </span>
        })}
      </div>,
      status: <GraphTraceStatus className={base.feedback} progress={{ index, last: steps.length - 1 }} title={titles[f.action]}>
        <p>{reason[f.action]}</p><p>Királynők: {f.columns.map((c,r) => square(r,c)).join(', ') || 'nincsenek'}.</p>
        <TraceInstruction lines={lines} active={lineFor[f.action]} />
      </GraphTraceStatus>,
    }} />
    {steps[index + 1] && <p><b>Következik</b> {titles[steps[index + 1].action]}</p>}
    <details className="recap"><summary>Magyar pszeudokód és költség</summary>
      <TraceProgram lines={lines} active={lineFor[f.action]} className={base.code} />
      <p>A részleges oszloppermutációk száma O(n!). Egy részállapotban legfeljebb n mezőt és mezőnként n korábbi királynőt vizsgálunk. Így O(n² · n!) időkorlátot kapunk. A keresés segédtára a visszajátszási képkockák nélkül O(n).</p>
    </details>
  </section>
}
