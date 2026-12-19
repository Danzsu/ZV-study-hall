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

type SearchFrame = {
  low: number
  high: number
  mid: number | null
  found: boolean
  message: string
}

export function binarySearchTrace(values: readonly number[], target: number): SearchFrame[] {
  let low = 0
  let high = values.length - 1
  const frames: SearchFrame[] = [{ low, high, mid: null, found: false, message: 'A teljes tömb a keresési tartomány.' }]
  while (low <= high) {
    const mid = Math.floor((low + high) / 2)
    const value = values[mid]
    if (value === target) {
      frames.push({ low, high, mid, found: true, message: `Találat: ${target} a(z) ${mid}. indexen.` })
      break
    }
    const checked = `A(z) ${mid}. indexen ${value} áll, ami ${value < target ? 'kisebb' : 'nagyobb'} mint ${target}. `
    if (value < target) low = mid + 1
    else high = mid - 1
    const result = low > high ? 'Nincs találat: a keresési tartomány elfogyott.'
      : `A ${value < target ? 'jobb' : 'bal'} oldalon folytatjuk, a(z) ${low}–${high}. index között.`
    frames.push({ low, high, mid, found: false, message: checked + result })
  }
  return frames
}

export const sortingNames = {
  insertion: 'Beszúrásos rendezés',
  merge: 'Összefésüléses rendezés',
  quick: 'Gyorsrendezés (Lomuto)',
  bubble: 'Buborékrendezés',
  heap: 'Kupacos rendezés',
} as const
export type SortAlgorithm = keyof typeof sortingNames
type Entry = { value: number; originalIndex: number }
type RadixFrame = { entries: Entry[]; place: number | null; buckets: Entry[][] }

export function decimalRadixTrace(values: readonly number[]): RadixFrame[] {
  if (values.length === 0 || values.length > 8
    || values.some(value => !Number.isInteger(value) || value < 0 || value > 999)) return []
  let entries = values.map((value, originalIndex) => ({ value, originalIndex }))
  const frames: RadixFrame[] = [{ entries, place: null, buckets: [] }]
  const width = Math.max(...values.map(value => String(value).length))
  for (let place = 0; place < width; place++) {
    const power = 10 ** place
    const buckets = Array.from({ length: 10 }, (): Entry[] => [])
    for (const entry of entries) buckets[Math.floor(entry.value / power) % 10].push(entry)
    entries = buckets.flat()
    frames.push({ entries, place, buckets })
  }
  return frames
}

export type SortFrame = {
  codeLine?: number
  entries: Entry[]
  compared: number[]
  pivot?: number
  range?: [number, number]
  finalFrom?: number
  buffer?: Entry[]
  held?: Entry
  comparisons: number
  writes: number
  message: string
}

