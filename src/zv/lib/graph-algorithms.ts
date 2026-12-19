export const graphShapes = {
  bfs: { directed: false, weighted: false },
  dijkstra: { directed: true, weighted: true },
  'bellman-ford': { directed: true, weighted: true },
  'dag-shortest-path': { directed: true, weighted: true },
  kruskal: { directed: false, weighted: true },
  euler: { directed: false, weighted: false },
  dfs: { directed: true, weighted: false },
  'topological-dfs': { directed: true, weighted: false },
  topological: { directed: true, weighted: false },
  'max-flow': { directed: true, weighted: true },
  menger: { directed: false, weighted: false },
  connectivity: { directed: false, weighted: false },
} as const
export type Algorithm = keyof typeof graphShapes
export const maximumGraphEdges = 24
export const maximumGraphVertices = 10
export function minimumGraphVertices(algorithm: Algorithm) {
  return algorithm === 'max-flow' || algorithm === 'menger' ? 2 : 1
}
export type Graph = { vertices: string[]; edges: Edge[] }
type Edge = { from: string; to: string; weight: number }
type EdgeState = 'selected' | 'rejected' | 'walking'
type Row = { vertex: string; values: string[] }
type ResidualArc = { from: string; to: string; capacity: number; edge: number; reverse: boolean }

export type Step = {
  title: string
  explanation: string
  rows: Row[]
  summary: string
  edges: (EdgeState | undefined)[]
  edgeNotes?: (string | undefined)[]
  activeVertex?: string
  activeEdge?: number
  codeLine?: number
  unbounded?: string[]
  topologicalOrder?: string[]
  decomposition?: FlowDecomposition
  menger?: MengerCertificate
  connectivity?: Connectivity
  traversal?: {
    stack: string[]
    discovered: string[]
    finished: string[]
    order?: string[]
  }
  flow?: {
    value: number
    amounts: number[]
    residual: ResidualArc[]
    active?: ResidualArc
    path: ResidualArc[]
    augmented?: boolean
    queue: string[]
    cut?: { source: string[]; sink: string[]; edges: number[]; capacity: number }
  }
}

const label = /^[\p{L}\p{N}][\p{L}\p{N}_-]{0,7}$/u
const weightPattern = /^-?\d{1,6}(?:[.,]\d{1,3})?$/
const numberFormat = new Intl.NumberFormat('hu-HU', { maximumFractionDigits: 3, useGrouping: false })

export class GraphInputError extends Error {
  readonly field: 'vertices' | 'edges'

  constructor(field: GraphInputError['field'], message: string) {
    super(message)
    this.field = field
  }
}

export function formatWeight(weight: number) {
  if (weight === -Infinity) return '−∞'
  return Number.isFinite(weight) ? numberFormat.format(weight / 1000) : '∞'
}

export function parseGraph(algorithm: Algorithm, vertexInput: string, edgeInput: string): Graph {
  const { directed, weighted } = graphShapes[algorithm]
  const vertices = vertexInput.trim().split(/[\s,]+/).filter(Boolean)
  if (!vertices.length || vertices.length > maximumGraphVertices || vertices.some(vertex => !label.test(vertex))) {
    throw new GraphInputError('vertices', 'Adj meg 1–10 csúcsot. Egy név 1–8 betűből, számból, kötőjelből vagy aláhúzásból állhat, és betűvel vagy számmal kezdődjön.')
  }
  const known = new Set(vertices)
  if (known.size !== vertices.length) throw new GraphInputError('vertices', 'Minden csúcs neve legyen egyedi.')
  if (vertices.length < minimumGraphVertices(algorithm)) {
    throw new GraphInputError('vertices', 'Két különböző végponthoz legalább két csúcs szükséges.')
  }

  const lines = edgeInput.split(/\r?\n/)
  const edges: Edge[] = []
  const seen = new Set<string>()
  for (const [index, raw] of lines.entries()) {
    if (!raw.trim()) continue
    const [from, to, weightText, ...extra] = raw.trim().split(/\s+/)
    const line = `${index + 1}. sor`
    if (!known.has(from) || !known.has(to)) throw new GraphInputError('edges', `${line}: adj meg két létező csúcsot.`)
    if (from === to) throw new GraphInputError('edges', `${line}: a laborban egy él két különböző csúcsot köt össze.`)
    const key = directed ? `${from} ${to}` : [from, to].sort().join(' ')
    if (seen.has(key)) throw new GraphInputError('edges', `${line}: ez az él már szerepel.`)
    if (extra.length || (weighted ? !weightPattern.test(weightText ?? '') : weightText !== undefined)) {
      throw new GraphInputError('edges', `${line}: ${weighted ? 'két csúcsot és egy súlyt adj meg, legfeljebb hat egész és három tizedesjeggyel.' : 'pontosan két csúcsot adj meg.'}`)
    }
    // Thousandths keep comparisons and sums exact for decimal inputs.
    const weight = weighted ? Math.round(Number(weightText.replace(',', '.')) * 1000) : 0
    if (weight < 0 && (algorithm === 'dijkstra' || algorithm === 'max-flow')) {
      const quantity = algorithm === 'max-flow' ? 'kapacitása' : 'súlya'
      throw new GraphInputError('edges', `${line}: a(z) ${from} → ${to} él ${quantity} legyen nemnegatív.`)
    }
    seen.add(key)
    edges.push({ from, to, weight })
    if (edges.length > maximumGraphEdges) throw new GraphInputError('edges', `A laborban legfeljebb ${maximumGraphEdges} élt adhatsz meg.`)
  }
  return { vertices, edges }
}

export const breadthFirstCode = [
  'd[s] ← 0, tedd s-t az üres sorba',
  'amíg a sor nem üres: vedd ki az első csúcsot',
  '  minden még fel nem fedezett szomszédra:',
  '    d[v] ← d[u] + 1, előd[v] ← u, tedd v-t a sorba',
  'az el nem ért csúcsok távolsága ∞',
] as const

