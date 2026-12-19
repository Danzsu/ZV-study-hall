'use client'

import { useId, useState } from 'react'
import { slottedInsertSizes, slottedInsertTrace, slottedPage } from '@/lib/slotted-page'
import { GraphTraceControls, useStableControls, useTracePlayback } from './graph-trace-controls'
import { LabStep } from './lab-step'
import { LabNumber, LabPrediction, validLabNumber } from './lab-challenge'
import styles from './slotted-page-lab.module.css'
import tableStyles from './database-lab-table.module.css'
import { LessonHorizontalScroll } from './lesson-horizontal-scroll'

type Frame = ReturnType<typeof slottedInsertTrace>['frames'][number]

function PageStrip({ frame, tracked, prior, previous }: { frame: Frame; tracked?: string; prior?: string; previous?: Frame }) {
  return <div className={styles.page} aria-hidden="true">
    {frame.regions.map(({ label, kind, start, end }) => {
      const Cell = prior && label !== prior ? 'div' : 'span'
      const length = end - start
      const old = kind === 'record' && previous?.records.find(record => record.label === label)
      const shift = old && old.start !== start ? (old.start - start) / length : 0
      return <Cell key={start} data-kind={kind} data-moved={label === prior || undefined}
        data-motion-step={shift ? 'shift' : kind === 'record' && previous && !old ? 'insert' : undefined}
        data-tracked={kind === 'record' && label === tracked || undefined}
        style={{ flexGrow: length, '--shift': `${100 * shift}%` } as React.CSSProperties}>{kind === 'record' && length >= 10 ? label
          : kind === 'free' && length >= 14 ? length : ''}</Cell>
    })}
  </div>
}

function FreeRanges({ frame }: { frame: Frame }) {
  return <div className={styles.ranges}>
    {frame.holes.map(({ start, end }) => <span key={start}>[{start}, {end}) · {end - start} B</span>)}
  </div>
}

