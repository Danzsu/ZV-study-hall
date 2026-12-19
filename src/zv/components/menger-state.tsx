import type { Graph, MengerCertificate } from '@/lib/graph-algorithms'
import styles from './graph-algorithm-lab.module.css'

export function MengerState({ graph, result, numbered }: {
  graph: Graph; result: MengerCertificate; numbered: boolean
}) {
  const { paths, separator, mode } = result
  const title = mode === 'edge' ? 'Minimális élelválasztó' : 'Minimális csúcselválasztó'
  return <div className={styles.state}>
    {numbered && <p><strong>Csúcsok az ábrán</strong> {graph.vertices.map((vertex, index) => `${index + 1} = ${vertex}`).join(', ')}</p>}
    <dl className={styles.traversal}>
      <div>
        <dt>{mode === 'edge' ? 'Élfüggetlen utak' : 'Belső csúcsfüggetlen utak'} ({paths.length})</dt>
        <dd>{paths.length ? <ol>{paths.map(({ vertices }, index) => <li key={index}>{vertices.join(' → ')}</li>)}</ol>
          : 'A végpontok között nincs út.'}</dd>
      </div>
      <div>
        <dt>{title}{separator !== null && ` (${separator.length})`}</dt>
        <dd>{separator === null ? 'A végpontok szomszédosak. Válassz két nem szomszédos csúcsot a csúcselválasztóhoz.'
          : separator.length === 0 ? '∅ · A végpontok eleve külön komponensben vannak.'
          : mode === 'edge' ? separator.map(index => {
            const { from, to } = graph.edges[index]
            return `${from}–${to}`
          }).join(', ') : separator.join(', ')}</dd>
      </div>
    </dl>
  </div>
}