function breadthFirst(graph: Graph, start: string): Step[] {
  const adjacent = undirectedNeighbors(graph)
  const distances = new Map([[start, 0]])
  const parents = new Map<string, { vertex: string; edge: number }>()
  const queue = [start]
  const steps: Step[] = []
  function record(codeLine: number, title: string, explanation: string, activeVertex?: string, activeEdge?: number) {
    const tree = new Set([...parents.values()].map(({ edge }) => edge))
    steps.push({ codeLine, title, explanation, activeVertex, activeEdge,
      rows: graph.vertices.map(vertex => ({ vertex, values: [String(distances.get(vertex) ?? '∞'), parents.get(vertex)?.vertex ?? '—'] })),
      summary: `Sor (elejétől): ${queue.join(' → ') || 'üres'}.`,
      edges: graph.edges.map((_, index) => tree.has(index) ? 'selected' : undefined),
      edgeNotes: graph.edges.map((_, index) => tree.has(index) ? 'BFS-fa éle' : undefined),
    })
  }
  record(0, 'Kezdőállapot', `A sor kezdetben csak a(z) ${start} csúcsot tartalmazza.`, start)
  while (queue.length) {
    const vertex = queue.shift()!
    record(1, `${vertex} kikerül a sorból`, `A(z) ${vertex} csúcs szomszédait vizsgáljuk.`, vertex)
    for (const neighbor of adjacent.get(vertex)!) {
      if (distances.has(neighbor.vertex)) continue
      const distance = distances.get(vertex)! + 1
      distances.set(neighbor.vertex, distance)
      parents.set(neighbor.vertex, { vertex, edge: neighbor.edge })
      queue.push(neighbor.vertex)
      record(3, `${neighbor.vertex} sorba került`,
        `A(z) ${neighbor.vertex} csúcs elődje ${vertex}, éltávolsága ${distance}.`, neighbor.vertex, neighbor.edge)
    }
  }
  const unreachable = graph.vertices.filter(vertex => !distances.has(vertex))
  record(4, 'A bejárás véget ért', unreachable.length ? `Elérhetetlen csúcsok: ${unreachable.join(', ')}.` : 'Minden csúcsot elértünk.')
  return steps
}

function dijkstra(graph: Graph, start: string, target: string): Step[] {
  const { vertices, edges } = graph
  const outgoing = outgoingEdges(graph)
  const distances = new Map(vertices.map(vertex => [vertex, vertex === start ? 0 : Infinity]))
  const parents = new Map<string, number>()
  const settled = new Set<string>()
  const steps: Step[] = []
  function record(codeLine: number, title: string, explanation: string, activeVertex?: string, activeEdge?: number, path?: number[]) {
    const selected = new Set(path ?? parents.values())
    steps.push({ codeLine, title, explanation, activeVertex, activeEdge,
      rows: vertices.map(vertex => {
        const parent = parents.get(vertex)
        const distance = distances.get(vertex)!
        return { vertex, values: [formatWeight(distance), parent === undefined ? '—' : edges[parent].from,
          settled.has(vertex) ? 'Végleges' : path ? 'Elérhetetlen' : Number.isFinite(distance) ? 'Becsült' : 'Még nincs elérve'] }
      }),
      summary: `Véglegesített csúcsok: ${Array.from(settled).join(', ') || '—'}.`,
      edges: edges.map((_, index) => selected.has(index) ? 'selected' : undefined),
    })
  }
  record(0, 'Kezdőállapot', `${start} távolsága 0. A többi csúcshoz még nem ismerünk utat, ezért a távolságuk ∞.`, start)
  while (true) {
    let active: string | undefined
    let smallest = Infinity
    for (const vertex of vertices) {
      const distance = distances.get(vertex)!
      if (!settled.has(vertex) && distance < smallest) {
        active = vertex
        smallest = distance
      }
    }
    if (active === undefined) break
    settled.add(active)
    record(1, `${active} véglegesítve`, `${formatWeight(smallest)} a legkisebb még nem véglegesített véges távolság. A nemnegatív élek miatt egy másik úton már nem kaphatunk kisebb értéket.`, active)
    for (const index of outgoing.get(active)!) {
      const edge = edges[index]
      const name = `${edge.from} → ${edge.to}`
      if (settled.has(edge.to)) {
        record(2, `${name} kihagyva`, `${edge.to} távolsága már végleges.`, active, index)
        continue
      }
      const candidate = smallest + edge.weight
      const previous = distances.get(edge.to)!
      const calculation = `${formatWeight(smallest)} + (${formatWeight(edge.weight)}) = ${formatWeight(candidate)}`
      if (candidate < previous) {
        distances.set(edge.to, candidate)
        parents.set(edge.to, index)
        record(4, `${name} javítja a távolságot`, `${calculation}, ami kisebb mint ${formatWeight(previous)}. ${edge.to} új elődje ${active}.`, active, index)
      } else {
        record(3, `${name} nem javít`, `${calculation}, ami legalább akkora, mint ${formatWeight(previous)}. A távolság és az előd változatlan.`, active, index)
      }
    }
  }
  const path: number[] = []
  let end = target
  while (parents.has(end)) {
    const index = parents.get(end)!
    path.unshift(index)
    end = edges[index].from
  }
  const distance = distances.get(target)!
  record(5, 'A futás véget ért', Number.isFinite(distance)
    ? `Legrövidebb út: ${[start, ...path.map(index => edges[index].to)].join(' → ')}. Összsúly: ${formatWeight(distance)}.`
    : `${target} elérhetetlen ${start} csúcsból. Nem maradt véges távolságú feldolgozatlan csúcs.`, target, undefined, path)
  return steps
}

export const bellmanFordCode = [
  'd[s] ← 0, minden más d[v] ← ∞',
  'ismételd legfeljebb |V| − 1 menetben:',
  '  előző ← d másolata',
  '  minden u → v élre:',
  '    ha előző[u] + w(u, v) < d[v]: frissítsd d[v]-t',
  '  ha semmi sem változott: állj meg',
  'jelöld a még javítható élek célcsúcsait',
  'terjeszd a jelölést a kimenő éleken',
  'a megjelölt csúcsok távolsága −∞',
] as const

export const dagShortestPathCode = [
  'keress topologikus sorrendet',
  'ha irányított kör van: állj meg',
  'd[s] ← 0, minden más d[v] ← ∞',
  'járd be a csúcsokat topologikus sorrendben',
  '  minden u → v élre: jelölt ← d[u] + w(u, v)',
  '  ha jelölt < d[v]: frissítsd a címkét és az elődöt',
  'olvasd ki az utat a cél elődeiből',
] as const

