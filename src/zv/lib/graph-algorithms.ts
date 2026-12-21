export const graphShapes = {
  euler: { directed: false, weighted: false },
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
type EdgeState = 'selected' | 'walking'
type Row = { vertex: string; values: string[] }
type ResidualArc = { from: string; to: string; capacity: number; edge: number; reverse: boolean }

export type Step = {
  title: string
  explanation: string
  rows: Row[]
  summary: string
  edges: (EdgeState | undefined)[]
  activeVertex?: string
  activeEdge?: number
  decomposition?: FlowDecomposition
  menger?: MengerCertificate
  connectivity?: Connectivity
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
    if (weight < 0 && algorithm === 'max-flow') {
      throw new GraphInputError('edges', `${line}: a(z) ${from} → ${to} él kapacitása legyen nemnegatív.`)
    }
    seen.add(key)
    edges.push({ from, to, weight })
    if (edges.length > maximumGraphEdges) throw new GraphInputError('edges', `A laborban legfeljebb ${maximumGraphEdges} élt adhatsz meg.`)
  }
  return { vertices, edges }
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
