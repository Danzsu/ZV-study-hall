import styles from './trace-instruction.module.css'

type Program = { lines: readonly string[]; active: number }

export function TraceInstruction({ lines, active }: Program) {
  return <span className={styles.instruction} data-code-line={active}>
    <b>{active + 1}. sor</b>{' '}<code>{lines[active]}</code>
  </span>
}

export function TraceProgram({ lines, active, label = 'Magyar pszeudokód', className }: Program & {
  label?: string
  className?: string
}) {
  return <ol className={className} aria-label={label} data-trace-program="">
    {lines.map((line, i) => <li key={line} aria-current={i === active ? 'step' : undefined}>
      <code>{line}</code>
    </li>)}
  </ol>
}