function dagShortestPath(graph: Graph, start: string, target: string): Step[] {
  const { vertices, edges } = graph
  const { topologicalOrder, explanation, edges: cycleEdges, edgeNotes } = topological(graph).at(-1)!
  const first: Step = { title: 'Topologikus rendezés', explanation: 'A súlyokat egyelőre figyelmen kívül hagyjuk.',
    rows: [], summary: '', edges: [], codeLine: 0 }
  if (!topologicalOrder) return [first, { title: 'Kör miatt megállt a futás', explanation,
    rows: [], summary: '', edges: cycleEdges.map(state => state === 'rejected' ? 'walking' : undefined), edgeNotes, codeLine: 1 }]

  const order = topologicalOrder
  const distances = new Map(vertices.map(vertex => [vertex, vertex === start ? 0 : Infinity]))
  const parents = new Map<string, number>()
  const processed = new Set<string>()
  const outgoing = outgoingEdges(graph)
  const steps = [first]
  function record(codeLine: number, title: string, explanation: string, activeVertex?: string, activeEdge?: number, path?: number[]) {
    const selected = new Set(path ?? parents.values())
    steps.push({ codeLine, title, explanation, activeVertex, activeEdge, topologicalOrder: order,
      rows: vertices.map(vertex => {
        const distance = distances.get(vertex)!
        const parent = parents.get(vertex)
        const state = Number.isFinite(distance) ? (processed.has(vertex) ? 'Végleges' : 'Becsült')
          : processed.has(vertex) ? 'Elérhetetlen' : 'Még nincs elérve'
        return { vertex, values: [formatWeight(distance), parent === undefined ? '—' : edges[parent].from, state] }
      }),
      summary: `Topologikus sorrend: ${order.join(' → ')}.`,
      edges: edges.map((_, index) => selected.has(index) ? 'selected' : undefined),
    })
  }
  record(2, 'Kezdőcímkék', `${start} távolsága 0. A többi csúcs címkéje ∞.`)
  for (const vertex of order) {
    processed.add(vertex)
    const distance = distances.get(vertex)!
    record(3, `${vertex} sorra kerül`, Number.isFinite(distance)
      ? 'Minden bejövő él korábbi csúcsból indul, ezért a címke már végleges.'
      : 'A csúcs elérhetetlen, így innen nem javíthatunk más címkéket.', vertex)
    if (!Number.isFinite(distance)) continue
    for (const index of outgoing.get(vertex)!) {
      const { to, weight } = edges[index]
      const candidate = distance + weight
      const current = distances.get(to)!
      const calculation = `${formatWeight(distance)} + (${formatWeight(weight)}) = ${formatWeight(candidate)}`
      if (candidate < current) {
        distances.set(to, candidate)
        parents.set(to, index)
        record(5, `${vertex} → ${to} javít`, `${calculation} < ${formatWeight(current)}.`, vertex, index)
      } else {
        record(4, `${vertex} → ${to} változatlan`, `${calculation}. A jelenlegi címke ${formatWeight(current)}.`, vertex, index)
      }
    }
  }
  const path: number[] = []
  for (let vertex = target; parents.has(vertex);) {
    const index = parents.get(vertex)!
    path.unshift(index)
    vertex = edges[index].from
  }
  const distance = distances.get(target)!
  record(6, 'A futás véget ért', Number.isFinite(distance)
    ? `Legrövidebb út: ${[start, ...path.map(index => edges[index].to)].join(' → ')}. Összsúly: ${formatWeight(distance)}.`
    : `${target} elérhetetlen ${start} csúcsból.`, target, undefined, path)
  return steps
}

function bellmanFord({ vertices, edges }: Graph, start: string, target: string): Step[] {
  const distances = new Map(vertices.map(vertex => [vertex, vertex === start ? 0 : Infinity]))
  const parents = new Map<string, number>()
  const unbounded = new Set<string>()
  const steps: Step[] = []
  let round = 0
  function record(codeLine: number, title: string, explanation: string, activeEdge?: number, path?: number[]) {
    const selected = new Set(path ?? parents.values())
    steps.push({ codeLine, title, explanation, activeEdge, activeVertex: activeEdge === undefined ? undefined : edges[activeEdge].to,
      unbounded: [...unbounded],
      rows: vertices.map(vertex => {
        const parent = parents.get(vertex)
        const distance = distances.get(vertex)!
        const affected = unbounded.has(vertex)
        return { vertex, values: [formatWeight(affected && codeLine === 8 ? -Infinity : distance),
          affected || parent === undefined ? '—' : edges[parent].from,
          affected ? 'Negatív kör érinti' : Number.isFinite(distance) ? 'Elérhető' : codeLine === 8 ? 'Elérhetetlen' : 'Még nincs elérve'] }
      }),
      summary: round ? `${round}. menet` : 'Előkészítés',
      edges: edges.map((_, index) => selected.has(index) ? 'selected' : undefined),
    })
  }
  record(0, 'Kezdőállapot', `${start} távolsága 0. A többi csúcs címkéje ∞.`)
  for (round = 1; round < vertices.length; round++) {
    const previous = new Map(distances)
    let changed = false
    record(2, `${round}. menet indul`, 'Az élek kezdőpontjainál csak az előző menet végén kapott értékeket használjuk.')
    for (const [index, { from, to, weight }] of edges.entries()) {
      const base = previous.get(from)!
      const candidate = base + weight
      const current = distances.get(to)!
      if (candidate < current) {
        distances.set(to, candidate)
        parents.set(to, index)
        changed = true
        record(4, `${from} → ${to} javít`, `${formatWeight(base)} + (${formatWeight(weight)}) = ${formatWeight(candidate)} < ${formatWeight(current)}.`, index)
      } else {
        record(3, `${from} → ${to} változatlan`, Number.isFinite(base)
          ? `Az új jelölt ${formatWeight(candidate)}, a jelenlegi címke ${formatWeight(current)}.`
          : `${from} csúcshoz az előző menet végén még nem ismertünk utat.`, index)
      }
    }
    if (!changed) {
      record(5, 'Megállás', 'A teljes menet alatt egyetlen címke sem csökkent.')
      break
    }
  }
  round = Math.min(round, vertices.length - 1)
  record(6, 'Negatív kör ellenőrzése', 'Egy külön ellenőrzésben a címkéket rögzítjük, és megkeressük a még javítható éleket.')
  for (const [index, { from, to, weight }] of edges.entries()) {
    if (distances.get(from)! + weight >= distances.get(to)!) continue
    unbounded.add(to)
    record(6, `${to} megjelölve`, `A(z) ${from} → ${to} él még javítana a címkén. A forrásból elérhető negatív kör hatása eljut ide.`, index)
  }
  // Set iteration visits new entries once, in insertion order.
  for (const vertex of unbounded) {
    for (const [index, { from, to }] of edges.entries()) {
      if (vertex !== from || unbounded.has(to)) continue
      unbounded.add(to)
      record(7, `A jelölés eléri ${to} csúcsot`, `A körön tetszőlegesen sokszor áthaladhatunk, majd a(z) ${from} → ${to} él mentén továbbléphetünk.`, index)
    }
  }

  const path: number[] = []
  const distance = distances.get(target)!
  if (!unbounded.has(target) && Number.isFinite(distance)) {
    for (let vertex = target; vertex !== start;) {
      const index = parents.get(vertex)!
      path.unshift(index)
      vertex = edges[index].from
    }
  }
  record(8, 'A futás véget ért', unbounded.has(target)
    ? `${target} távolsága −∞. A negatív kör egyre kisebb összsúlyú sétákat ad, így nincs legrövidebb út.`
    : Number.isFinite(distance)
      ? `Legrövidebb út: ${[start, ...path.map(index => edges[index].to)].join(' → ')}. Összsúly: ${formatWeight(distance)}.`
      : `${target} elérhetetlen ${start} csúcsból.`, undefined, path)
  return steps
}

