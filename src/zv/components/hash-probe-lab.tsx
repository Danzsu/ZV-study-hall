'use client'

import { useId, useState, useSyncExternalStore } from 'react'
import { hashProbeTrace } from '@/lib/hash-probing'
import { GraphTraceControls } from './graph-trace-controls'
import { LabStep } from './lab-step'
import styles from './hash-probe-lab.module.css'

const subscribe = () => () => {}
const clientIsReady = () => true
const serverIsReady = () => false
const probeAddresses = [8, 9, 10, 0]
const scenarios = {
  existing: { key: 30, operation: 'search', label: '30 keresése' },
  missing: { key: 41, operation: 'search', label: '41 keresése' },
  insert: { key: 41, operation: 'insert', label: '41 beszúrása' },
} as const

export function HashProbeLab() {
  const id = useId()
  const ready = useSyncExternalStore(subscribe, clientIsReady, serverIsReady)
  const [scenario, setScenario] = useState<keyof typeof scenarios>('existing')
  const [preserveMarker, setPreserveMarker] = useState(true)
  const [index, setIndex] = useState(0)
  const { key, operation } = scenarios[scenario]
  const steps = hashProbeTrace(key, operation, preserveMarker)
  const step = steps[index]

  return <section className={`lab ${styles.lab}`} aria-labelledby={id}>
    <h3 id={id}>Próbasor a törlés után</h3>
    <p>A 19-es kulcsot töröltük. Kövesd a címeket, és hasonlítsd össze, meddig jut a keresés a törlési jellel és nélküle.</p>
    <fieldset className={styles.controls} disabled={!ready} aria-label="Hasítási próba beállítása">
      <label>Művelet
        <select value={scenario} onChange={event => {
          setScenario(event.currentTarget.value as keyof typeof scenarios)
          setIndex(0)
        }}>{Object.entries(scenarios).map(([value, info]) => <option key={value} value={value}>{info.label}</option>)}</select>
      </label>
      <label>
        <input type="checkbox" checked={preserveMarker} onChange={event => {
          setPreserveMarker(event.currentTarget.checked)
          setIndex(0)
        }} />
        Törlési jel megőrzése
      </label>
      <GraphTraceControls index={index} last={steps.length - 1} onMove={setIndex} onReset={() => setIndex(0)} allowSeek={false} />
    </fieldset>
    <LabStep progress={{ index, last: steps.length - 1 }} idle label="A próbasor állapota" title={step.title}
      visual={<div>
        <ol className={styles.slots} role="list" aria-label="Címek a próbasor sorrendjében">
          {probeAddresses.map(address => {
            const slot = step.slots[address]
            return <li key={address} aria-current={step.address === address ? 'step' : undefined}>
              <strong>{address}. cím</strong>
              <span>{slot === 'deleted' ? 'Törölt' : slot ?? 'Üres'}</span>
              {step.address === address && <small>{step.result === 'inserted' ? 'Beszúrva' : 'Vizsgált'}</small>}
            </li>
          })}
        </ol>
        <p className={styles.emptySlots}>Az 1–7. cím végig üres.</p>
      </div>}>
      {step.address !== undefined && <p>Aktuális cím: {step.address}.</p>}
      <p>{step.detail}</p>
      {step.firstDeleted !== undefined && <p>Első törölt cím: {step.firstDeleted}.</p>}
      {step.result === 'missing' && scenario === 'existing' && <p>A 30-as rekord továbbra is a 10. címen van. Az üresre állított cella miatt a keresés tévesen állt meg.</p>}
    </LabStep>
  </section>
}
