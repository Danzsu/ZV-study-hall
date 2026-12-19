import type { ReactNode } from 'react'
import styles from './lab-step.module.css'

export function LabStep({ visual, title, children, next, label, idle, progress, showTotal = true }: {
  visual: ReactNode
  title: string
  children: ReactNode
  next?: string
  label?: string
  idle?: boolean
  showTotal?: boolean
  progress: { index: number; last: number }
}) {
  return <div className={styles.layout}>
    <div className={styles.visual}>{visual}</div>
    <div className={styles.note} role="status" aria-label={label} aria-atomic="true">
      <small>{progress.index}{showTotal && `/${progress.last}`}. lépés</small>
      <strong key={progress.index}>{title}</strong>
      {children}
      {!idle && <p className={styles.next}><b>{next ? 'Következik' : 'Vége'}</b> {next || 'A futás befejeződött.'}</p>}
    </div>
  </div>
}
