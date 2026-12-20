// Timestamp ordering in the R/W model, after the decision table of Gajdos (2019) 10.9.1.
// Equality with R(A) or W(A) only happens when T itself read or wrote A last, so it is allowed.

export type TimestampOperation = { tx: string; action: 'READ' | 'WRITE'; item: string }
export type ItemTimes = { R: number; W: number }
// 1–6 are the book's abort/read cases; 'read' and 'write' are the allowed bottom row.
export type TimestampCase = 1 | 2 | 3 | 4 | 5 | 6 | 'read' | 'write'
export type TimestampFrame = {
  step: number
  operation: TimestampOperation
  before: Record<string, ItemTimes>
  after: Record<string, ItemTimes>
  outcome: { kind: 'skipped' } | { kind: 'decided'; case: TimestampCase; abort: boolean }
  aborted: string[]
}

export const timestampPresets = {
  gajdos: {
    label: 'Gajdos, 193. o.',
    timestamps: { T1: 50, T2: 60 },
    operations: ['T1 READ A', 'T2 READ A', 'T2 WRITE A', 'T1 WRITE A'],
  },
  timestampOnly: {
    label: 'Időbélyeggel igen, 2PL-lel nem',
    timestamps: { T1: 10, T2: 20, T3: 30 },
    operations: ['T1 WRITE A', 'T2 WRITE A', 'T3 WRITE A', 'T1 WRITE B', 'T2 WRITE B'],
  },
  lockingOnly: {
    label: '2PL-lel igen, időbélyeggel nem',
    timestamps: { T1: 10, T2: 20 },
    operations: ['T1 READ A', 'T2 WRITE B', 'T1 READ B'],
  },
  neither: {
    label: 'Egyikkel sem',
    timestamps: { T1: 10, T2: 20 },
    operations: ['T2 READ A', 'T1 WRITE A', 'T2 WRITE A'],
  },
} as const

export type TimestampPreset = keyof typeof timestampPresets

export function readOperations(lines: readonly string[]): TimestampOperation[] {
  return lines.map(line => {
    const [tx, action, item] = line.split(' ')
    return { tx, action: action === 'READ' ? 'READ' : 'WRITE', item }
  })
}

export function decide(action: TimestampOperation['action'], t: number, { R, W }: ItemTimes): TimestampCase {
  const belowRead = t < R
  const belowWrite = t < W
  if (action === 'READ') {
    if (belowRead && belowWrite) return 1
    if (belowRead) return 3
    if (belowWrite) return 5
    return 'read'
  }
  if (belowRead && belowWrite) return 2
  if (belowRead) return 4
  if (belowWrite) return 6
  return 'write'
}

export function timestampTrace(operations: TimestampOperation[], timestamps: Record<string, number>) {
  const items = [...new Set(operations.map(({ item }) => item))].sort()
  let times: Record<string, ItemTimes> = Object.fromEntries(items.map(item => [item, { R: 0, W: 0 }]))
  const aborted: string[] = []
  const frames: TimestampFrame[] = []
  for (const [index, operation] of operations.entries()) {
    const before = times
    const { tx, action, item } = operation
    if (aborted.includes(tx)) {
      frames.push({ step: index + 1, operation, before, after: before, outcome: { kind: 'skipped' }, aborted: [...aborted] })
      continue
    }
    const t = timestamps[tx]
    const decision = decide(action, t, before[item])
    const abort = decision !== 'read' && decision !== 'write' && decision !== 3
    if (abort) aborted.push(tx)
    else if (decision === 'read') times = { ...before, [item]: { ...before[item], R: Math.max(before[item].R, t) } }
    else if (decision === 'write') times = { ...before, [item]: { ...before[item], W: t } }
    frames.push({ step: index + 1, operation, before, after: times, outcome: { kind: 'decided', case: decision, abort }, aborted: [...aborted] })
  }
  return { frames, items, aborted }
}
