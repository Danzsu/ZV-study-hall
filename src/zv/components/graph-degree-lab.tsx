'use client'

import { useId, useState } from 'react'
import { PixelIcon } from './pixel-icon'
import styles from './graph-degree-lab.module.css'

const vertices = [
  { label: 'A', x: 25, y: 25 },
  { label: 'B', x: 75, y: 25 },
  { label: 'C', x: 50, y: 49 },
  { label: 'D', x: 22, y: 78 },
  { label: 'E', x: 78, y: 78 },
]

type Edge = readonly [number, number]
const empty = { edges: [] as Edge[], selected: null as number | null, message: 'A gráf él nélkül indul.' }

export function GraphDegreeLab() {
  const heading = useId()
  const [{ edges, selected, message }, setGraph] = useState(empty)
  const degrees = vertices.map((_, index) => edges.filter(edge => edge.includes(index)).length)
  const sum = degrees.reduce((total, degree) => total + degree, 0)

  function choose(index: number) {
    setGraph(current => {
      if (current.selected === null) return {
        ...current, selected: index, message: `${vertices[index].label} kijelölve. Válassz másik csúcsot.`,
      }
      if (index === current.selected) return { ...current, selected: null, message: 'A kijelölés megszűnt.' }

      const start = Math.min(index, current.selected)
      const end = Math.max(index, current.selected)
      const existing = current.edges.findIndex(([a, b]) => a === start && b === end)
      const label = `${vertices[start].label}–${vertices[end].label}`
      return {
        selected: null,
        edges: existing >= 0 ? current.edges.filter((_, position) => existing !== position) : [...current.edges, [start, end]],
        message: existing >= 0 ? `A(z) ${label} él törölve.` : `A(z) ${label} él hozzáadva.`,
      }
    })
  }

  return <section className={`lab ${styles.lab}`} aria-labelledby={heading}>
    <h3 id={heading}>A fokszámösszeg vizsgálata</h3>
    <p>Válassz két különböző csúcsot. Új él esetén mindkét végpont fokszáma eggyel nő. Ugyanezzel a párral törölheted az élt.</p>
    <span id={`${heading}-vertex-description`} className="sr-only">Csúcsnév és fokszám</span>
    <div className={styles.layout}>
      <div className={styles.diagram} role="group" aria-label="A gráf csúcsai">
        <svg className={styles.edges} viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          {edges.map(([a, b]) => <line key={`${a}-${b}`} x1={vertices[a].x} y1={vertices[a].y}
            x2={vertices[b].x} y2={vertices[b].y} vectorEffect="non-scaling-stroke" />)}
        </svg>
        {vertices.map(({ label, x, y }, index) => <button key={label} type="button" className={styles.vertex}
          style={{ left: `${x}%`, top: `${y}%` }} onClick={() => choose(index)}
          aria-describedby={`${heading}-vertex-description`} aria-pressed={selected === index}>
          <strong>{label}</strong>{' '}
          <small>{degrees[index]}</small>
        </button>)}
      </div>
      <div className={styles.results}>
        <dl className={styles.metrics}>
          <div><dt>Élek száma</dt><dd>{edges.length}</dd></div>
          <div><dt>Fokszámösszeg</dt><dd>{sum}</dd></div>
        </dl>
        <p className={styles.equation}>{sum} = 2 × {edges.length}</p>
        <p className={styles.edgesList}><strong>Élek</strong> {edges.length
          ? edges.map(([a, b]) => `${vertices[a].label}–${vertices[b].label}`).join(', ') : 'nincsenek'}</p>
        <button className="button" type="button" onClick={() => setGraph({ ...empty, message: 'A gráf alaphelyzetben van.' })}>
          <PixelIcon name="back" size={16} /> Alaphelyzet
        </button>
      </div>
    </div>
    <p className={styles.status} role="status">{message} Élek száma {edges.length}. Fokszámösszeg {sum}.</p>
  </section>
}