export function SlottedPageLab({ headingLevel }: { headingLevel?: '3' | '4' } = {}) {
  const Heading = headingLevel === '4' ? 'h4' : 'h3'
  const id = useId()
  const [value, setValue] = useState('40')
  const [index, setIndex] = useState(0)
  const [tracked, setTracked] = useState<string>()
  const [attempt, setAttempt] = useState(0)
  function changeSize(next: string) {
    setValue(next)
    player.move(0)
    setTracked(undefined)
    setAttempt(n => n + 1)
  }
  const valid = validLabNumber(value, slottedPage.bytes)
  const size = valid ? Number(value) : 40
  const { frames, result } = slottedInsertTrace(size)
  const player = useTracePlayback(index, frames.length - 1, setIndex, 2400)
  // Leaving or re-entering step 0 opens or closes the decision above the controls.
  const controls = useStableControls<HTMLDivElement>(String(index === 0))
  function navigate(next: number, reset = false) {
    if (reset) changeSize('40')
    else player.move(next)
  }
  const frame = frames[index]
  const decision = frames[1]
  const previous = frames[index - 1]
  const trackedRecord = frame.records.find(record => record.label === tracked)
  const moved = frame.records.find(record => previous?.records.some(old => old.label === record.label && old.start !== record.start))
  const origin = moved && previous.records.find(record => record.label === moved.label)
  const movedFrom = moved?.label === tracked ? origin : undefined
  const inserted = frame.records.some(record => record.label === 'D')
  const capacityLimit = Math.max(size, ...slottedInsertSizes, ...frames.map(step => step.free))
  const capacity = [
    { key: 'record', label: inserted ? 'Beszúrt D rekord' : 'D rekord helyigénye', bytes: size },
    { key: 'largest', label: 'Legnagyobb egybefüggő hely', bytes: frame.largest },
    { key: 'total', label: 'Összes szabad hely', bytes: frame.free },
  ]
  function changed(start: number, end: number, label: string) {
    return previous && !previous.regions.some(region =>
      region.start === start && region.end === end && region.label === label)
  }

  const outcomes = {direct:'Azonnal elfér', compact:'Tömörítés kell', full:'Másik lap kell'}
  const decisionReason = result === 'direct' ? 'D elfér az egyik szabad tartományban.'
    : result === 'compact' ? `C elválasztja a két rést. D csak egyben fér el (${decision.largest} < ${size} ≤ ${decision.free}).`
      : `Tömörítés után is ${size - decision.free} bájt hiányozna.`
  return <section className="lab" aria-labelledby={id}>
    <Heading id={id}>Mi fér el a rekordlapon?</Heading>
    <p>B törlése után D-t egyetlen összefüggő helyre kell beírni.</p>
    <LabNumber label="D rekord hossza" presets={slottedInsertSizes} limit={slottedPage.bytes}
      value={value} onChange={changeSize} />
    {valid && <>
    <div className={styles.source} data-record-source>
      <strong>Szabad részek B törlése után</strong>
      <FreeRanges frame={decision} />
    </div>
    <LabPrediction key={attempt} question="Mi kell D beszúrásához?" options={Object.values(outcomes)}
      answer={outcomes[result]} revealed={index > 0} check={{ onCheck: () => player.move(1),
        explanation: <div className={styles.decision} data-record-decision>
          <strong>A döntéskor · B törlése után</strong>
          <p>{decision.holes.map(({ start, end }) => end - start).join(' + ')} = {decision.free} bájt szabad.
            {' '}A legnagyobb rés {decision.largest} bájt. {decisionReason}</p>
        </div>,
      }} />
    <div ref={controls}>
      <GraphTraceControls {...player.controls} onMove={navigate} onReset={() => navigate(0, true)} allowSeek={false} />
    </div>
    <LabStep progress={{ index, last: frames.length - 1 }} showTotal={index > 0}
      title={frame.title} next={frames[index + 1]?.title} label="Rekordlap állapota"
      visual={<div data-page-map>
        <strong>Laptérkép · {frame.title} · {slottedPage.bytes} bájt</strong>
        <div className={styles.ruler} aria-hidden="true">
          {[0, 32, 64, 96, slottedPage.bytes].map(offset => <span key={offset}
            style={{ insetInlineStart: `${100 * offset / slottedPage.bytes}%` }}>{offset}</span>)}
        </div>
        {origin && <>
          <div className={styles.previousLocation}>
            <b>A tömörítés előtt</b>
            <PageStrip frame={previous} prior={origin.label} />
          </div>
          <b>A tömörítés után</b>
        </>}
        <PageStrip frame={frame} tracked={tracked} previous={previous} />
        {index > 0 && <FreeRanges frame={frame} />}
      </div>}>
      <p>{frame.message}</p>
    </LabStep>
    {origin && moved && <p className={styles.shift}>{moved.label} · {moved.slot}. slot<br />
      <code>[{origin.start}, {origin.end}) → [{moved.start}, {moved.end})</code></p>}
    <dl className={styles.capacity} aria-label="Helyigény és szabad hely">
      {capacity.map(({ key, label, bytes }) => <div key={key} data-kind={key}>
        <dt>{label}</dt>
        <dd>{bytes} bájt</dd>
        <dd className={styles.capacityTrack} aria-hidden="true">
          <span style={{ inlineSize: `${100 * bytes / capacityLimit}%` }} />
        </dd>
      </div>)}
    </dl>
    <div className={styles.details}>
      <div>
        <p>Válassz rekordot a bájtjainak és a slotjának követéséhez.</p>
        <ul className={styles.legend} aria-label="Bájttartományok">
          {frame.regions.map(({ label, kind, start, end }) => {
            const range = <><span>{label}{kind === 'record' && ' rekord'}{changed(start, end, label) && <small> · változott</small>}</span><code>[{start}, {end})</code></>
            return <li key={kind === 'record' ? label : start} data-kind={kind} data-changed={changed(start, end, label) || undefined}>
              {kind === 'record' ? <button type="button" aria-pressed={tracked === label}
                onClick={() => { player.setPlaying(false); setTracked(tracked === label ? undefined : label) }}>{range}</button> :
                <span className={styles.range}>{range}</span>}
            </li>
          })}
        </ul>
        <p role="status" aria-label="Követett rekord" className={styles.tracking}>{trackedRecord ?
          <><b>{trackedRecord.label} rekord</b> · {trackedRecord.slot}. slot · <code>[{trackedRecord.start}, {trackedRecord.end})</code> · {trackedRecord.end - trackedRecord.start} bájt
            {movedFrom && <span className={styles.previousDescription}>Előző tartomány <code>[{movedFrom.start}, {movedFrom.end})</code>. A slot változatlan.</span>}</> :
          tracked && <>{tracked} rekord ebben az állapotban nincs a lapon.</>}</p>
      </div>
    <LessonHorizontalScroll kind="table" className={`${styles.slots} ${tableStyles.compact}`} focusOnlyWhenOverflowing
      label="A rekordlap slotjai">
      <table>
        <caption>Slotkönyvtár és rekordtartományok</caption>
        <thead><tr><th scope="col">Slot</th><th scope="col">Rekord</th><th scope="col">Bájttartomány</th></tr></thead>
        <tbody>{Array.from({ length: slottedPage.slots }, (_, slot) => {
          const record = frame.records.find(entry => entry.slot === slot)
          return <tr key={slot} role="row" data-tracked={record && record.label === tracked || undefined}>
            <th scope="row" data-label="Slot">{slot}</th><td data-label="Rekord">{record?.label ?? 'Üres'}
              {record && record.label === tracked && <small className={tableStyles.tracked}>
                <span className={tableStyles.separator} aria-hidden="true"> · </span>követett
              </small>}</td>
            <td data-label="Bájttartomány">{record ? `[${record.start}, ${record.end})` : '—'}</td>
          </tr>
        })}</tbody>
      </table>
    </LessonHorizontalScroll>
    </div>
    {index === frames.length - 1 && <details className="recap"><summary>Ellenpróba · Elég mindig az összes szabad bájtot ellenőrizni?</summary>
      <p>Nem. B törlése után {decision.free} bájt szabad, de a legnagyobb rés csak {decision.largest} bájt.
        Próbáld ki a {decision.largest} és a {decision.largest + 1} bájtos rekordot is.</p></details>}
    <details className="recap"><summary>Teljes levezetés léptetés nélkül</summary>
      {[...new Set([size, ...slottedInsertSizes])].map(bytes => <div key={bytes}><strong>D = {bytes} bájt</strong><ol>
        {slottedInsertTrace(bytes).frames.map(f => <li key={f.title}>{f.title}. {f.message}
          <p>{f.regions.map(r => `${r.label} [${r.start}, ${r.end})`).join(' · ')}</p>
          <p>Slotok: {Array.from({ length: slottedPage.slots }, (_, i) => i + ' → ' + (f.records.find(r => r.slot === i)?.label ?? 'üres')).join(' · ')}.
          Szabad {f.free} B, legnagyobb rés {f.largest} B.</p>
        </li>)}
      </ol></div>)}
    </details>
    </>}
  </section>
}
