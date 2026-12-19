'use client'

import { useId, useState, useSyncExternalStore } from 'react'
import { boundWitness, type BoundPower } from '@/lib/asymptotic-bound'
import { GraphTraceControls } from './graph-trace-controls'
import { LabStep } from './lab-step'
import styles from './asymptotic-bound-lab.module.css'

const subscribe = () => () => {}
const clientIsReady = () => true
const serverIsReady = () => false
const constants = Array.from({ length: 12 }, (_, i) => i + 1)
const thresholds = Array.from({ length: 24 }, (_, i) => i + 1)

export function AsymptoticBoundLab() {
  const id = useId()
  const ready = useSyncExternalStore(subscribe, clientIsReady, serverIsReady)
  const [power, setPower] = useState<BoundPower>(1)
  const [constant, setConstant] = useState(7)
  const [threshold, setThreshold] = useState(6)
  const [index, setIndex] = useState(0)
  const { chosen, minimum, points, valid } = boundWitness(power, constant, threshold)
  const scale = Math.max(...points.flatMap(point => [point.cost, point.bound]))
  const expression = power === 1 ? 'n' : 'n²'
  const frames = [
    { title: 'Válassz konstanst és küszöböt', detail: 'A küszöb előtti értékek nem tartoznak a vállalt korláthoz.' },
    { title: 'Számolj a küszöbnél', detail: `n = ${threshold} esetén a pontos költség ${chosen.cost}, a választott korlát ${chosen.bound}. ${valid ? 'Az egyenlőtlenség itt teljesül.' : 'Ez már ellenpélda a megadott küszöbre.'}` },
    { title: 'Vizsgáld meg a küszöb utáni méreteket', detail: power === 1
      ? 'A pontos költség és n hányadosa 4 + 18/n. Ez n növekedésével csökken. Ha a küszöbnél legfeljebb c, minden későbbi méretnél is legfeljebb c.'
      : 'A pontos költség és n² hányadosa 4/n + 18/n². Mindkét tag csökken, ezért a küszöbnél teljesülő egyenlőtlenség később is megmarad.' },
    { title: valid ? 'A választott felső korlát érvényes' : 'A választott felső korlát itt nem érvényes',
      detail: minimum === null
        ? `Ezzel a konstanssal nincs olyan küszöb, amelytől a korlát működne. A 4 + 18/n minden pozitív n-re nagyobb 4-nél.`
        : `A legkisebb megfelelő egész küszöb n₀ = ${minimum}. Innentől ${constant}${expression} végig felső korlát.` },
  ]
  const frame = frames[index]

  return <section className={`lab ${styles.lab}`} aria-labelledby={id}>
    <h3 id={id}>Mikortól felső korlát?</h3>
    <p>A pontos költség 4n + 18. Válassz felső korlátot, majd léptesd végig az ellenőrzést.</p>
    <noscript><p>A léptetéshez JavaScript szükséges. A mintában n ≥ 6 esetén 18 ≤ 3n, ezért 4n + 18 ≤ 7n. Az 5-ös küszöb nem megfelelő: 38 &gt; 35.</p></noscript>
    <fieldset className={styles.controls} disabled={!ready} aria-label="Felső korlát beállítása">
      <div className={styles.settings}>
        <label>Típus
          <select aria-label="Korlát típusa" value={power} onChange={event => {
            setPower(event.currentTarget.value === '1' ? 1 : 2)
            setIndex(0)
          }}>
            <option value="1">Lineáris · cn</option><option value="2">Négyzetes · cn²</option>
          </select>
        </label>
        <label>Konstans (c)
          <select aria-label="Konstans (c)" value={constant} onChange={event => {
            setConstant(Number(event.currentTarget.value))
            setIndex(0)
          }}>{constants.map(value => <option key={value} value={value}>{value}</option>)}</select>
        </label>
        <label>Küszöb (n₀)
          <select aria-label="Küszöb (n₀)" value={threshold} onChange={event => {
            setThreshold(Number(event.currentTarget.value))
            setIndex(0)
          }}>{thresholds.map(value => <option key={value} value={value}>{value}</option>)}</select>
        </label>
      </div>
      <GraphTraceControls index={index} last={frames.length - 1} onMove={setIndex} allowSeek={false} />
    </fieldset>
    <LabStep progress={{ index, last: frames.length - 1 }} idle label="A felső korlát ellenőrzése" title={frame.title}
      visual={<ol role="list" aria-label="A küszöb körüli költségek" className={styles.points}>
        {points.map(point => <li key={point.n} data-chosen={point.n === threshold || undefined}>
          <strong>n = {point.n}{point.n === threshold ? ' · küszöb' : point.n < threshold ? ' · küszöb előtt' : ' · küszöb után'}</strong>
          <div className={styles.measure}>
            <span>Pontos költség <b>{point.cost}</b></span>
            <span className={styles.bar} aria-hidden="true"><i style={{ width: `${point.cost / scale * 100}%` }} /></span>
          </div>
          <div className={styles.measure}>
            <span>Választott korlát <b>{point.bound}</b></span>
            <span className={styles.bar} aria-hidden="true"><i data-bound style={{ width: `${point.bound / scale * 100}%` }} /></span>
          </div>
        </li>)}
      </ol>}>
      <p>{frame.detail}</p>
    </LabStep>
  </section>
}