export const sortingStability: Record<SortAlgorithm, boolean> = {
  insertion: true, merge: true, quick: false, bubble: true, heap: false,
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

  function record(codeLine: number | undefined, message: string, extra: Pick<SortFrame, 'pivot' | 'range' | 'finalFrom' | 'buffer' | 'held'> = {}, compared: number[] = []) {
    frames.push({ codeLine, entries: [...entries], comparisons, writes, message, compared, ...extra })
  }

  function swap(left: number, right: number) {
    if (left === right) return
    const current = entries[left]
    entries[left] = entries[right]
    entries[right] = current
    writes += 2
  }

  function bubble() {
    for (let end = entries.length - 1; end > 0; end--) {
      const range: [number, number] = [0, end]
      let swapped = false
      for (let left = 0; left < end; left++) {
        const right = left + 1
        const a = entries[left].value
        const b = entries[right].value
        const outOfOrder = a > b
        comparisons++
        record(0, `${a} és ${b} összehasonlítása. ${outOfOrder ? 'A bal elem nagyobb, csere következik.' : 'A sorrend helyes, nincs csere.'}`, { range }, [left, right])
        if (outOfOrder) {
          swap(left, right)
          swapped = true
          record(1, `Csere. A(z) ${left}. indexre ${b}, a(z) ${right}. indexre ${a} került.`, { range }, [left, right])
        }
      }
      if (!swapped) {
        record(2, 'Ebben a menetben nem volt csere. A megmaradt tartomány rendezett.', { range })
        return
      }
      record(2, `A legnagyobb még vizsgált elem végleges helye a(z) ${end}. index.`, { range }, [end])
    }
  }

  function insertion() {
    for (let i = 1; i < entries.length; i++) {
      const range: [number, number] = [0, i]
      const held = entries[i]
      record(0, `A(z) ${i}. indexen álló ${held.value} értéket félretesszük, amíg megkeressük a helyét.`, { range, held }, [i])
      let j = i
      while (j > 0) {
        const left = entries[j - 1].value
        comparisons++
        const shift = left > held.value
        record(1, `${left} és ${held.value} összehasonlítása. ${shift ? 'A bal elem nagyobb, ezért jobbra toljuk.' : 'A bal elem legfeljebb akkora, itt megállunk.'}`, { range, held }, [j - 1])
        if (!shift) break
        entries[j] = entries[j - 1]
        writes++
        record(1, `${left} a(z) ${j}. indexre tolódott.`, { range, held }, [j])
        j--
      }
      entries[j] = held
      writes++
      record(2, `A félretett ${held.value} értéket a(z) ${j}. indexre írjuk.`, { range }, [j])
    }
  }

  function merge(low: number, high: number) {
    if (low >= high) return
    const middle = Math.floor((low + high) / 2)
    const range: [number, number] = [low, high]
    record(0, `A(z) ${low}–${high}. tartományt kettévágjuk a(z) ${middle}. index után.`, { range })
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
      record(2, `${reason} A(z) ${dest}. indexre ${next.value} kerül.`, { range, buffer }, [dest])
    }
  }

  function quick(low: number, high: number) {
    if (low >= high) return
    const range: [number, number] = [low, high]
    const pivot = entries[high].value
    let boundary = low
    record(0, `A jobb szélső elemet választjuk pivotnak, értéke ${pivot}.`, { range, pivot: high })
    for (let scan = low; scan < high; scan++) {
      const value = entries[scan].value
      comparisons++
      const goesLeft = value <= pivot
      record(1, `${value} ${goesLeft ? 'legfeljebb' : 'nagyobb, mint'} ${pivot}, ezért a pivot ${goesLeft ? 'bal' : 'jobb'} oldalára tartozik.`, { range, pivot: high }, [scan])
      if (!goesLeft) continue
      const dest = boundary++
      if (dest !== scan) {
        swap(dest, scan)
        record(1, `Csere a(z) ${dest}. és ${scan}. index között, hogy ${value} a bal részbe kerüljön.`, { range, pivot: high }, [dest, scan])
      }
    }
    swap(boundary, high)
    record(2, `A pivot végleges helye a(z) ${boundary}. index. A két oldalt külön folytatjuk.`, { range, pivot: boundary })
    quick(low, boundary - 1)
    quick(boundary + 1, high)
  }

  function heap() {
    function sift(root: number, size: number) {
      const state = { range: [0, size - 1] as [number, number], finalFrom: size }
      while (2 * root + 1 < size) {
        const left = 2 * root + 1
        const right = left + 1
        let child = left
        if (right < size) {
          comparisons++
          if (entries[right].value > entries[left].value) child = right
          record(2, 'A két gyerek közül ezt a nagyobb kulcsot vizsgáljuk: ' + entries[child].value + '.', state, [left, right])
        }
        comparisons++
        const settled = entries[root].value >= entries[child].value
        record(2,
          settled ? 'A szülő kulcsa elég nagy. A visszasüllyesztés itt véget ér.' : 'A nagyobb gyerek felkerül a szülő helyére.',
          state, [root, child],
        )
        if (settled) break
        swap(root, child)
        record(2, 'A két elem helyet cserélt.', state, [root, child])
        root = child
      }
    }

    const size = entries.length
    if (size === 0) return
    for (let root = Math.floor(size / 2) - 1; root >= 0; root--) sift(root, size)
    record(0, 'Elkészült a maximumkupac.', { range: [0, size - 1], finalFrom: size })
    for (let end = size - 1; end > 0; end--) {
      const maximum = entries[0].value
      swap(0, end)
      const state = { range: [0, end - 1] as [number, number], finalFrom: end }
      record(1, maximum + ' végleges helye a(z) ' + end + '. index.', state, [0, end])
      sift(0, end)
      record(2, 'Az aktív rész ismét maximumkupac.', state)
    }
  }

  record(undefined, 'A tömb kiinduló sorrendje.')
  if (algorithm === 'insertion') insertion()
  else if (algorithm === 'merge') merge(0, entries.length - 1)
  else if (algorithm === 'bubble') bubble()
  else if (algorithm === 'heap') heap()
  else quick(0, entries.length - 1)
  record(undefined, `A rendezés kész. Eredmény: ${entries.map(entry => entry.value).join(', ')}.`, algorithm === 'heap' ? { finalFrom: 0 } : {})
  return frames
}