function kruskal({ vertices, edges }: Graph): Step[] {
  const components = new Map(vertices.map(vertex => [vertex, vertex]))
  const order = edges.map((_, index) => index).sort((a, b) => edges[a].weight - edges[b].weight || a - b)
  const states: Step['edges'] = edges.map(() => undefined)
  let total = 0
  let count = 0
  const steps: Step[] = []
  function record(title: string, explanation: string, activeEdge?: number) {
    steps.push({ title, explanation, activeEdge, edges: [...states],
      rows: vertices.map(vertex => ({ vertex, values: [components.get(vertex)!] })),
      summary: `Összsúly: ${formatWeight(total)}. Kiválasztott élek: ${count}. Komponensek: ${vertices.length - count}.`,
    })
  }
  const sortedNames = order.map(index => {
    const { from, to, weight } = edges[index]
    return `${from}–${to} (${formatWeight(weight)})`
  })
  record('Élsorrend', sortedNames.length
    ? `Növekvő súly szerint vizsgálunk: ${sortedNames.join(', ')}. Azonos súlynál a bemeneti sorrend dönt.`
    : 'A gráfnak nincs éle, ezért minden csúcs önálló komponens marad.')
  for (const index of order) {
    if (count === vertices.length - 1) break
    const edge = edges[index]
    const from = components.get(edge.from)!
    const to = components.get(edge.to)!
    const name = `${edge.from}–${edge.to}`
    if (from === to) {
      states[index] = 'rejected'
      record(`${name} elutasítva`, 'A két végpont már egy komponensben van. Az új él kört zárna be.', index)
    } else {
      states[index] = 'selected'
      count++
      total += edge.weight
      for (const vertex of vertices) if (components.get(vertex) === to) components.set(vertex, from)
      record(`${name} elfogadva`, 'Ez a soron következő legkisebb súlyú él. Két külön komponenst köt össze, ezért felvesszük és egyesítjük őket.', index)
    }
  }
  record('A futás véget ért', count === vertices.length - 1
    ? `Elkészült a minimális feszítőfa. Összsúly: ${formatWeight(total)}.`
    : `A gráf nem összefüggő. Minimális feszítőerdő készült ${vertices.length - count} komponenssel.`)
  return steps
}

function euler({ vertices, edges }: Graph): Step[] {
  const adjacent = new Map(vertices.map(vertex => [vertex, [] as number[]]))
  edges.forEach(({ from, to }, index) => {
    adjacent.get(from)!.push(index)
    adjacent.get(to)!.push(index)
  })
  const other = (index: number, vertex: string) => edges[index].from === vertex ? edges[index].to : edges[index].from
  const start = vertices.find(vertex => adjacent.get(vertex)!.length > 0) ?? vertices[0]
  const reachable = new Set([start])
  for (const vertex of reachable) {
    for (const index of adjacent.get(vertex)!) reachable.add(other(index, vertex))
  }
  const odd = vertices.filter(vertex => adjacent.get(vertex)!.length % 2 !== 0)
  const disconnected = vertices.filter(vertex => adjacent.get(vertex)!.length > 0 && !reachable.has(vertex))
  const unused = new Set(edges.keys())
  const states: Step['edges'] = edges.map(() => undefined)
  let circuit = [start]
  let walk: string[] = []
  const steps: Step[] = []
  function record(title: string, explanation: string, activeVertex?: string, activeEdge?: number) {
    steps.push({ title, explanation, activeVertex, activeEdge, edges: [...states],
      rows: vertices.map(vertex => {
        const degree = adjacent.get(vertex)!
        return { vertex, values: [`${degree.length}${degree.length % 2 ? ' (páratlan)' : ''}`, String(degree.filter(index => unused.has(index)).length)] }
      }),
      summary: `Összefűzött séta: ${circuit.join(' → ')}.${walk.length ? ` Aktuális részkör: ${walk.join(' → ')}.` : ''} Felhasznált élek: ${edges.length - unused.size}/${edges.length}.`,
    })
  }
  const failures = [
    odd.length ? `Páratlan fokú csúcsok: ${odd.join(', ')}.` : '',
    disconnected.length ? `Az éleket tartalmazó rész nem összefüggő. ${start} csúcsból nem elérhető: ${disconnected.join(', ')}.` : '',
  ].filter(Boolean)
  if (failures.length) {
    record('Nincs Euler-kör', failures.join(' '))
    return steps
  }
  record('Kezdőállapot', 'Minden fokszám páros, és minden élt tartalmazó csúcs egy komponensben van. Az izolált csúcsok nem befolyásolják a körsétát.', start)
  while (unused.size) {
    const at = circuit.findIndex(vertex => adjacent.get(vertex)!.some(index => unused.has(index)))
    const pivot = circuit[at]
    walk = [pivot]
    const walked: number[] = []
    let vertex = pivot
    do {
      const index = adjacent.get(vertex)!.find(index => unused.has(index))!
      unused.delete(index)
      walked.push(index)
      states[index] = 'walking'
      const next = other(index, vertex)
      walk.push(next)
      record(`${vertex} → ${next}`, next === pivot
        ? `Még fel nem használt élen visszaértünk a(z) ${pivot} csúcsba, így a részkör bezárult.`
        : 'A bemeneti sorrend szerinti első még fel nem használt élen haladunk tovább.', next, index)
      vertex = next
    } while (vertex !== pivot)
    circuit = [...circuit.slice(0, at), ...walk, ...circuit.slice(at + 1)]
    walk = []
    for (const index of walked) states[index] = 'selected'
    record('Részkör beszúrva', `Az új kör a(z) ${pivot} csúcsban kapcsolódik az eddigi sétához. Az összefűzés után is zárt sétát kapunk, és egyik élt sem ismételjük meg.`, pivot)
  }
  record('A futás véget ért', edges.length
    ? 'Elkészült az Euler-kör: minden él pontosan egyszer szerepel, és a séta a kezdőcsúcsban végződik.'
    : `Nincs bejárandó él. A(z) ${start} csúcs egymagában nulla élű zárt séta.`, start)
  return steps
}

