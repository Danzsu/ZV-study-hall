import type { Graph, Step } from '@/lib/graph-algorithms'
import styles from './graph-algorithm-lab.module.css'

export function ConnectivityState({ graph, result, components, numbered }: {
  graph: Graph
  result: NonNullable<Step['connectivity']>
  components?: string[][]
  numbered: boolean
}) {
  const { bridges, articulations } = result
  const visible = components ?? result.components
  const surviving = new Set(visible.flat())
  const key = numbered ? graph.vertices.flatMap((vertex, index) => surviving.has(vertex) ? [`${index + 1} = ${vertex}`] : []) : []
  return <div className={styles.state}>
    {key.length > 0 && <p><strong>Csúcsok az ábrán</strong> {key.join(', ')}</p>}
    <dl className={styles.traversal}>
      <div>
        <dt>Hidak az eredeti gráfban ({bridges.length})</dt>
        <dd>{bridges.map(index => {
          const { from, to } = graph.edges[index]
          return `${from}–${to}`
        }).join(', ') || 'Nincsenek'}</dd>
      </div>
      <div>
        <dt>Elvágó csúcsok az eredeti gráfban ({articulations.length})</dt>
        <dd>{articulations.join(', ') || 'Nincsenek'}</dd>
      </div>
      <div>
        <dt>{components ? 'Komponensek törlés után' : 'Az eredeti gráf komponensei'}</dt>
        <dd>{visible.length ? <ol>{visible.map((component, index) => <li key={index}>{component.join(', ')}</li>)}</ol> : 'Nem maradt csúcs.'}</dd>
      </div>
    </dl>
  </div>
}
