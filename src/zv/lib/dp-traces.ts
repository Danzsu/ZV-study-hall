export type DpCell = readonly [row: number, column: number]

export type DpFrame = {
  table: (number | null)[][]
  message: string
  active?: DpCell
  sources: DpCell[]
}

export const fibonacciLimit = 20
export const pascalLimit = 12
export const textDpLimit = 12
export const lisLimit = 12

type LisFrame = DpFrame & {
  backtrackStart?: true
  selected?: number[]
}

export function lisTrace(values: readonly number[]): LisFrame[] {
  if (!values.length) return []

  const lengths = Array<number | null>(values.length).fill(null)
  const predecessors = Array<number | null>(values.length).fill(null)
  const steps: LisFrame[] = []
  let end = 0

  function record(message: string, active?: DpCell, sources: DpCell[] = []) {
    steps.push({ table: [[...lengths], [...predecessors]], message, active, sources })
  }

  record('Balról jobbra haladunk. Minden helyhez kiszámítjuk az ott végződő leghosszabb szigorúan növekvő részsorozat hosszát.')
  for (let i = 0; i < values.length; i++) {
    lengths[i] = 1
    record(`A tömb ${i + 1}. helyén álló ${values[i]} önmagában 1 hosszú részsorozat.`, [0, i])
    for (let j = 0; j < i; j++) {
      const active: DpCell = [0, i]
      const source: DpCell = [0, j]
      if (values[j] >= values[i]) {
        record(`A tömb ${j + 1}. helyén álló ${values[j]} nem kisebb, mint ${values[i]}, ezért innen nem folytatható szigorúan növekvően.`,
          active, [source])
        continue
      }
      const candidate = lengths[j]! + 1
      if (candidate > lengths[i]!) {
        lengths[i] = candidate
        predecessors[i] = j + 1
        record(`A tömb ${j + 1}. helyén álló ${values[j]} után jöhet ${values[i]}. A hossz ${lengths[j]} + 1 = ${candidate}. Az előd pozíciója ${j + 1}.`, active, [source])
      } else {
        record(`Innen folytatva a tömb ${i + 1}. helyére a hossz ${candidate} lenne. Megtartjuk a jelenlegi ${lengths[i]} hosszú megoldást.`,
          active, [source])
      }
    }
    if (lengths[i]! > lengths[end]!) end = i
  }

  const table = [lengths, predecessors]
  steps.push({ table, active: [0, end], sources: [], backtrackStart: true,
    message: `A legnagyobb hossz ${lengths[end]}. A tömb ${end + 1}. helyén álló ${values[end]} értéktől követjük az elődöket. Azonos hossz esetén az elsőként megtalált megoldást tartjuk meg.` })

  const selected: number[] = []
  let current = end
  for (;;) {
    selected.unshift(current)
    const predecessor = predecessors[current]
    const message = `Kiválasztjuk a tömb ${current + 1}. helyén álló ${values[current]} értéket.`
    steps.push({
      table, active: [0, current], selected: [...selected],
      sources: predecessor === null ? [] : [[1, current], [0, predecessor - 1]],
      message: predecessor === null ? `${message} Nincs elődje, itt kezdődik a részsorozat.`
        : `${message} Az elődje a tömb ${predecessor}. helyén áll, az értéke ${values[predecessor - 1]}. Oda lépünk vissza.`,
    })
    if (predecessor === null) break
    current = predecessor - 1
  }
  steps.push({ table, sources: selected.map(column => [0, column]), selected,
    message: `Egy leghosszabb növekvő részsorozat hossza ${selected.length}. Az értékei eredeti sorrendben ${selected.map(i => values[i]).join(', ')}.` })
  return steps
}

export const floydWarshallWeightLimit = 20
export const floydWarshallVertices = ['A', 'B', 'C'] as const

