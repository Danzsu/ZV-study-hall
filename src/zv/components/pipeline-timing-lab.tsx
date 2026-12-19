'use client'

import { useId, useState } from 'react'
import { pipelineTiming } from '@/lib/pipeline-timing'
import { GraphTraceControls } from './graph-trace-controls'
import { LabStep } from './lab-step'
import styles from './software-trace.module.css'
import { LessonHorizontalScroll } from './lesson-horizontal-scroll'
import table from './trace-table.module.css'

const stageNames = ['Ellenőrzés', 'Átalakítás', 'Kiírás']
const items = 4

export function PipelineTimingLab() {
  const id = useId()
  const [middle, setMiddle] = useState(5)
  const [step, setStep] = useState(0)
  const durations = [2, middle, 3] as const
  const timing = pipelineTiming(durations, items)
  const spacing = Math.max(...durations)
  const completeAt = step > 0 ? timing[step - 1][2].end : 0
  const sequential = items * (2 + middle + 3)

  return <section className="lab" aria-labelledby={id}>
    <h3 id={id}>Mikor készül el a négy rekord?</h3>
    <p>Egy fokozat egyszerre egy rekordot dolgoz fel. A fokozatok közötti sorokban van elég hely, az átadás azonnali.</p>
    <label htmlFor={`${id}-middle`}>Átalakítás ideje</label>{' '}
    <select className={styles.select} id={`${id}-middle`} value={middle} onChange={event => {
      setMiddle(Number(event.target.value))
      setStep(0)
    }}>
      <option value="5">5 ms</option>
      <option value="2">2 ms</option>
    </select>
    <GraphTraceControls index={step} last={items} onMove={setStep} />
    <LabStep title={step === 0 ? 'Kezdőállapot' : `${step}. rekord elkészült`} progress={{ index: step, last: items }}
      next={step < items ? (step + 1) + '. rekord feldolgozása' : undefined}
      visual={<figure className={styles.figure}><figcaption>{step ? step + '. rekord' : 'Fokozatok'} · közös időskála 0–{timing[items-1][2].end} ms</figcaption>
        <div className={styles.timeline}>{stageNames.map((name,i) => {
          const span = step ? timing[step-1][i] : undefined
          return <div key={name}><b>{name}</b><small>{span ? span.start + '–' + span.end + ' ms' : durations[i] + ' ms / rekord'}</small>
            <svg viewBox={`0 0 ${timing[items-1][2].end} 1`} preserveAspectRatio="none" aria-hidden="true">
              {timing.slice(0, Math.max(0, step-1)).map((record,r) =>
                <rect key={r} data-history="" x={record[i].start} y=".3" width={record[i].end-record[i].start} height=".4" />)}
              {span && <rect x={span.start} width={span.end-span.start} height="1" />}
            </svg></div>
        })}</div>{step > 1 && <small>Vékony sáv · korábbi rekordok. Vastag sáv · most elkészült rekord.</small>}</figure>}>
      {step > 0 && <p>Minden fokozat akkor kezdhet, amikor az előző átadta a rekordot és a fokozat is szabad.</p>}
      {step > 1 && <p>Az előző kimenet {timing[step-2][2].end} ms-nál készült el. A két kimenet között {completeAt-timing[step-2][2].end} ms telt el.</p>}
      <p>{step === 0 ? 'Az ellenőrzés 2 ms, a kiírás 3 ms. Az első rekord ellenőrzése a 0. időpontban indul.'
        : `A rekord kimenete ${completeAt} ms-nál készül el.`}</p>
      {step === items && <p>A négy rekord ideje csővezetékben {completeAt} ms, soros feldolgozással {sequential} ms.
        Az új kimenetek között {spacing} ms telik el. A leglassabb fokozat a {middle === 5 ? 'középső átalakítás' : 'kiírás'}.</p>}
    </LabStep>
    {step > 0 && <LessonHorizontalScroll kind="table" label="A fokozatok időintervallumai" className={table.table} focusOnlyWhenOverflowing>
      <table className={table.numeric}>
        <caption>Foglalt időintervallumok ezredmásodpercben</caption>
        <thead><tr><th scope="col">Rekord</th>{stageNames.map((name,i) => <th key={name} scope="col" aria-label={name}>
          <span className={table.full}>{name}</span><span className={table.short}>{['Ellen.', 'Átal.', 'Kiírás'][i]}</span>
        </th>)}</tr></thead>
        <tbody>{timing.slice(0, step).map((stages, row) => <tr key={row}>
          <th scope="row">{row + 1}.</th>
          {stages.map(({ start, end }, stage) => <td key={stageNames[stage]}>{start}–{end}</td>)}
        </tr>)}</tbody>
      </table>
    </LessonHorizontalScroll>}
  </section>
}
