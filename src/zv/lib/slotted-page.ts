export const slottedPage = { bytes: 128, headerBytes: 16, slotBytes: 4, slots: 3 }
export const slottedInsertSizes = [24, 40, 56] as const

type RecordPosition = { slot: number; label: string; start: number; end: number }
type Region = { label: string; kind: 'metadata' | 'record' | 'free'; start: number; end: number }

const firstRecordByte = slottedPage.headerBytes + slottedPage.slotBytes * slottedPage.slots
const initial: readonly RecordPosition[] = [
  { slot: 0, label: 'A', start: 100, end: 128 },
  { slot: 1, label: 'B', start: 76, end: 100 },
  { slot: 2, label: 'C', start: 56, end: 76 },
]

function pageState(records: readonly RecordPosition[]) {
  const regions: Region[] = [{ label: 'Fejléc és slotok', kind: 'metadata', start: 0, end: firstRecordByte }]
  let cursor = firstRecordByte
  for (const { label, start, end } of records.toSorted((a, b) => a.start - b.start)) {
    if (cursor < start) regions.push({ label: 'Szabad', kind: 'free', start: cursor, end: start })
    regions.push({ label, kind: 'record', start, end })
    cursor = end
  }
  if (cursor < slottedPage.bytes) regions.push({ label: 'Szabad', kind: 'free', start: cursor, end: slottedPage.bytes })
  const holes = regions.filter(region => region.kind === 'free')
  const lengths = holes.map(({ start, end }) => end - start)
  return { records: records.toSorted((a, b) => a.slot - b.slot), regions, holes,
    free: lengths.reduce((sum, size) => sum + size, 0), largest: Math.max(0, ...lengths) }
}

export function slottedInsertTrace(bytes: number) {
  if (!Number.isSafeInteger(bytes) || bytes < 1 || bytes > slottedPage.bytes) throw new RangeError('Invalid record length')
  const opened = pageState(initial.filter(record => record.slot !== 1))
  const result: 'direct' | 'compact' | 'full' = bytes <= opened.largest ? 'direct' : bytes <= opened.free ? 'compact' : 'full'
  const frames = [
    { title: 'Kezdőállapot', message: 'A három slot foglalt. A sraffozás jelzi a szabad helyet.', ...pageState(initial) },
    { title: 'B törlése', message: 'Az 1. slot felszabadul. C miatt a két szabad tartomány még nem ér össze.', ...opened },
  ]
  let available = opened
  if (result === 'compact') {
    let end = slottedPage.bytes
    available = pageState(opened.records.toSorted((a, b) => b.start - a.start).map(record => {
      const packed = { ...record, start: end - (record.end - record.start), end }
      end = packed.start
      return packed
    }))
    frames.push({ title: 'A lap tömörítése',
      message: `C átkerül A mellé, a 2. slotja megmarad. A legnagyobb rés ${opened.largest} helyett ${available.largest} bájt. Az összes szabad hely nem változik.`,
      ...available })
  }
  const hole = available.holes.findLast(({ start, end }) => end - start >= bytes)
  if (hole) {
    frames.push({ title: 'D beszúrása', message: `D ${bytes} bájtja elfér. Az 1. slot újra használatban van.`,
      ...pageState([...available.records, { slot: 1, label: 'D', start: hole.end - bytes, end: hole.end }]) })
  } else {
    frames.push({ title: 'Másik lap kell', message: `D ${bytes} bájtot kér. Ezen a lapon összesen ${available.free} bájt szabad.`,
      ...available })
  }
  return { frames, result }
}