function outgoingEdges({ vertices, edges }: Graph) {
  const outgoing = new Map(vertices.map(vertex => [vertex, [] as number[]]))
  edges.forEach(({ from }, index) => outgoing.get(from)!.push(index))
  return outgoing
}

function dfs(graph: Graph, start: string, topological = false): Step[] {
  const { vertices, edges } = graph
  const outgoing = outgoingEdges(graph)
  const discovered = new Map<string, number>()
  const finished = new Map<string, number>()
  const parents = new Map<string, string>()
  const stack: string[] = []
  const roots: string[] = []
  const states: Step['edges'] = edges.map(() => undefined)
  const notes: NonNullable<Step['edgeNotes']> = edges.map(() => undefined)
  const steps: Step[] = []
  let time = 0

  function record(codeLine: number, title: string, explanation: string, activeVertex?: string, activeEdge?: number, cycle = false) {
    const exited = Array.from(finished.keys())
    steps.push({ codeLine, title, explanation, activeVertex, activeEdge, edges: [...states], edgeNotes: [...notes],
      summary: `Verem (aljától a tetejéig): ${stack.join(' → ') || 'üres'}. Gyökerek: ${roots.join(', ') || '—'}.`,
      traversal: {
        stack: [...stack], discovered: Array.from(discovered.keys()), finished: exited,
        order: topological && !cycle ? exited.toReversed() : undefined,
      },
      rows: vertices.map(vertex => {
        const state = finished.has(vertex) ? 'Befejezett (fekete)' : discovered.has(vertex) ? 'Aktív (szürke)' : 'Fel nem fedezett (fehér)'
        return { vertex, values: [String(discovered.get(vertex) ?? '—'), String(finished.get(vertex) ?? '—'), parents.get(vertex) ?? '—', state] }
      }),
    })
  }

  function visit(vertex: string, via?: number): boolean {
    discovered.set(vertex, ++time)
    stack.push(vertex)
    record(1, `${vertex} felfedezve`, via === undefined
      ? 'A következő még fel nem fedezett csúcsból új DFS-fa indul.'
      : `${edges[via].from} → ${vertex} faél. A cél még fehér, ezért belépünk, és a verem tetejére kerül.`, vertex, via)
    for (const index of outgoing.get(vertex)!) {
      const { to } = edges[index]
      const name = `${vertex} → ${to}`
      if (!discovered.has(to)) {
        states[index] = 'selected'
        notes[index] = 'Faél'
        parents.set(to, vertex)
        if (!visit(to, index)) return false
      } else if (!finished.has(to)) {
        states[index] = 'rejected'
        notes[index] = 'Visszaél'
        if (topological) {
          const cycle = [...stack.slice(stack.indexOf(to)), to]
          record(2, 'Nincs topologikus sorrend', `A visszaél irányított kört zár: ${cycle.join(' → ')}.`, vertex, index, true)
          return false
        }
        record(2, `${name} visszaél`, `${to} még a veremben van, ezért ez az él az aktuális ág egyik őséhez vezet és irányított kört zár.`, vertex, index)
      } else {
        const forward = discovered.get(vertex)! < discovered.get(to)!
        notes[index] = forward ? 'Előreél' : 'Keresztél'
        record(3, `${name} ${forward ? 'előreél' : 'keresztél'}`, forward
          ? `${to} egy már befejezett leszármazott. Ezen az élen nem fedezünk fel új csúcsot.`
          : `${to} korábban befejeződött, és nem az aktuális csúcs leszármazottja.`, vertex, index)
      }
    }
    stack.pop()
    finished.set(vertex, ++time)
    record(4, `${vertex} befejezve`, 'Minden kimenő élét megvizsgáltuk. A csúcs kikerül a veremből, és befejezési időbélyeget kap.'
      + (topological ? ' A készülő sorrend elejére kerül.' : ''), vertex)
    return true
  }

  record(0, 'Kezdőállapot', 'Minden csúcs fehér, a verem üres. A be- és kilépéskor ugyanazt az órát növeljük.')
  for (const vertex of [start, ...vertices]) {
    if (discovered.has(vertex)) continue
    roots.push(vertex)
    if (!visit(vertex)) return steps
  }
  record(5, 'A futás véget ért', topological
    ? `Topologikus sorrend: ${Array.from(finished.keys()).reverse().join(' → ')}. Minden él előrefelé mutat ebben a sorrendben.`
    : `Minden csúcs befejeződött. Felfedezési sorrend: ${Array.from(discovered.keys()).join(' → ')}.`)
  return steps
}

