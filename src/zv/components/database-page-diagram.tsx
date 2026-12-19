import { useId } from 'react'
import type { PageDiagram } from '@/lib/database-practice/frames'
import styles from './database-exercise.module.css'

export function DatabasePageDiagram({ diagram }: { diagram: PageDiagram }) {
  const marker = useId()
  const height = diagram.levels.length * 62
  const points = new Map(diagram.levels.flatMap((level,row) => level.map((label,i) =>
    [label, { x: 320 * (i + .5) / level.length, y: 30 + row * 62 }] as const)))
  return <svg className={styles.diagram} viewBox={`0 0 320 ${height}`} aria-hidden="true">
    <defs><marker id={marker} viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto" markerUnits="userSpaceOnUse">
      <path d="M0 0 L8 4 L0 8z" fill="currentColor" />
    </marker></defs>
    {diagram.links.map(([from,to]) => {
      const a = points.get(from)!, b = points.get(to)!
      const sameRow = a.y === b.y
      const sign = Math.sign(b.x - a.x)
      const offset = sameRow && diagram.links.some(([u,v]) => u===to && v===from) ? sign*7 : 0
      return <line key={from + '-' + to} x1={a.x + (sameRow ? sign*31 : 0)} y1={a.y + (sameRow ? offset : 15)}
        x2={b.x - (sameRow ? sign*31 : 0)} y2={b.y + (sameRow ? offset : -15)} markerEnd={diagram.directed ? `url(#${marker})` : undefined} />
    })}
    {Array.from(points, ([label,{x,y}]) => <g key={label} data-active={diagram.active === label || undefined}>
      <rect x={x-30} y={y-14} width={60} height={28} rx={4} /><text x={x} y={y}>{label}</text>
    </g>)}
  </svg>
}
