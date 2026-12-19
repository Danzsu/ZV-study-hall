'use client'

import { useId, useState, useSyncExternalStore } from 'react'
import { comparePlans, planCrossing } from '@/lib/operation-plan-growth'
import { readInteger } from '@/lib/sequence-algorithms'
import { GraphTraceControls } from './graph-trace-controls'
import { LabStep } from './lab-step'
import styles from './asymptotic-bound-lab.module.css'

const subscribe = () => () => {}
const clientIsReady = () => true
const serverIsReady = () => false
const format = new Intl.NumberFormat('hu-HU', { maximumFractionDigits: 3 })
const landmarks = [128, 256, 512]
const shown = (value: number) => `${Number.isInteger(value) ? '' : '≈ '}${format.format(value)}`

export function OperationPlanGrowthLab() {
  const id = useId()
  const ready = useSyncExternalStore(subscribe, clientIsReady, serverIsReady)
  const [input, setInput] = useState('128')
  const [index, setIndex] = useState(0)
  const size = readInteger(input)
  const valid = size !== null && size >= 1 && size <= 1024
  const n = valid ? size : 128
  const { costX, costY, sortY, pairsY, perRecordY, ratio, cheaper } = comparePlans(n)
  const scale = Math.max(costX, costY)
  const frames = [
    { title: 'Válassz rekorddarabszámot', detail: 'Kezdd 128 rekorddal, majd hasonlítsd össze az eredményt 256 rekordnál.' },
    { title: 'Hasonlítsd össze a két műveletszámot',
      detail: `Az X műveletszáma ${shown(costX)}, az Y-é ${shown(costY)}. ${cheaper === 'equal' ? 'A két terv költsége egyenlő.' : `Az ${cheaper} terv végez kevesebb műveletet.`}` },
    { title: 'Számolj egy rekordra vetítve',
      detail: `Az X költsége rekordonként 540. Az Y költsége rekordonként 9 log₂(n) + 2n, a kiválasztott méretnél ${shown(perRecordY)}. Ez a kifejezés n-nel szigorúan nő.` },
    { title: 'Mi történik nagy bemenetnél?',
      detail: `Az X terv ${planCrossing} rekordtól olcsóbb. Az X(n)/Y(n) arány most ${shown(ratio)}. Mivel Y(n) ≥ 2n², az arány legfeljebb 270/n, így nullához tart.` },
  ]
  const frame = frames[index]

  function choose(value: string) {
    setInput(value)
    setIndex(0)
  }

  return <section className={`lab ${styles.lab}`} aria-labelledby={id}>
    <h3 id={id}>Melyik terv kerül kevesebbe?</h3>
    <p>X(n) = 540n<br />Y(n) = 9n log₂(n) + 2n²</p>
    <noscript><p>128 rekordnál az Y, 256 rekordnál az X terv végez kevesebb műveletet. Az X és Y hányadosa legfeljebb 270/n, így nullához tart.</p></noscript>
    <fieldset className={styles.controls} disabled={!ready} aria-label="Műveletszámok összehasonlítása">
      <label className={styles.sizeInput}>Rekordok száma (n)
        <input type="text" inputMode="numeric" maxLength={4} value={input} aria-invalid={!valid || undefined}
          aria-describedby={`${id}-range`} onChange={event => choose(event.currentTarget.value)} />
      </label>
      <p className={styles.range} id={`${id}-range`} role="status">{valid ? '1 és 1024 közötti egész.' : 'Adj meg egy 1 és 1024 közötti egész számot.'}</p>
      <div role="group" aria-label="Mintaméretek" className={styles.settings}>
        {landmarks.map(value => <button key={value} type="button" className="button" aria-pressed={valid && n === value}
          onClick={() => choose(String(value))}>{value} rekord</button>)}
      </div>
      {valid && <GraphTraceControls index={index} last={frames.length - 1} onMove={setIndex} allowSeek={false} />}
    </fieldset>
    {valid && <LabStep progress={{ index, last: frames.length - 1 }} idle label="A növekedési sorrend ellenőrzése" title={frame.title}
      visual={<ol role="list" aria-label="A két terv műveletszáma" className={styles.points}>
        <li data-chosen={cheaper === 'X' || undefined}>
          <strong>X terv</strong>
          <div className={styles.measure}>
            <span>540n <b>{shown(costX)}</b></span>
            <span className={styles.bar} aria-hidden="true"><i style={{ width: `${costX / scale * 100}%` }} /></span>
          </div>
        </li>
        <li data-chosen={cheaper === 'Y' || undefined}>
          <strong>Y terv</strong>
          <div className={styles.measure}>
            <span>Összesen <b>{shown(costY)}</b></span>
            <span className={styles.bar} aria-hidden="true">
              <i style={{ width: `${sortY / scale * 100}%` }} />
              <i data-bound style={{ width: `${pairsY / scale * 100}%` }} />
            </span>
          </div>
          <div className={styles.measure}><span>Rendezési tag <b>{shown(sortY)}</b></span></div>
          <div className={styles.measure}><span>Páronkénti vizsgálat <b>{shown(pairsY)}</b></span></div>
        </li>
      </ol>}>
      <p>{frame.detail}</p>
      {index === frames.length - 1 && <p>Az átfordulás előtti utolsó egész méret: {planCrossing - 1} rekord.</p>}
    </LabStep>}
  </section>
}