function topological(graph: Graph): Step[] {
  const { vertices, edges } = graph
  const outgoing = outgoingEdges(graph)
  const incoming = new Map(vertices.map(vertex => [vertex, 0]))
  for (const { to } of edges) incoming.set(to, incoming.get(to)! + 1)
  const queue = vertices.filter(vertex => incoming.get(vertex) === 0)
  const position = new Map<string, number>()
  const states: Step['edges'] = edges.map(() => undefined)
  const notes: NonNullable<Step['edgeNotes']> = edges.map(() => undefined)
  const steps: Step[] = []

  function record(title: string, explanation: string, activeVertex?: string, activeEdge?: number) {
    steps.push({ title, explanation, activeVertex, activeEdge, edges: [...states], edgeNotes: [...notes],
      summary: `Sor (elejétől): ${queue.join(' → ') || 'üres'}. Eddigi sorrend: ${Array.from(position.keys()).join(' → ') || '—'}.`,
      rows: vertices.map(vertex => ({ vertex, values: [String(incoming.get(vertex)), String(position.get(vertex) ?? '—')] })),
    })
  }

  record('Kezdőállapot', 'Kiszámoljuk a befokokat. A nulla befokú csúcsok a megadási sorrendben kerülnek a sorba.')
  while (queue.length) {
    const vertex = queue.shift()!
    position.set(vertex, position.size + 1)
    record(`${vertex} a sorrendbe került`, 'A sor elején állt, és már nincs olyan bejövő éle, amely még ki nem írt csúcsból indulna.', vertex)
    for (const index of outgoing.get(vertex)!) {
      const { to } = edges[index]
      const before = incoming.get(to)!
      const after = before - 1
      incoming.set(to, after)
      states[index] = 'selected'
      notes[index] = 'Feldolgozott él'
      if (after === 0) queue.push(to)
      record(`${vertex} → ${to} feldolgozva`, `${to} befoka ${before}-ról ${after}-ra csökkent.${after === 0 ? ' A csúcs bekerül a sor végére.' : ''}`, vertex, index)
    }
  }
  if (position.size === vertices.length) {
    record('A futás véget ért', `Topologikus sorrend: ${Array.from(position.keys()).join(' → ')}. Minden él a sorrendben előre mutat.`)
    steps.at(-1)!.topologicalOrder = [...position.keys()]
  } else {
    // Every remaining vertex has an incoming edge from another remaining vertex.
    // Following these edges backwards eventually repeats a vertex and identifies a cycle.
    const remaining = vertices.filter(vertex => !position.has(vertex))
    const chain = new Map<string, number>()
    const backwards: number[] = []
    let vertex = remaining[0]
    while (!chain.has(vertex)) {
      chain.set(vertex, backwards.length)
      const index = edges.findIndex(edge => edge.to === vertex && !position.has(edge.from))
      backwards.push(index)
      vertex = edges[index].from
    }
    const cycle = backwards.slice(chain.get(vertex)).reverse()
    for (const index of cycle) {
      states[index] = 'rejected'
      notes[index] = 'A kör éle'
    }
    const cyclePath = [vertex, ...cycle.map(index => edges[index].to)]
    record('Nincs topologikus sorrend', `A sor kiürült, de maradtak csúcsok: ${remaining.join(', ')}. A gráfban irányított kör van: ${cyclePath.join(' → ')}.`)
  }
  return steps
}

function maxFlow({ vertices, edges }: Graph, source: string, sink: string): Step[] {
  const amounts = edges.map(() => 0)
  let value = 0
  const steps: Step[] = []
  function residualGraph() {
    return edges.flatMap(({ from, to, weight }, edge): ResidualArc[] => [
      { from, to, capacity: weight - amounts[edge], edge, reverse: false },
      { from: to, to: from, capacity: amounts[edge], edge, reverse: true },
    ]).filter(arc => arc.capacity > 0)
  }
  function record(title: string, explanation: string, {
    active, path = [], queue = [], cut, augmented,
  }: { active?: ResidualArc; path?: ResidualArc[]; queue?: string[]; cut?: NonNullable<Step['flow']>['cut']; augmented?: boolean } = {}) {
    const marked = new Set(cut?.edges ?? path.map(arc => arc.edge))
    steps.push({ title, explanation, rows: [], summary: '', activeEdge: active?.edge,
      edges: edges.map((_, edge) => marked.has(edge) ? 'selected' : undefined),
      flow: { value, amounts: [...amounts], residual: residualGraph(), active, path, queue: [...queue], cut, augmented },
    })
  }
  if (source === sink || !vertices.includes(source) || !vertices.includes(sink)) {
    record('Válassz külön forrást és nyelőt', 'A folyam két különböző csúcs között halad.')
    return steps
  }

  record('Kezdőállapot', 'Minden élen nulla a folyam. A maradékgráf mutatja, merre küldhető még folyam.')
  for (;;) {
    const residual = residualGraph()
    const outgoing = new Map(vertices.map(vertex => [vertex, [] as ResidualArc[]]))
    for (const arc of residual) outgoing.get(arc.from)!.push(arc)
    const parent = new Map<string, ResidualArc | null>([[source, null]])
    const queue = [source]
    record('Javítóút keresése', `Szélességi keresés indul a(z) ${source} forrásból a maradékgráfban.`, { queue })
    while (queue.length && !parent.has(sink)) {
      const from = queue.shift()!
      for (const arc of outgoing.get(from)!) {
        if (parent.has(arc.to)) continue
        parent.set(arc.to, arc)
        queue.push(arc.to)
        record(`${from} → ${arc.to} felfedezve`, arc.reverse
          ? `Ezen a visszaélen legfeljebb ${formatWeight(arc.capacity)} egységnyi korábbi folyam vonható vissza.`
          : `Ezen az élen még ${formatWeight(arc.capacity)} egységnyi folyam küldhető.`, { active: arc, queue })
        if (arc.to === sink) break
      }
    }
    if (!parent.has(sink)) {
      const sourceSide = vertices.filter(vertex => parent.has(vertex))
      const sinkSide = vertices.filter(vertex => !parent.has(vertex))
      const crossing = edges.flatMap(({ from, to }, edge) => parent.has(from) && !parent.has(to) ? [edge] : [])
      const capacity = crossing.reduce((sum, edge) => sum + edges[edge].weight, 0)
      record('Minimális vágás', `Nincs több javítóút. A maradékgráfban a forrásból még elérhető csúcsok adják a vágás forrásoldalát. Maximális folyam: ${formatWeight(value)}. A vágás kapacitása: ${formatWeight(capacity)}.`,
        { cut: { source: sourceSide, sink: sinkSide, edges: crossing, capacity } })
      return steps
    }

    const path: ResidualArc[] = []
    for (let arc = parent.get(sink); arc; arc = parent.get(arc.from)) path.unshift(arc)
    const delta = Math.min(...path.map(arc => arc.capacity))
    record('Javítóút megtalálva', `${[source, ...path.map(arc => arc.to)].join(' → ')}. Az út legkisebb maradékkapacitása: ${formatWeight(delta)}.`, { path })
    for (const arc of path) amounts[arc.edge] += arc.reverse ? -delta : delta
    value += delta
    record('Folyam növelve', `${formatWeight(delta)} egységgel nőtt a folyam. Az új értéke ${formatWeight(value)}.`, { path, augmented: true })
  }
}