export function floydWarshallDemoTrace(returnWeight: number): DpFrame[] {
  if (!Number.isInteger(returnWeight) || Math.abs(returnWeight) > floydWarshallWeightLimit) return []

  let table: DpFrame['table'] = [[0, 3, 10], [null, 0, -2], [returnWeight, null, 0]]
  const steps: DpFrame[] = [{
    table, sources: [], message: 'A kezdőmátrix a közvetlen élek súlyait mutatja. A főátlóban az üres utak költsége nulla.',
  }]
  for (const [k, intermediate] of floydWarshallVertices.entries()) {
    const previous = table
    table = previous.map(row => [...row])
    const previousStepCount = steps.length
    for (const [i, start] of floydWarshallVertices.entries()) {
      for (const [j, end] of floydWarshallVertices.entries()) {
        const first = previous[i][k]
        const second = previous[k][j]
        if (first === null || second === null) continue
        const oldDistance = previous[i][j]
        const total = first + second
        if (oldDistance !== null && total >= oldDistance) continue
        table[i][j] = total
        const sourceCells: DpCell[] = [[i, k], [k, j]]
        const sources = sourceCells.filter(([row, column]) => table[row][column] === previous[row][column])
        steps.push({ table: table.map(row => [...row]), active: [i, j], sources,
          message: `Köztes csúcs ${intermediate}. A ${start} → ${end} értéke ${oldDistance ?? '∞'} helyett ${total}. Az előző fázisban ${start} → ${intermediate} értéke ${first}, ${intermediate} → ${end} értéke ${second}. Összegük ${total}.`,
        })
      }
    }
    if (steps.length === previousStepCount) {
      steps.push({ table, sources: [], message: `Köztes csúcs ${intermediate}. Ebben a fázisban egyik cella értéke sem csökken.` })
    }
  }
  const negativeVertices = floydWarshallVertices.filter((_, vertex) => (table[vertex][vertex] ?? 0) < 0)
  steps.push({ table, sources: [], message: negativeVertices.length
    ? `Negatív kör. A főátló itt negatív: ${negativeVertices.join(', ')}. Ebben a gráfban bármely két csúcs között újra meg újra bejárhatjuk a kört, így nincs véges minimum.`
    : 'A főátló egyik értéke sem negatív. A táblázat a csúcspárok legrövidebb távolságát mutatja.',
  })
  return steps
}

export function fibonacciTrace(n: number): DpFrame[] {
  const row = Array<number | null>(n + 1).fill(null)
  row[0] = 0
  if (n > 0) row[1] = 1
  const steps: DpFrame[] = [{
    table: [[...row]], sources: [],
    message: n > 0 ? 'F(0) = 0 és F(1) = 1 a két alapérték.' : 'F(0) = 0 az alapérték.',
  }]
  for (let i = 2; i <= n; i++) {
    const previous = row[i - 1]!
    const before = row[i - 2]!
    row[i] = previous + before
    steps.push({ table: [[...row]], active: [0, i], sources: [[0, i - 1], [0, i - 2]],
      message: `F(${i}) = F(${i - 1}) + F(${i - 2}) = ${previous} + ${before} = ${row[i]}.` })
  }
  steps.push({ table: [[...row]], active: [0, n], sources: [],
    message: `A keresett érték F(${n}) = ${row[n]}.` })
  return steps
}

export function pascalTrace(n: number, k: number): DpFrame[] {
  const table = Array.from({ length: n + 1 }, (_, row) =>
    Array.from<number, number | null>({ length: k + 1 }, (_, column) => column === 0 ? 1 : column > row ? 0 : null))
  const steps: DpFrame[] = []

  function record(message: string, active?: DpCell, sources: DpCell[] = []) {
    steps.push({ table: table.map(row => [...row]), message, active, sources })
  }

  record('Nulla elemet egyféleképp választunk. Ha több elemet kérünk, mint amennyi van, a cella értéke nulla.')
  for (let i = 1; i <= n; i++) {
    for (let j = 1; j <= Math.min(i, k); j++) {
      const include = table[i - 1][j - 1]!
      const exclude = table[i - 1][j]!
      table[i][j] = include + exclude
      record(`B[${i}, ${j}] = ${include} + ${exclude} = ${table[i][j]}. Az első tagban az utolsó elem bekerül, a másodikban kimarad.`,
        [i, j], [[i - 1, j - 1], [i - 1, j]])
    }
  }
  record(`A keresett érték B[${n}, ${k}] = ${table[n][k]}.`, [n, k])
  return steps
}

