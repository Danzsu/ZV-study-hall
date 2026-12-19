'use client'

import { useId, useState } from 'react'
import { priorityInversionTrace } from '@/lib/priority-inversion'
import { GraphTraceControls, traceStepDelay, useStableControls, useTracePlayback } from './graph-trace-controls'
import { LabStep } from './lab-step'
import { LabPrediction } from './lab-challenge'
import styles from './software-trace.module.css'
import timeline from './priority-inversion-lab.module.css'

function schedule(inherit: boolean) {
  const frames = priorityInversionTrace(inherit)
  const releasedAt = frames.findIndex(frame => !frame.waiting)
  const waitingFrames = frames.slice(1, releasedAt + 1)
  return {
    frames,
    releasedAt,
    ranWhileWaiting: waitingFrames.map(frame => frame.ran).join(' → '),
    lockHolderTime: waitingFrames.filter(frame => frame.ran === 'A').length,
    competingTime: waitingFrames.filter(frame => frame.ran === 'C').length,
  }
}

const schedules = { ordinary: schedule(false), inheritance: schedule(true) }

export function PriorityInversionLab({ headingLevel }: { headingLevel?: '3' | '4' } = {}) {
  const Heading = headingLevel === '4' ? 'h4' : 'h3'
  const id = useId()
  const [inherit, setInherit] = useState(false)
  const [index, setIndex] = useState(0)
  const selected = inherit ? schedules.inheritance : schedules.ordinary
  const { frames, releasedAt } = selected
  const frame = frames[index]
  const last = frames.length - 1
  const player = useTracePlayback(index, last, setIndex, traceStepDelay)
  // The prediction's explanation opens above the controls once the lock is released.
  const controls = useStableControls<HTMLDivElement>(String(index >= releasedAt))
  const justReleased = index > 0 && frames[index - 1].waiting && !frame.waiting

  return <section className="lab" aria-labelledby={id}>
    <Heading id={id}>Szálak ütemezése</Heading>
    <label htmlFor={id + '-mode'}>Zárolási protokoll</label>{' '}
    <select className={styles.select} id={id + '-mode'} value={inherit ? 'inheritance' : 'ordinary'} onChange={event => {
      setInherit(event.target.value === 'inheritance')
      player.move(0)
    }}>
      <option value="ordinary">Prioritásöröklés nélkül</option>
      <option value="inheritance">Prioritásörökléssel</option>
    </select>
    <p>A tartja a zárat. A feloldásáig még két időegységnyi CPU-munkát kell elvégeznie.
      {' '}A magas prioritású B vár, a közepes prioritású C három időegységnyi munkára kész.</p>
    <LabPrediction key={String(inherit)} question="Mennyit vár B a zárra?"
      options={['2 időegységet', '3 időegységet', '5 időegységet']}
      answer={releasedAt + ' időegységet'} revealed={index >= releasedAt} check={{
        onCheck: () => player.move(releasedAt),
        explanation: <div className={styles.participant} data-priority-wait>
          <strong>A zár felszabadulásáig</strong>
          <p>A {selected.lockHolderTime}, C {selected.competingTime} időegységet futott. B ezalatt végig várt.</p>
          <p>B saját futása a következő időegységben kezdődik, amikor megkaphatja a zárat.</p>
        </div>,
      }} />
    <div ref={controls}><GraphTraceControls {...player.controls} /></div>
    <LabStep title={frame.ran ? `${frame.ran} futott` : 'Kezdőállapot'} progress={{ index, last }}
      next={index < last ? frames[index + 1].ran + ' kap CPU-időt' : undefined}
      visual={<div role="group" aria-label="A két ütemezés időrendje" className={timeline.chart}>
          <strong>Ki kapja a processzort?</strong>
          <p>Oszloponként egy időegység telik el. A kettős vonal a zár feloldását jelzi.</p>
          {Object.values(schedules).map(({ frames: run, releasedAt: release }, mode) => {
            const label = mode ? 'Örökléssel' : 'Öröklés nélkül'
            return <div key={label}>
              <strong>{label}{inherit === Boolean(mode) && ' · kiválasztva'}</strong>
              <div className={styles.schedule} aria-hidden="true">
                {run.slice(1).map(step => <span key={step.time} aria-current={index === step.time ? 'step' : undefined}
                  data-release={step.time === release && index >= release || undefined}>
                  {step.time <= index ? step.ran : '·'}
                </span>)}
              </div>
              <p><span className={timeline.order}>{index ? run.slice(1,index+1).map(step => step.ran).join(' → ') : 'Még senki sem futott.'}</span>
                {index >= release ? ' A zár ' + release + ' időegység után felszabadult.' : ' B még vár.'}</p>
            </div>
          })}
        </div>}>
      <p>{!frame.ran ? 'A tartja a zárat, ezért a magas prioritású B várakozik.'
        : frames[index - 1].waiting ? inherit ? 'A örökli B prioritását, így C előtt dolgozhat a zár feloldásáig.'
          : frame.ran === 'C' ? 'B várakozik. A futásra kész szálak közül C prioritása nagyobb A prioritásánál.' : 'C már végzett, így A folytathatja a zárral védett munkát.'
        : frame.ran === 'B' ? 'A zár felszabadult, B a legmagasabb prioritású futásra kész szál.' : 'A és B befejezte a munkát, így C kap processzoridőt.'}</p>
      {frame.ran && <p>{frame.time - 1}–{frame.time}. időegység · {frame.ran} hátralévő munkája{' '}
        <strong>{frames[index - 1].remaining[frame.ran]} → {frame.remaining[frame.ran]}</strong></p>}
      {justReleased && <p>A elengedte a zárat. B futásra kész, A prioritása az alapértéken van.</p>}
      {index === last && <p>B {releasedAt} időegységet várt a zárra.</p>}
    </LabStep>
    <div className="table-scroll" tabIndex={0} role="region" aria-label="A három szál állapota">
      <table className={timeline.work}>
        <caption>Hátralévő munka a lépés végén</caption>
        <thead><tr><th scope="col">Szál</th><th scope="col">Időegység</th><th scope="col">Állapot</th></tr></thead>
        <tbody>
          <tr><th scope="row">A</th><td>{frame.remaining.A}</td><td>{frame.remaining.A
            ? `Birtokolja a zárat, prioritása ${frame.effectiveA}` : 'Befejezte'}</td></tr>
          <tr><th scope="row">B</th><td>{frame.remaining.B}</td><td>{frame.waiting ? 'Zárra vár'
            : frame.remaining.B ? 'Futásra kész' : 'Befejezte'}</td></tr>
          <tr><th scope="row">C</th><td>{frame.remaining.C}</td><td>{frame.remaining.C ? 'Futásra kész' : 'Befejezte'}</td></tr>
        </tbody>
      </table>
    </div>
    <details className="recap">
      <summary>Teljes levezetés léptetés nélkül</summary>
      <ul>
        <li>Öröklés nélkül {schedules.ordinary.ranWhileWaiting}. B várakozása {schedules.ordinary.releasedAt} időegység.</li>
        <li>Örökléssel {schedules.inheritance.ranWhileWaiting}. B várakozása {schedules.inheritance.releasedAt} időegység.</li>
      </ul>
      <p>Örökléssel A ideiglenesen B prioritásán fut, ezért C nem késlelteti a zár felszabadulását.</p>
    </details>
  </section>
}