export function graphTrace(algorithm: Algorithm, graph: Graph, start: string, target: string, mengerMode: MengerMode = 'edge'): Step[] {
  if (algorithm === 'bfs') return breadthFirst(graph, start)
  if (algorithm === 'dijkstra') return dijkstra(graph, start, target)
  if (algorithm === 'bellman-ford') return bellmanFord(graph, start, target)
  if (algorithm === 'dag-shortest-path') return dagShortestPath(graph, start, target)
  if (algorithm === 'kruskal') return kruskal(graph)
  if (algorithm === 'dfs') return dfs(graph, start)
  if (algorithm === 'topological-dfs') return dfs(graph, start, true)
  if (algorithm === 'topological') return topological(graph)
  if (algorithm === 'max-flow') return maxFlow(graph, start, target)
  if (algorithm === 'connectivity') {
    const connectivity = analyzeConnectivity(graph)
    return [{
      title: 'Az eredeti gráf',
      explanation: `Komponensek: ${connectivity.components.length}. Hidak: ${connectivity.bridges.length}. Elvágó csúcsok: ${connectivity.articulations.length}.`,
      rows: [], summary: '', edges: [], connectivity,
    }]
  }
  if (algorithm === 'menger') {
    const certificate = mengerCertificate(graph, start, target, mengerMode)
    return [{
      title: 'Az utak és az elválasztó halmaz',
      explanation: certificate.separator
        ? `${certificate.paths.length} független út és ${certificate.separator.length} elemű minimális elválasztó halmaz.`
        : `${certificate.paths.length} belső csúcsfüggetlen út. A közvetlen él miatt a két végpontot más csúcsok törlésével nem lehet elválasztani.`,
      rows: [], summary: '', edges: [], menger: certificate,
    }]
  }
  return euler(graph)
}

export type ConnectivityRemoval = { kind: 'edge'; index: number } | { kind: 'vertex'; name: string }
type Connectivity = { components: string[][]; bridges: number[]; articulations: string[] }

function undirectedNeighbors(graph: Graph, removal?: ConnectivityRemoval) {
  const adjacent = new Map(graph.vertices.filter(vertex => removal?.kind !== 'vertex' || vertex !== removal.name)
    .map(vertex => [vertex, [] as { vertex: string; edge: number }[]]))
  graph.edges.forEach(({ from, to }, edge) => {
    if (removal?.kind === 'edge' && removal.index === edge) return
    const left = adjacent.get(from)
    const right = adjacent.get(to)
    if (!left || !right) return
    left.push({ vertex: to, edge })
    right.push({ vertex: from, edge })
  })
  return adjacent
}

export function componentsAfterRemoval(graph: Graph, removal: ConnectivityRemoval) {
  const adjacent = undirectedNeighbors(graph, removal)
  const assigned = new Set<string>()
  const components: string[][] = []
  for (const root of adjacent.keys()) {
    if (assigned.has(root)) continue
    const component = [root]
    assigned.add(root)
    for (const vertex of component) {
      for (const neighbor of adjacent.get(vertex)!) {
        if (assigned.has(neighbor.vertex)) continue
        assigned.add(neighbor.vertex)
        component.push(neighbor.vertex)
      }
    }
    components.push(component)
  }
  return components
}

export function analyzeConnectivity(graph: Graph): Connectivity {
  const adjacent = undirectedNeighbors(graph)
  const seen = new Map<string, number>()
  const bridges = new Set<number>()
  const articulations = new Set<string>()
  const components: string[][] = []

  function visit(vertex: string, parent: number | undefined, component: string[]) {
    const entered = seen.size
    seen.set(vertex, entered)
    component.push(vertex)
    let low = entered
    let children = 0
    for (const neighbor of adjacent.get(vertex)!) {
      if (neighbor.edge === parent) continue
      const discovery = seen.get(neighbor.vertex)
      if (discovery !== undefined) {
        low = Math.min(low, discovery)
        continue
      }
      children += 1
      const childLow = visit(neighbor.vertex, neighbor.edge, component)
      low = Math.min(low, childLow)
      if (childLow > entered) bridges.add(neighbor.edge)
      if (parent !== undefined && childLow >= entered) articulations.add(vertex)
    }
    if (parent === undefined && children > 1) articulations.add(vertex)
    return low
  }

  for (const vertex of graph.vertices) {
    if (seen.has(vertex)) continue
    const component: string[] = []
    visit(vertex, undefined, component)
    components.push(component)
  }
  return {
    components,
    bridges: graph.edges.flatMap((_, index) => bridges.has(index) ? [index] : []),
    articulations: graph.vertices.filter(vertex => articulations.has(vertex)),
  }
}

type MengerMode = 'edge' | 'vertex'
export type MengerCertificate = {
  paths: { vertices: string[]; edges: number[] }[]
} & ({ mode: 'edge'; separator: number[] } | { mode: 'vertex'; separator: string[] | null })