type EditCandidate = { name: string; direction: string; cell: DpCell; cost: number }
type EditOption = EditCandidate & { previous: number; total: number }
export type EditOperation = {
  position: number
  removed?: string
  inserted?: string
  description: string
  before: string
  after: string
}
export type EditDistanceFrame = DpFrame & {
  options?: EditOption[]
  backtrackStart?: true
  edit?: EditOperation
  edits?: EditOperation[]
}

export function editDistanceTrace(source: readonly string[], target: readonly string[]): EditDistanceFrame[] {
  const table = Array.from({ length: source.length + 1 }, (_, i) =>
    Array.from<number, number | null>({ length: target.length + 1 }, (_, j) => i === 0 ? j : j === 0 ? i : null))
  const steps: EditDistanceFrame[] = []

  function record(message: string, active?: DpCell, options?: EditOption[]) {
    steps.push({ table: table.map(row => [...row]), message, active, options, sources: options?.map(option => option.cell) ?? [] })
  }

  record('Az első sorban j beszúrás kell az üres szövegből a cél első j karakteréhez. Az első oszlopban i törlés kell a kiinduló szöveg első i karakteréből az üres szöveghez.')
  for (let i = 1; i <= source.length; i++) {
    for (let j = 1; j <= target.length; j++) {
      const matches = source[i - 1] === target[j - 1]
      const candidates: EditCandidate[] = [
        { name: 'beszúrás', direction: 'balról', cell: [i, j - 1], cost: 1 },
        { name: 'törlés', direction: 'felülről', cell: [i - 1, j], cost: 1 },
        { name: matches ? 'megtartás' : 'csere', direction: 'bal felülről', cell: [i - 1, j - 1], cost: matches ? 0 : 1 },
      ]
      const options = candidates.map(candidate => {
        const [row, col] = candidate.cell
        const previous = table[row][col]!
        return { ...candidate, previous, total: previous + candidate.cost }
      })
      const best = Math.min(...options.map(option => option.total))
      table[i][j] = best
      const winners = options.filter(option => option.total === best).map(option => option.name).join(', ')
      const match = matches ? 'Az utolsó karakterek egyeznek, így a megtartás költsége 0.' : 'Az utolsó karakterek eltérnek, így az átlós lépés egy csere.'
      record(`${match} A minimum D[${i}, ${j}] = ${best} (${winners}).`, [i, j], options)
    }
  }
  return steps.concat(editBacktrack(table, source, target))
}

function editBacktrack(table: DpFrame['table'], source: readonly string[], target: readonly string[]): EditDistanceFrame[] {
  let i = source.length
  let j = target.length
  const distance = table[i][j]
  const steps: EditDistanceFrame[] = [{
    table, active: [i, j], sources: [], backtrackStart: true,
    message: `A szerkesztési távolság ${distance}. A jobb alsó cellától az üres előtagok felé haladva fejtjük vissza a műveleteket. Holtversenynél az átlós lépés, aztán a törlés, majd a beszúrás élvez elsőbbséget.`,
  }]
  const edits: EditOperation[] = []
  while (i > 0 || j > 0) {
    const active: DpCell = [i, j]
    const value = table[i][j]!
    const matches = i > 0 && j > 0 && source[i - 1] === target[j - 1]
    let removed: string | undefined
    let inserted: string | undefined
    if (i > 0 && j > 0 && table[i - 1][j - 1]! + (matches ? 0 : 1) === value) {
      i--
      j--
      if (!matches) {
        removed = source[i]
        inserted = target[j]
      }
    } else if (i > 0 && table[i - 1][j]! + 1 === value) {
      i--
      removed = source[i]
    } else {
      j--
      inserted = target[j]
    }

    const position = j + 1
    const description = describeEdit(position, removed, inserted)
    const move = `Visszafejtés. D[${active[0]}, ${active[1]}] → D[${i}, ${j}].`
    const edit = removed !== undefined || inserted !== undefined ? {
      position, removed, inserted, description,
      before: target.slice(0, j).concat(source.slice(i)).join(''),
      after: target.slice(0, active[1]).concat(source.slice(active[0])).join(''),
    } : undefined
    if (edit) edits.push(edit)
    steps.push({ table, active, sources: [[i, j]], edit, message: `${move} ${description}` })
  }

  steps.push({
    table, active: [0, 0], sources: [], edits: edits.reverse(),
    message: distance ? `A szerkesztési távolság ${distance}. A lista az egyik legrövidebb műveletsort mutatja végrehajtási sorrendben.`
      : 'A szerkesztési távolság 0. A két szöveg egyezik, így nincs szükség műveletre.',
  })
  return steps
}

