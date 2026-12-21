export function readInteger(text: string): number | null {
  const value = Number(text)
  return /^[-+]?\d+$/.test(text.trim()) && Number.isSafeInteger(value) ? value : null
}

export function readArray(text: string, limit: number): number[] | null {
  const tokens = text.trim().split(/[\s,]+/)
  if (tokens.length > limit) return null
  const values = tokens.map(readInteger)
  return values.every(value => value !== null) ? values : null
}

export const sortingNames = {
  insertion: 'Beszúrásos rendezés',
  merge: 'Összefésüléses rendezés',
  quick: 'Gyorsrendezés (Lomuto)',
} as const
export type SortAlgorithm = keyof typeof sortingNames
type Entry = { value: number; originalIndex: number }
export type SortFrame = {
  entries: Entry[]
  compared: number[]
  pivot?: number
  buffer?: Entry[]
  held?: Entry
  comparisons: number
  writes: number
  message: string
}

export const sortingStability: Record<SortAlgorithm, boolean> = {
  insertion: true, merge: true, quick: false,
}

export function observedStability(sorted: readonly Entry[]): boolean | null {
  let hasEqualKeys = false
  for (let i = 1; i < sorted.length; i++) {
    const previous = sorted[i - 1]
    const current = sorted[i]
    if (previous.value !== current.value) continue
    hasEqualKeys = true
    if (previous.originalIndex > current.originalIndex) return false
  }
  return hasEqualKeys ? true : null
}

export function sortTrace(values: readonly number[], algorithm: SortAlgorithm): SortFrame[] {
  const entries = values.map((value, originalIndex) => ({ value, originalIndex }))
  const frames: SortFrame[] = []
  let comparisons = 0
  let writes = 0

  function record(message: string, extra: Pick<SortFrame, 'pivot' | 'buffer' | 'held'> = {}, compared: number[] = []) {
    frames.push({ entries: [...entries], comparisons, writes, message, compared, ...extra })
  }

  function swap(left: number, right: number) {
    if (left === right) return
    const current = entries[left]
    entries[left] = entries[right]
    entries[right] = current
    writes += 2
  }

  function insertion() {
    for (let i = 1; i < entries.length; i++) {
      const held = entries[i]
      record(`A(z) ${i}. indexen álló ${held.value} értéket félretesszük, amíg megkeressük a helyét.`, { held }, [i])
      let j = i
      while (j > 0) {
        const left = entries[j - 1].value
        comparisons++
        const shift = left > held.value
        record(`${left} és ${held.value} összehasonlítása. ${shift ? 'A bal elem nagyobb, ezért jobbra toljuk.' : 'A bal elem legfeljebb akkora, itt megállunk.'}`, { held }, [j - 1])
        if (!shift) break
        entries[j] = entries[j - 1]
        writes++
        record(`${left} a(z) ${j}. indexre tolódott.`, { held }, [j])
        j--
      }
      entries[j] = held
      writes++
      record(`A félretett ${held.value} értéket a(z) ${j}. indexre írjuk.`, {}, [j])
    }
  }

  function merge(low: number, high: number) {
    if (low >= high) return
    const middle = Math.floor((low + high) / 2)
    record(`A(z) ${low}–${high}. tartományt kettévágjuk a(z) ${middle}. index után.`)
    merge(low, middle)
    merge(middle + 1, high)
    const buffer = entries.slice(low, high + 1)
    let left = 0
    let right = middle - low + 1
    const split = right
    for (let dest = low; dest <= high; dest++) {
      let next: Entry
      let reason: string
      if (left < split && right < buffer.length) {
        const a = buffer[left].value
        const b = buffer[right].value
        comparisons++
        next = a <= b ? buffer[left++] : buffer[right++]
        reason = a === b ? 'Egyenlő kulcsoknál a bal fél eleme következik.' : `${a} és ${b} közül a kisebb következik.`
      } else {
        next = left < split ? buffer[left++] : buffer[right++]
        reason = 'Az egyik fél elfogyott, a másikból folytatjuk.'
      }
      entries[dest] = next
      writes++
      record(`${reason} A(z) ${dest}. indexre ${next.value} kerül.`, { buffer }, [dest])
    }
  }

  function quick(low: number, high: number) {
    if (low >= high) return
    const pivot = entries[high].value
    let boundary = low
    record(`A jobb szélső elemet választjuk pivotnak, értéke ${pivot}.`, { pivot: high })
    for (let scan = low; scan < high; scan++) {
      const value = entries[scan].value
      comparisons++
      const goesLeft = value <= pivot
      record(`${value} ${goesLeft ? 'legfeljebb' : 'nagyobb, mint'} ${pivot}, ezért a pivot ${goesLeft ? 'bal' : 'jobb'} oldalára tartozik.`, { pivot: high }, [scan])
      if (!goesLeft) continue
      const dest = boundary++
      if (dest !== scan) {
        swap(dest, scan)
        record(`Csere a(z) ${dest}. és ${scan}. index között, hogy ${value} a bal részbe kerüljön.`, { pivot: high }, [dest, scan])
      }
    }
    swap(boundary, high)
    record(`A pivot végleges helye a(z) ${boundary}. index. A két oldalt külön folytatjuk.`, { pivot: boundary })
    quick(low, boundary - 1)
    quick(boundary + 1, high)
  }

  record('A tömb kiinduló sorrendje.')
  if (algorithm === 'insertion') insertion()
  else if (algorithm === 'merge') merge(0, entries.length - 1)
  else quick(0, entries.length - 1)
  record(`A rendezés kész. Eredmény: ${entries.map(entry => entry.value).join(', ')}.`)
  return frames
}
