import { formatWeight, type FlowDecomposition, type Graph, type Step } from '@/lib/graph-algorithms'
import styles from './graph-algorithm-lab.module.css'

export function flowDiagram(graph: Graph, step: Step, residual: boolean) {
  const flow = step.flow!
  if (!residual) return {
    graph, step,
    labels: graph.edges.map(({ weight }, index) => `${formatWeight(flow.amounts[index])}/${formatWeight(weight)}`),
  }
  const arcs = new Map<string, Graph['edges'][number]>()
  for (const { from, to, capacity } of flow.residual) {
    const key = `${from} ${to}`
    const previous = arcs.get(key)
    if (previous) previous.weight += capacity
    else arcs.set(key, { from, to, weight: capacity })
  }
  const edges = Array.from(arcs.values())
  const active = flow.active
  const activeEdge = active ? edges.findIndex(edge => edge.from === active.from && edge.to === active.to) : undefined
  return {
    graph: { vertices: graph.vertices, edges },
    step: { ...step, activeEdge, edges: edges.map(edge => !flow.augmented && flow.path.some(arc => arc.from === edge.from && arc.to === edge.to)
      ? 'selected' as const : undefined) },
  }
}

export function FlowState({ graph, flow, numbered }: { graph: Graph; flow: NonNullable<Step['flow']>; numbered: boolean }) {
  const { cut, path } = flow
  return <div className={styles.state}>
    {numbered && <p><strong>Csúcsok az ábrán</strong> {graph.vertices.map((vertex, index) => `${index + 1} = ${vertex}`).join(', ')}</p>}
    <dl className={styles.traversal}>
      <div><dt>Folyam értéke</dt><dd>{formatWeight(flow.value)}</dd></div>
      <div><dt>Keresési sor</dt><dd>{flow.queue.join(' → ') || 'Üres'}</dd></div>
      {path.length > 0 && <div>
        <dt>{flow.augmented ? 'Felhasznált javítóút' : 'Javítóút'}</dt>
        <dd>{[path[0].from, ...path.map(arc => arc.to)].join(' → ')}</dd>
      </div>}
      {cut && <>
        <div><dt>Forrásoldal</dt><dd>{cut.source.join(', ')}</dd></div>
        <div><dt>Nyelőoldal</dt><dd>{cut.sink.join(', ')}</dd></div>
        <div><dt>A minimális vágás kapacitása</dt><dd>{formatWeight(cut.capacity)}</dd></div>
        <div><dt>A vágás élei</dt><dd>{cut.edges.map(index => {
          const { from, to } = graph.edges[index]
          return `${from} → ${to}`
        }).join(', ') || 'Nincsenek'}</dd></div>
      </>}
    </dl>
    <details className="recap" open>
      <summary>Maradékkapacitások</summary>
      {flow.residual.length ? <div className={styles.table} tabIndex={0} role="region" aria-label="Maradékkapacitások táblázata">
        <table>
          <thead><tr><th scope="col">Maradékél</th><th scope="col">Kapacitás</th><th scope="col">Művelet</th></tr></thead>
          <tbody>{flow.residual.map(arc => <tr key={`${arc.edge}-${arc.reverse}`}
            data-active={(arc.edge === flow.active?.edge && arc.reverse === flow.active.reverse) || undefined}>
            <th scope="row">{arc.from} → {arc.to}</th><td>{formatWeight(arc.capacity)}</td>
            <td>{arc.reverse ? 'Visszavonás' : 'Továbbítás'}</td>
          </tr>)}</tbody>
        </table>
      </div> : <p>A maradékgráfban nincs pozitív kapacitású él.</p>}
    </details>
    <details className="recap">
      <summary>Folyam az eredeti éleken</summary>
      <EdgeFlowTable graph={graph} amounts={flow.amounts} cut={cut?.edges} />
    </details>
  </div>
}

function EdgeFlowTable({ graph, amounts, cut, removed }: {
  graph: Graph; amounts: number[]; cut?: number[]; removed?: number[]
}) {
  if (!graph.edges.length) return <p>A hálózatban nincsenek élek.</p>
  const label = removed ? 'Éleken maradt folyam táblázata' : 'Folyam az eredeti éleken táblázat'
  return <div className={styles.table} tabIndex={0} role="region" aria-label={label}>
    <table>
      <thead><tr><th scope="col">Él</th><th scope="col">{removed ? 'Maradt' : 'Folyam'}</th><th scope="col">Kapacitás</th></tr></thead>
      <tbody>{graph.edges.map(({ from, to, weight }, index) => <tr key={index} data-active={removed?.includes(index) || undefined}>
        <th scope="row">{from} → {to}{cut?.includes(index) && ' · Vágásél'}</th>
        <td>{formatWeight(amounts[index])}</td><td>{formatWeight(weight)}</td>
      </tr>)}</tbody>
    </table>
  </div>
}

export function FlowDecompositionState({ graph, state, numbered, highlighted }: {
  graph: Graph; state: FlowDecomposition; numbered: boolean; highlighted: number[]
}) {
  return <div className={styles.state}>
    {numbered && <p><strong>Csúcsok az ábrán</strong> {graph.vertices.map((vertex, index) => `${index + 1} = ${vertex}`).join(', ')}</p>}
    <dl className={styles.traversal}>
      <div><dt>Hátralévő nettó folyam</dt><dd>{formatWeight(state.value)}</dd></div>
      <div><dt>Éleken maradt mennyiségek összege</dt><dd>{formatWeight(state.total)}</dd></div>
    </dl>
    <details className="recap" open>
      <summary>Leválasztott utak és körök</summary>
      {state.parts.length ? <ol>{state.parts.map(({ kind, vertices, amount }, index) => <li key={index}>
        {kind === 'path' ? 'Út' : 'Kör'} · {vertices.join(' → ')} · {formatWeight(amount)} egység
      </li>)}</ol> : <p>Még nem választottunk le összetevőt.</p>}
    </details>
    <details className="recap" open>
      <summary>Éleken maradt folyam</summary>
      <EdgeFlowTable graph={graph} amounts={state.amounts} removed={highlighted} />
    </details>
  </div>
}
