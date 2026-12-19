'use client'

import { useId, useState } from 'react'
import type { Exercise } from '@/lib/database-practice/frames'
import { GraphTraceControls, LabHistory } from './graph-trace-controls'
import { LabStep } from './lab-step'
import { DatabasePageDiagram } from './database-page-diagram'
import styles from './database-exercise.module.css'

export function DatabaseExercise({ item }: { item: Exercise }) {
  const title = useId()
  const [choice, setChoice] = useState(0)
  const [index, setIndex] = useState(0)
  const current = item.branches[choice]
  const f = current.frames[index]
  const last = current.frames.length - 1
  function select(n: number) {
    setChoice(n)
    setIndex(0)
  }
  return <section className={`lab ${styles.lab}`} aria-labelledby={title}>
    <h3 id={title}>{item.name}</h3>
    <p>{item.input}</p>
    {item.branches.length > 1 && <label>Műveletsor <select value={choice} onChange={event => select(Number(event.target.value))}>
      {item.branches.map((b,i) => <option value={i} key={b.name}>{b.name}</option>)}
    </select></label>}
    <GraphTraceControls index={index} last={last} onMove={setIndex} onReset={() => select(0)} />
    <LabStep title={f.title} label="Művelet állapota" progress={{ index, last }} next={current.frames[index+1]?.title}
      visual={<>{f.diagram && <DatabasePageDiagram diagram={f.diagram} />}
        {f.reads !== undefined && <div className={styles.io}><label>Beolvasott lapok · {f.reads}
          <progress value={f.reads} max={current.frames[last].reads} /></label></div>}
        <dl className={styles.state}>{f.state.map(([label, value]) => <div key={label}>
        <dt>{label}</dt><dd>{value}</dd></div>)}</dl></>}>
      <p>{f.why}</p>
    </LabStep>
    <LabHistory index={index} onMove={setIndex} describe={i => current.frames[i].title + ' · ' + current.frames[i].why} />
    {index === last && <details className="recap" key={choice}><summary>Ellenpróba · {item.question}</summary><p>{item.answer}</p></details>}
    <details className="recap"><summary>Teljes levezetés léptetés nélkül</summary>
      {item.branches.map(b => <div key={b.name}><h4>{b.name}</h4>
        <ol>{b.frames.map((step,i) => <li key={i}><strong>{step.title}</strong> · {step.why}
          <dl className={styles.log}>{step.state.map(([k,v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
        </li>)}</ol>
      </div>)}
      <p><b>{item.question}</b> {item.answer}</p>
    </details>
  </section>
}
