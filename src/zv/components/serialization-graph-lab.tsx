'use client'

import { useId, useMemo, useState } from 'react'
import { GraphTraceControls, useStableControls } from './graph-trace-controls'
import { LabStep } from './lab-step'
import { LabPrediction } from './lab-challenge'
import {
  findCycle, maxOperations, maxTransactions, parseSchedule, precedenceTrace, schedulePresets, serialOrders,
  type EdgeRule, type LockOperation, type PrecedenceEdge, type SchedulePreset,
} from './serialization-graph-lab.trace'
import { withSubscripts as sub } from './transaction-label'
import graphStyles from './graph-algorithm-lab.module.css'
import controlStyles from './sequence-labs.module.css'
import styles from './transaction-lab.module.css'

const ruleText: Record<EdgeRule, string> = {
  simple: 'a feloldás után ő zárol elsőként',
  'read-write': '(a) RLOCK…UNLOCK után ő a következő WLOCK',
  'write-write': '(b) WLOCK…UNLOCK után ő a következő WLOCK',
  'write-read': '(c) WLOCK…UNLOCK után RLOCK, mielőtt bárki WLOCK-ot kapna',
}
const shownOrders = 24
const predictionOptions = ['0', '1', '2', '3', '3-nál több']
const presetKeys = Object.keys(schedulePresets) as SchedulePreset[]

function showOperation({ tx, action, item }: LockOperation) {
  return sub(`${tx} ${action} ${item}`)
}

function describeEdge(edge: PrecedenceEdge, operations: LockOperation[]) {
  const lock = operations[edge.lockStep - 1]
  return sub(`${edge.from} → ${edge.to} (${edge.item}) · ${edge.from} UNLOCK ${edge.item} (${edge.unlockStep}. lépés), `
    + `${edge.to} ${lock.action} ${edge.item} (${edge.lockStep}. lépés): ${ruleText[edge.rule]}.`)
}

function analyse(text: string) {
  const parsed = parseSchedule(text)
  if ('error' in parsed) return { error: parsed.error }
  const { operations, model } = parsed
  const { frames, edges, transactions } = precedenceTrace(operations, model)
  return { operations, model, frames, edges, transactions,
    orders: serialOrders(transactions, edges), cycle: findCycle(transactions, edges) }
}

function graphPoints(transactions: string[]) {
  return new Map(transactions.map((tx, index) => {
    const angle = transactions.length === 2 ? Math.PI * (index + 1) : 2 * Math.PI * index / transactions.length - Math.PI / 2
    return [tx, transactions.length === 1 ? [160, 115] : [160 + 118 * Math.cos(angle), 115 + 82 * Math.sin(angle)]] as const
  }))
}

function PrecedenceGraph({ transactions, edges, fresh, cycle, active }: {
  transactions: string[]
  edges: PrecedenceEdge[]
  fresh: PrecedenceEdge[]
  cycle?: string[]
  active?: string
}) {
  const marker = useId()
  const points = graphPoints(transactions)
  // One arrow per ordered pair, labelled with every data item that produced it.
  const arrows = new Map<string, { from: string; to: string; items: string[]; fresh: boolean }>()
  for (const edge of edges) {
    const key = edge.from + '>' + edge.to
    const arrow = arrows.get(key) ?? { from: edge.from, to: edge.to, items: [], fresh: false }
    if (!arrow.items.includes(edge.item)) arrow.items.push(edge.item)
    arrow.fresh ||= fresh.includes(edge)
    arrows.set(key, arrow)
  }
  const onCycle = (from: string, to: string) => cycle?.some((tx, i) => tx === from && cycle[i + 1] === to)
  return <svg className={graphStyles.diagram} viewBox="0 0 320 230" aria-hidden="true">
    <defs><marker id={marker} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="11" markerHeight="11" orient="auto" markerUnits="userSpaceOnUse">
      <path d="M 0 0 L 10 5 L 0 10 z" fill="context-stroke" />
    </marker></defs>
    {[...arrows.values()].map(({ from, to, items, fresh: isFresh }) => {
      const [x1, y1] = points.get(from)!
      const [x2, y2] = points.get(to)!
      const distance = Math.hypot(x2 - x1, y2 - y1)
      const dx = (x2 - x1) / distance
      const dy = (y2 - y1) / distance
      const offset = arrows.has(to + '>' + from) ? 7 : 0
      return <g key={from + to} data-active={isFresh || undefined} data-state={onCycle(from, to) ? 'selected' : undefined}>
        <line x1={x1 + dx * 20 - dy * offset} y1={y1 + dy * 20 + dx * offset}
          x2={x2 - dx * 23 - dy * offset} y2={y2 - dy * 23 + dx * offset} markerEnd={`url(#${marker})`} />
        <text className={graphStyles.weight} x={(x1 + x2) / 2 - dy * (offset + 10)} y={(y1 + y2) / 2 + dx * (offset + 10)}>
          {items.join(', ')}
        </text>
      </g>
    })}
    {transactions.map(tx => {
      const [x, y] = points.get(tx)!
      return <g key={tx} className={graphStyles.vertex} data-active={tx === active || undefined}>
        <circle cx={x} cy={y} r={18} />
        <text x={x} y={y} fontSize={15}>{sub(tx)}</text>
      </g>
    })}
  </svg>
}

