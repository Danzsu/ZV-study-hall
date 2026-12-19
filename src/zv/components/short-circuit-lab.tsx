'use client'

import { useId, useState, useSyncExternalStore } from 'react'
import { operands, shortCircuitTrace, type Inputs } from '../lib/short-circuit'
import { GraphTraceControls, useTracePlayback } from './graph-trace-controls'
import { LabStep } from './lab-step'
import styles from './short-circuit-lab.module.css'

const predictions = ['Csak A', 'A és B', 'A, B és C']
const truth = (value: boolean) => value ? 'igaz' : 'hamis'
const subscribeToReadiness = () => () => {}
const clientIsReady = () => true
const serverIsReady = () => false

export function ShortCircuitLab() {
  const id = useId()
  const ready = useSyncExternalStore(subscribeToReadiness, clientIsReady, serverIsReady)
  const [values, setValues] = useState<Inputs>({ A:false, B:false, C:true })
  const [eager, setEager] = useState(false)
  const [guess, setGuess] = useState<number>()
  const [index, setIndex] = useState(0)
  const steps = shortCircuitTrace(values, eager)
  const step = steps[index]
  const last = steps.length - 1
  const finished = step.result !== undefined
  const player = useTracePlayback(index, last, setIndex, 1900)

  function restart() {
    setGuess(undefined)
    player.move(0)
  }

  return <section className={`lab ${styles.lab}`} aria-labelledby={id}>
    <h3 id={id}>Melyik feltétel fut le?</h3>
    <p><strong>A ∨ (B ∧ C)</strong> · Válts értéket a gombokkal, majd tippelj.</p>
    <fieldset className={styles.controls} aria-label="A labor vezérlői" disabled={!ready}>
      <div role="group" aria-label="Bemenetek" className={styles.inputs}>
        {operands.map(key => <button key={key} type="button" className="button" aria-pressed={values[key]}
          onClick={() => { setValues({ ...values, [key]: !values[key] }); restart() }}>
          <strong>{key}</strong> {truth(values[key])}
        </button>)}
      </div>
      <label className={styles.mode}>
        <input type="checkbox" checked={eager} onChange={event => { setEager(event.target.checked); restart() }} />
        Teljes kiértékelés rövidzár nélkül
      </label>
      <fieldset className={styles.prediction} disabled={index > 0}>
        <legend>Mi fut le?</legend>
        {predictions.map((option,i) => <label key={option}>
          <input type="radio" name={id} checked={guess === i+1} onChange={() => setGuess(i+1)} />
          {option}
        </label>)}
      </fieldset>
      <GraphTraceControls {...player.controls} onReset={restart} allowSeek={false} />
    </fieldset>
    <LabStep progress={{index,last}} showTotal={finished} idle label="A kiértékelés menete"
      title={step.current ? `${step.current} = ${truth(values[step.current])}` : 'Kezdőállapot'}
      visual={<ol className={styles.trace} aria-label="Az operandusok állapota">
        {operands.map((key,i) => <li key={key} aria-current={key===step.current ? 'step' : undefined}
          data-skipped={finished && i>=index || undefined}>
          <strong>{key}</strong>
          {i<index ? 'Kiértékelve · '+truth(values[key]) : finished ? 'Kimaradt' : 'Még nem futott'}
        </li>)}
      </ol>}>
      <p>{step.reason}</p>
      {step.result !== undefined && <>
        <p><strong>Döntés · {truth(step.result)} ({step.result ? 'enged' : 'elutasít'})</strong></p>
        <p>{guess === undefined ? 'Kiértékelve' : guess === last ? 'Helyes tipp' : 'A helyes válasz'} · {predictions[last-1]}</p>
        <p>{eager ? `Rövidzárral ${shortCircuitTrace(values,false).length-1} vizsgálat is elég.`
          : 'Rövidzár nélkül mindhárom lefut.'}</p>
      </>}
    </LabStep>
  </section>
}