export function mengerCertificate(graph: Graph, source: string, sink: string, mode: MengerMode): MengerCertificate {
  const { vertices, edges } = graph
  const edgeIndexes = new Map(edges.map(({ from, to }, index) => [[from, to].sort().join(' '), index]))
  const direct = edgeIndexes.get([source, sink].sort().join(' '))
  const split = mode === 'vertex'
  const unit = 1000
  const capacity = split ? (vertices.length + 1) * unit : unit
  const vertexIndexes = new Map(vertices.map((name, index) => [name, index]))
  const totalCapacity = { vertices: [] as string[], edges: [] as Graph['edges'] }
  const connections = new Map<number, number>()

  function endpoint(name: string, side: 'in' | 'out') {
    const index = vertexIndexes.get(name)!
    return split && name !== source && name !== sink ? `${index}-${side}` : `${index}`
  }
  function addConnection(from: string, to: string, originalEdge: number) {
    connections.set(totalCapacity.edges.length, originalEdge)
    totalCapacity.edges.push({ from: endpoint(from, 'out'), to: endpoint(to, 'in'), weight: capacity })
  }
  const vertexArcs = new Map<number, string>()
  for (const vertex of vertices) {
    const entry = endpoint(vertex, 'in')
    const exit = endpoint(vertex, 'out')
    totalCapacity.vertices.push(entry)
    if (entry !== exit) {
      totalCapacity.vertices.push(exit)
      vertexArcs.set(totalCapacity.edges.length, vertex)
      totalCapacity.edges.push({ from: entry, to: exit, weight: unit })
    }
  }
  edges.forEach(({ from, to }, index) => {
    if (split && index === direct) return
    addConnection(from, to, index)
    addConnection(to, from, index)
  })

  const start = endpoint(source, 'out')
  const target = endpoint(sink, 'in')
  const flow = maxFlow(totalCapacity, start, target).at(-1)!.flow!
  const amounts = [...flow.amounts]
  if (!split) {
    // Cancel opposing flow before recovering paths, so an undirected edge is used only once.
    for (let edge = 0; edge < amounts.length; edge += 2) {
      const cancel = Math.min(amounts[edge], amounts[edge + 1])
      amounts[edge] -= cancel
      amounts[edge + 1] -= cancel
    }
  }
  const paths = decomposeFlow(totalCapacity, { amounts, value: flow.value }, start, target).at(-1)!.decomposition!.parts
    .filter(part => part.kind === 'path')
    .map(part => ({
      vertices: part.vertices.map(vertex => vertices[Number.parseInt(vertex, 10)])
        .filter((name, index, names) => index === 0 || name !== names[index - 1]),
      edges: part.edges.flatMap(edge => connections.has(edge) ? [connections.get(edge)!] : []),
    }))
  if (split && direct !== undefined) {
    paths.unshift({ vertices: [source, sink], edges: [direct] })
    return { mode: 'vertex', paths, separator: null }
  }
  const cut = flow.cut!.edges
  return split
    ? { mode: 'vertex', paths, separator: cut.map(edge => vertexArcs.get(edge)!) }
    : { mode: 'edge', paths, separator: cut.map(edge => connections.get(edge)!) }
}

export type FlowPart = { kind: 'path' | 'cycle'; vertices: string[]; edges: number[]; amount: number }
export type FlowDecomposition = { amounts: number[]; value: number; total: number; parts: FlowPart[] }
type FinalFlow = Pick<NonNullable<Step['flow']>, 'amounts' | 'value'>

// Follow positive edges until a vertex repeats. A walk in a circulation cannot end at a dead end.
function cycleIn(graph: Graph, amounts: number[]) {
  const first = graph.edges.findIndex((_, index) => amounts[index] > 0)
  let node = graph.edges[first].from
  const visited = new Map<string, number>()
  const walk: number[] = []
  while (!visited.has(node)) {
    visited.set(node, walk.length)
    const edge = graph.edges.findIndex(({ from }, index) => from === node && amounts[index] > 0)
    walk.push(edge)
    node = graph.edges[edge].to
  }
  return walk.slice(visited.get(node))
}

function pathIn(graph: Graph, amounts: number[], source: string, sink: string) {
  const parents = new Map<string, number | null>([[source, null]])
  const queue = [source]
  for (const vertex of queue) {
    for (const [index, { from, to }] of graph.edges.entries()) {
      if (from !== vertex || amounts[index] <= 0 || parents.has(to)) continue
      parents.set(to, index)
      queue.push(to)
    }
    if (parents.has(sink)) break
  }
  const path: number[] = []
  let edge = parents.get(sink)
  while (edge != null) {
    path.unshift(edge)
    edge = parents.get(graph.edges[edge].from)
  }
  return path
}

export function spareCirculation(graph: Graph, amounts: number[]) {
  const spare = graph.edges.map(({ weight }, index) => weight - amounts[index])
  // Each positive spare edge can close a cycle if a return path exists.
  for (const [edge, { from, to }] of graph.edges.entries()) {
    if (spare[edge] <= 0) continue
    const path = pathIn(graph, spare, to, from)
    if (path.length) return [edge, ...path]
  }
  return []
}

export function decomposeFlow(graph: Graph, flow: FinalFlow, source: string, sink: string, circulation: number[] = []): Step[] {
  const amounts = [...flow.amounts]
  const added = circulation.length ? Math.min(...circulation.map(edge => graph.edges[edge].weight - amounts[edge])) : 0
  const reserved = new Set(circulation)
  for (const edge of circulation) amounts[edge] += added
  const parts: FlowPart[] = []
  const steps: Step[] = []
  let value = flow.value

  function record(title: string, explanation: string, highlighted: number[] = []) {
    steps.push({ title, explanation, rows: [], summary: '', edges: graph.edges.map((_, edge) => highlighted.includes(edge) ? 'selected' : undefined),
      decomposition: { amounts: [...amounts], value, total: amounts.reduce((sum, amount) => sum + amount, 0), parts: [...parts] } })
  }

  record('A felbontás kezdete', circulation.length
    ? `A maximális folyamhoz ${formatWeight(added)} egységnyi körfolyamot adtunk: ${[graph.edges[circulation[0]].from, ...circulation.map(edge => graph.edges[edge].to)].join(' → ')}. A nettó érték ettől nem változott.`
    : 'Az aktuális hálózaton kiszámított maximális folyamot bontjuk fel.')

  while (amounts.some(amount => amount > 0)) {
    const kind = value > 0 ? 'path' : 'cycle'
    // Keep the optional demonstration circulation separate during path extraction.
    const available = kind === 'path' ? amounts.map((amount, edge) => reserved.has(edge) ? amount - added : amount) : amounts
    const edges = kind === 'path' ? pathIn(graph, available, source, sink) : cycleIn(graph, available)
    // A positive source-to-sink value guarantees a positive-flow path.
    const limit = kind === 'path' ? value : Infinity
    const amount = Math.min(limit, ...edges.map(edge => available[edge]))
    const vertices = [graph.edges[edges[0]].from, ...edges.map(edge => graph.edges[edge].to)]
    for (const edge of edges) amounts[edge] -= amount
    if (kind === 'path') value -= amount
    parts.push({ kind, vertices, edges, amount })
    record(kind === 'path' ? 'Út lefejtve' : 'Kör lefejtve',
      `${vertices.join(' → ')}. Minden érintett élről levontunk ${formatWeight(amount)} egységet.`, edges)
  }
  record('A felbontás kész', `${parts.filter(part => part.kind === 'path').length} út és ${parts.filter(part => part.kind === 'cycle').length} kör. Minden élen nulla maradt.`, parts.at(-1)?.edges)
  return steps
}