export function SerializationGraphLab({ headingLevel }: { headingLevel?: '3' | '4' } = {}) {
  const Heading = headingLevel === '4' ? 'h4' : 'h3'
  const id = useId()
  const [text, setText] = useState<string>(schedulePresets.gajdos.text)
  const [index, setIndex] = useState(0)
  const [checked, setChecked] = useState(false)
  const analysis = useMemo(() => analyse(text), [text])
  const preset = presetKeys.find(key => schedulePresets[key].text === text)
  const last = analysis.error === undefined ? analysis.operations.length + 1 : 0
  // The prediction's explanation opens above the controls at the verdict.
  const controls = useStableControls<HTMLDivElement>(String(index === last))

  function load(next: string) {
    setText(next)
    setIndex(0)
    setChecked(false)
  }

  const editor = <details className="recap">
    <summary>Saját ütemezés</summary>
    <div className={graphStyles.editor}>
      <div>
        <label htmlFor={id + '-schedule'}>Ütemezés, soronként egy művelet</label>
        <textarea id={id + '-schedule'} value={text} rows={8} maxLength={800} spellCheck={false}
          aria-invalid={analysis.error !== undefined || undefined}
          aria-describedby={id + '-help' + (analysis.error !== undefined ? ` ${id}-error` : '')}
          onChange={event => load(event.target.value)} />
        <p id={id + '-help'} className={graphStyles.help}>
          Minta: <code>T1 LOCK A</code>, <code>T2 RLOCK B</code>, <code>T2 UNLOCK B</code>. Egy ütemezés vagy csak LOCK,
          vagy csak RLOCK/WLOCK műveletet használ. Legfeljebb {maxTransactions} tranzakció és {maxOperations} művelet.
        </p>
        {analysis.error !== undefined && <p id={id + '-error'} role="alert">{analysis.error}</p>}
      </div>
    </div>
  </details>

  // Same child positions as the full lab, so the open editor keeps its state and focus while the text is invalid.
  if (analysis.error !== undefined) {
    return <section className="lab" aria-labelledby={id}>
      <Heading id={id}>Sorosítási gráf lépésenként</Heading>
      <p>Sorosítható ⇔ a gráf DAG. A soros ekvivalensek a gráf topologikus sorrendjei.</p>
      <PresetSelect id={id} preset={preset} onChange={key => load(schedulePresets[key].text)} />
      {editor}
      <p>Javítsd az ütemezést, és a futtatás újraindul.</p>
    </section>
  }

  const { operations, model, frames, edges, transactions, orders, cycle } = analysis
  const frame = index >= 1 && index <= operations.length ? frames[index - 1] : undefined
  const verdict = index === last
  const shownEdges = verdict ? edges : frame?.edges ?? []
  const count = orders.length
  const answer = count > 3 ? '3-nál több' : String(count)
  const verdictText = cycle
    ? sub(`Kör: ${cycle.join(' → ')}. A gráf nem DAG, ezért az ütemezés nem sorosítható, nincs soros ekvivalense.`)
    : `A gráf körmentes (DAG), ezért az ütemezés sorosítható. A soros ekvivalensek a topologikus sorrendek: ${count} darab.`
  const orderList = !cycle && <>
    <ul className={styles.orders} aria-label="Soros ekvivalensek">
      {orders.slice(0, shownOrders).map(order => <li key={order.join()}>{sub(order.join(''))}</li>)}
    </ul>
    {count > shownOrders && <p>…és még {count - shownOrders}.</p>}
  </>
  const title = (step: number) => step === 0 ? 'Kezdőállapot'
    : step === last ? 'Döntés: DAG vagy kör?' : `${step}. ${showOperation(operations[step - 1])}`

  return <section className="lab" aria-labelledby={id}>
    <Heading id={id}>Sorosítási gráf lépésenként</Heading>
    <p>{model === 'simple'
      ? 'Egyszerű tranzakció modell. Ti → Tj él, ha Ti feloldja A zárját, és utána elsőként Tj zárolja A-t.'
      : 'RLOCK/WLOCK modell. Él csak az (a) R→W, (b) W→W és (c) W→R sorrendből lesz, RLOCK…RLOCK nem ad élt.'}
      {' '}Sorosítható ⇔ a gráf DAG. A soros ekvivalensek a gráf topologikus sorrendjei.</p>
    <PresetSelect id={id} preset={preset} onChange={key => load(schedulePresets[key].text)} />
    {editor}
    <LabPrediction key={text} question="Hány soros ekvivalense van az ütemezésnek?" options={predictionOptions}
      answer={answer} revealed={checked || verdict} check={{
        onCheck: () => setChecked(true),
        explanation: <><p>{verdictText}</p>{checked && !verdict && orderList}</>,
      }} />
    <div ref={controls}>
      <GraphTraceControls index={index} last={last} onMove={setIndex} onReset={() => load(text)} />
    </div>
    <LabStep title={title(index)} progress={{ index, last }} next={index < last ? title(index + 1) : undefined}
      visual={<figure className={styles.graph}>
        <figcaption>Sorosítási gráf</figcaption>
        <PrecedenceGraph transactions={transactions} edges={shownEdges} fresh={frame?.newEdges ?? []}
          cycle={verdict ? cycle : undefined} active={frame?.operation.tx} />
        <p>{shownEdges.length ? 'Élek: ' + sub(shownEdges.map(edge => `${edge.from} → ${edge.to} (${edge.item})`).join(', ')) : 'Még nincs él.'}</p>
      </figure>}>
      {index === 0 && <p>A csúcsok a tranzakciók. Lépj végig az ütemezésen, és figyeld, melyik zárkérés húz új élt.</p>}
      {frame && (frame.newEdges.length
        ? <ul className={styles.edges} aria-label="Új élek">
          {frame.newEdges.map(edge => <li key={edge.from + edge.to + edge.item}>{describeEdge(edge, operations)}</li>)}
        </ul>
        : <p>{sub(frame.note)}</p>)}
      {verdict && <><p><strong>{verdictText}</strong></p>{orderList}</>}
    </LabStep>
    <div className={`table-scroll ${styles.schedule}`} tabIndex={0} role="region" aria-label="Az ütemezés">
      <table>
        <caption>Ütemezés · soronként egy művelet</caption>
        <thead><tr><th scope="col">Lépés</th>{transactions.map(tx => <th scope="col" key={tx}>{sub(tx)}</th>)}</tr></thead>
        <tbody>{operations.map((operation, row) => <tr key={row} aria-current={row + 1 === index ? 'step' : undefined}
          data-future={row + 1 > index || undefined}>
          <th scope="row">{row + 1}.</th>
          {transactions.map(tx => <td key={tx}>{tx === operation.tx ? `${operation.action} ${operation.item}` : ''}</td>)}
        </tr>)}</tbody>
      </table>
    </div>
    <details className="recap">
      <summary>Teljes levezetés léptetés nélkül</summary>
      {edges.length ? <ul className={styles.edges}>{edges.map(edge => <li key={edge.from + edge.to + edge.item}>{describeEdge(edge, operations)}</li>)}</ul>
        : <p>Az ütemezésben nincs él, minden sorrend soros ekvivalens.</p>}
      <p>{verdictText}</p>
      {orderList}
    </details>
  </section>
}

function PresetSelect({ id, preset, onChange }: { id: string; preset?: SchedulePreset; onChange: (preset: SchedulePreset) => void }) {
  return <div className="lab-controls">
    <label htmlFor={id + '-preset'}>Ütemezés</label>
    <select className={controlStyles.select} id={id + '-preset'} value={preset ?? 'custom'} onChange={event => {
      const key = presetKeys.find(option => option === event.target.value)
      if (key) onChange(key)
    }}>
      {presetKeys.map(key => <option key={key} value={key}>{schedulePresets[key].label}</option>)}
      {!preset && <option value="custom" disabled>Saját ütemezés</option>}
    </select>
  </div>
}