function describeEdit(position: number, removed?: string, inserted?: string) {
  const quoted = (character: string) => character === ' ' ? '„␠” (szóköz)' : `„${character}”`
  if (removed !== undefined && inserted !== undefined) {
    return `Csere a szöveg ${position}. helyén. A régi karakter ${quoted(removed)}, az új ${quoted(inserted)}.`
  }
  if (removed !== undefined) return `Törlés a szöveg ${position}. helyéről. A törlendő karakter ${quoted(removed)}.`
  if (inserted !== undefined) return `Beszúrás a szöveg ${position}. helyére. A beszúrandó karakter ${quoted(inserted)}.`
  return 'Az egyező karaktert megtartjuk.'
}

export function lcsTrace(left: readonly string[], right: readonly string[]): (DpFrame & { subsequence: string })[] {
  const table = Array.from({ length: left.length + 1 }, (_, row) =>
    Array<number | null>(right.length + 1).fill(row === 0 ? 0 : null))
  for (const row of table) row[0] = 0
  const steps: (DpFrame & { subsequence: string })[] = []
  let subsequence = ''

  function record(message: string, active?: DpCell, sources: DpCell[] = []) {
    steps.push({ table: table.map(row => [...row]), message, active, sources, subsequence })
  }

  record('Üres előtaggal a közös részsorozat hossza 0, ezért az első sorban és oszlopban minden érték 0.')
  for (let i = 1; i <= left.length; i++) {
    for (let j = 1; j <= right.length; j++) {
      const current: DpCell = [i, j]
      if (left[i - 1] === right[j - 1]) {
        const diagonal = table[i - 1][j - 1]!
        table[i][j] = diagonal + 1
        record(`A két utolsó karakter egyezik („${left[i - 1]}”). A bal felső cella hosszához 1-et adunk, így ${diagonal} + 1 = ${table[i][j]}.`,
          current, [[i - 1, j - 1]])
      } else {
        const above = table[i - 1][j]!
        const before = table[i][j - 1]!
        table[i][j] = Math.max(above, before)
        record(`A két utolsó karakter eltér („${left[i - 1]}” és „${right[j - 1]}”). A felső és a bal oldali érték közül a nagyobbat vesszük: max(${above}, ${before}) = ${table[i][j]}.`,
          current, [[i - 1, j], [i, j - 1]])
      }
    }
  }

  let i = left.length
  let j = right.length
  while (i > 0 && j > 0 && table[i][j]! > 0) {
    const current: DpCell = [i, j]
    if (left[i - 1] === right[j - 1]) {
      const letter = left[i - 1]
      subsequence = letter + subsequence
      i--
      j--
      record(`Visszafejtés: „${letter}” bekerül a részsorozat elejére, azután átlósan lépünk vissza.`, current, [[i, j]])
    } else if (table[i - 1][j]! >= table[i][j - 1]!) {
      i--
      record('Visszafejtés: fölfelé lépünk, mert ezen az útvonalon megmarad a legjobb hossz. Holtversenynél is ezt az irányt választjuk.', current, [[i, j]])
    } else {
      j--
      record('Visszafejtés: balra lépünk, mert erre marad meg a legjobb hossz.', current, [[i, j]])
    }
  }
  const length = table[left.length][right.length]
  record(length ? `A leghosszabb közös részsorozat hossza ${length}. Egy megoldás „${subsequence}”.`
    : 'A leghosszabb közös részsorozat üres. A hossza 0.', [left.length, right.length])
  return steps
}
