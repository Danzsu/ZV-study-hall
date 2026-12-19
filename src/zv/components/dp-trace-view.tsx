'use client'

import { useLayoutEffect, useRef, type ReactNode } from 'react'
import type { DpFrame } from '@/lib/dp-traces'
import { GraphTraceControls, LabHistory } from './graph-trace-controls'
import { TraceInstruction, TraceProgram } from './trace-instruction'
import base from './graph-algorithm-lab.module.css'
import styles from './sequence-labs.module.css'

export function DpTraceView({ steps, index, onMove, tableLabel, regionLabel, corner, columns, rows, emptyValue = '—', children, playback, program }: {
  program?: { lines: readonly string[]; active: number }
  steps: readonly DpFrame[]
  index: number
  onMove: (index: number) => void
  tableLabel: string
  regionLabel?: string
  corner: string
  columns: readonly ReactNode[]
  rows: readonly ReactNode[]
  emptyValue?: string
  children?: ReactNode
  playback?: { running: boolean; toggle: () => void; speedControl: ReactNode }
}) {
  const scroll = useRef<HTMLDivElement>(null)
  const frame = steps[index]
  const count = steps.length

  useLayoutEffect(() => {
    const container = scroll.current
    if (!container) return
    const revealCells = () => {
      const active = container.querySelector('[data-active]')
      if (!active) {
        if (index === 0) container.scrollLeft = 0
        return
      }
      const viewport = container.getBoundingClientRect()
      const bounds = active.getBoundingClientRect()
      const related = Array.from(container.querySelectorAll('[data-source]'), cell => cell.getBoundingClientRect())
      const left = Math.min(bounds.left, ...related.map(cell => cell.left))
      const right = Math.max(bounds.right, ...related.map(cell => cell.right))
      const visible = right - left <= viewport.width ? { left, right } : bounds
      if (visible.left < viewport.left) container.scrollLeft += Math.floor(visible.left - viewport.left)
      else if (visible.right > viewport.right) container.scrollLeft += Math.ceil(visible.right - viewport.right)
    }
    revealCells()
    const observer = new ResizeObserver(revealCells)
    observer.observe(container)
    observer.observe(container.querySelector('table')!)
    return () => observer.disconnect()
  }, [frame, index])

  const status = <p className={base.feedback} role="status" aria-atomic="true"><strong>{index}/{count - 1}. lépés. </strong>{frame.message}
    {program && <TraceInstruction {...program} />}
  </p>
  const legend = <p className={styles.legend}>
    <span>Aktuális cella</span><span>Felhasznált cella</span>
  </p>
  const table =
    <div className={`${styles.scrollTable} ${!playback ? styles.matrix : ''}`} data-series={rows.length === 1 || undefined}
      data-distances={playback && rows.length > 1 || undefined}
      ref={scroll} tabIndex={0} role="region" aria-label={regionLabel ?? `Görgethető táblázat – ${tableLabel}`}>
      <table aria-label={tableLabel}>
        <thead><tr><th scope="col">{corner}</th>
          {columns.map((label, column) => <th scope="col" key={column}>{label}</th>)}
        </tr></thead>
        <tbody>{frame.table.map((row, i) => <tr key={i}>
          <th scope="row">{rows[i]}</th>
          {row.map((value, j) => {
            const active = frame.active?.[0] === i && frame.active[1] === j
            const source = frame.sources.some(cell => cell[0] === i && cell[1] === j)
            return <td key={j} data-active={active || undefined} data-source={source || undefined}>
              {value ?? emptyValue}{(active || source) && <span className="sr-only">, {active ? 'aktuális cella' : 'felhasznált cella'}</span>}
            </td>
          })}
        </tr>)}</tbody>
      </table>
    </div>
  return <>
    <GraphTraceControls index={index} last={count - 1} onMove={onMove}
      playing={playback?.running} onPlayback={playback?.toggle}
      workspace={program || playback ? { visual: table, status, speed: playback?.speedControl } : undefined} />
    {program || playback ? <>{children}{legend}</> :
      <div className={styles.calculation} data-wide={columns.length>8 || undefined}>
        <div className={styles.reason}>
          {status}
          {children}
        </div>
        <div className={styles.values}>
          {table}
          {legend}
        </div>
      </div>}
    <LabHistory index={index} onMove={onMove} onPause={playback?.running ? playback.toggle : undefined}
      describe={i => steps[i].message} />
    {program && <TraceProgram className={base.code} {...program} />}
  </>
}
