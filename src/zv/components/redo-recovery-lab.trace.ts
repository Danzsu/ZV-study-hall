// Redo recovery after a system failure, following the four steps of Gajdos (2019) 10.8.2.2.
// At a checkpoint (10.8.3) no transaction is running and every modified block is on disk,
// so the log never has a transaction that spans a checkpoint.

export type LogRecord =
  | { kind: 'begin' | 'commit'; tx: string }
  | { kind: 'update'; tx: string; item: string; value: number }
  | { kind: 'checkpoint' }

export type Disk = Record<string, number>

export type RedoFrame =
  | { phase: 'crash'; disk: Disk }
  | { phase: 'locks'; disk: Disk }
  | { phase: 'scan'; position: number; committed: string[]; disk: Disk }
  | { phase: 'consistent'; position: number; committed: string[]; disk: Disk }
  | { phase: 'redo'; position: number; committed: string[]; applied: boolean; previous: number; disk: Disk }
  | { phase: 'done'; committed: string[]; lost: string[]; disk: Disk }

export const initialDisk: Disk = { A: 10, B: 20, C: 30 }

export const redoLog: LogRecord[] = [
  { kind: 'begin', tx: 'T1' },
  { kind: 'update', tx: 'T1', item: 'A', value: 15 },
  { kind: 'commit', tx: 'T1' },
  { kind: 'begin', tx: 'T2' },
  { kind: 'update', tx: 'T2', item: 'B', value: 25 },
  { kind: 'commit', tx: 'T2' },
  { kind: 'checkpoint' },
  { kind: 'begin', tx: 'T3' },
  { kind: 'update', tx: 'T3', item: 'A', value: 40 },
  { kind: 'begin', tx: 'T4' },
  { kind: 'update', tx: 'T4', item: 'C', value: 35 },
  { kind: 'update', tx: 'T3', item: 'B', value: 50 },
  { kind: 'commit', tx: 'T3' },
  { kind: 'commit', tx: 'T4' },
]

// Crash points worth trying first: record counts on stable storage at the failure.
export const suggestedCrashes = [5, 7, 11, 13, 14]

export function formatRecord(record: LogRecord) {
  if (record.kind === 'checkpoint') return '(checkpoint)'
  if (record.kind === 'update') return `(${record.tx}, ${record.item}, ${record.value})`
  return `(${record.tx}, ${record.kind})`
}

// Positions are one-based log record numbers; 0 means the start of the log.
function lastCheckpoint(log: LogRecord[], crashAfter: number) {
  for (let position = crashAfter; position >= 1; position--) {
    if (log[position - 1].kind === 'checkpoint') return position
  }
  return 0
}

// Disk content at the failure. The checkpoint forced every earlier committed write to disk.
// Assumption of the lab: committed writes after the last checkpoint are not on disk yet.
// Redo logging never lets an uncommitted value reach the database.
export function diskAtCrash(log: LogRecord[], crashAfter: number, initial: Disk) {
  const disk = { ...initial }
  for (const record of log.slice(0, lastCheckpoint(log, crashAfter))) {
    if (record.kind === 'update') disk[record.item] = record.value
  }
  return disk
}

export function redoRecoveryTrace(log: LogRecord[], crashAfter: number, initial: Disk) {
  let disk = diskAtCrash(log, crashAfter, initial)
  const frames: RedoFrame[] = [{ phase: 'crash', disk }, { phase: 'locks', disk }]
  const committed: string[] = []
  const consistent = lastCheckpoint(log, crashAfter)
  for (let position = crashAfter; position > consistent; position--) {
    const record = log[position - 1]
    if (record.kind === 'commit') committed.push(record.tx)
    frames.push({ phase: 'scan', position, committed: [...committed], disk })
  }
  frames.push({ phase: 'consistent', position: consistent, committed: [...committed], disk })
  for (let position = consistent + 1; position <= crashAfter; position++) {
    const record = log[position - 1]
    if (record.kind !== 'update') continue
    const applied = committed.includes(record.tx)
    const previous = disk[record.item]
    if (applied) disk = { ...disk, [record.item]: record.value }
    frames.push({ phase: 'redo', position, committed: [...committed], applied, previous, disk })
  }
  const started = log.slice(consistent, crashAfter).flatMap(record => record.kind === 'begin' ? [record.tx] : [])
  const lost = started.filter(tx => !committed.includes(tx))
  frames.push({ phase: 'done', committed: [...committed], lost, disk })
  return { frames, consistent }
}
