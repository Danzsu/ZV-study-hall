export type QueensFrame = {
  columns: number[]
  row: number
  column: number
  conflict: number
  action: 'start' | 'reject' | 'place' | 'back' | 'solved' | 'exhausted'
}

export function queensTrace(size: number) {
  if (!Number.isInteger(size) || size < 2 || size > 6) throw new RangeError('A táblaméret 2–6.')
  const columns: number[] = []
  const frames: QueensFrame[] = []
  function record(action: QueensFrame['action'], row = -1, column = -1, conflict = -1) {
    frames.push({ action, columns: [...columns], row, column, conflict })
  }
  function search(row: number): boolean {
    if (row === size) { record('solved'); return true }
    for (let column = 0; column < size; column++) {
      const conflict = columns.findIndex((other, r) => other === column || Math.abs(other - column) === row - r)
      if (conflict >= 0) { record('reject', row, column, conflict); continue }
      columns.push(column)
      record('place', row, column)
      if (search(row + 1)) return true
      columns.pop()
      record('back', row, column)
    }
    return false
  }
  record('start')
  if (!search(0)) record('exhausted')
  return frames
}
