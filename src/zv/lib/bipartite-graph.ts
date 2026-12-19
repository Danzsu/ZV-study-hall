export type BipartiteEdge = { left: string; right: string }
export type BipartiteGraph = { left: string[]; right: string[]; edges: BipartiteEdge[] }
export const maximumBipartiteSide = 6

export const SAMPLE_BIPARTITE_GRAPH: BipartiteGraph = {
  left: ['a', 'b', 'c'],
  right: ['1', '2', '3'],
  edges: [
    { left: 'a', right: '1' }, { left: 'a', right: '2' },
    { left: 'b', right: '2' }, { left: 'b', right: '3' },
    { left: 'c', right: '1' },
  ],
}

export function readVertexNames(value: string) {
  const names = value.trim().split(/[\s,]+/).filter(Boolean)
  if (!names.length || names.length > maximumBipartiteSide || names.some(name => !/^[\p{L}\p{N}]{1,5}$/u.test(name))) {
    throw new Error('Adj meg 1–6 nevet. Mindegyik 1–5 betűből vagy számból álljon.')
  }
  if (new Set(names).size !== names.length) throw new Error('Egy oldalon minden csúcs neve legyen egyedi.')
  return names
}

export function hallSubset(graph: BipartiteGraph, selected: readonly string[]) {
  const subset = graph.left.filter(vertex => selected.includes(vertex))
  const reachable = new Set(graph.edges.filter(edge => subset.includes(edge.left)).map(edge => edge.right))
  const neighbors = graph.right.filter(vertex => reachable.has(vertex))
  return { subset, neighbors, satisfied: subset.length <= neighbors.length }
}

export function hallWitness(graph: BipartiteGraph) {
  // The editor permits at most six left vertices, so all 63 nonempty subsets are cheap to check.
  for (let mask = 1; mask < 2 ** graph.left.length; mask += 1) {
    const subset = graph.left.filter((_, index) => mask & (1 << index))
    if (!hallSubset(graph, subset).satisfied) return subset
  }
  return null
}

type Vertex = { side: 'left' | 'right'; name: string }
type SearchEntry = { vertex: Vertex; parent: SearchEntry | null; edge: BipartiteEdge | null }
type Step = {
  title: string
  explanation: string
  matching: BipartiteEdge[]
  queue: Vertex[]
  active?: BipartiteEdge
  path?: { vertices: Vertex[]; edges: BipartiteEdge[] }
}

export function matchingTrace(graph: BipartiteGraph): Step[] {
  const matching = new Set<BipartiteEdge>()
  const steps: Step[] = []
  function record(title: string, explanation: string, queue: SearchEntry[] = [], active?: BipartiteEdge, path?: Step['path']) {
    steps.push({ title, explanation, matching: [...matching], queue: queue.map(entry => entry.vertex), active, path })
  }
  record('Kezdőállapot', 'A párosítás üres. Szabad bal oldali csúcsokból indulunk.')

  for (;;) {
    const pairedLeft = new Set(Array.from(matching, edge => edge.left))
    const partnerEdge = new Map(Array.from(matching, edge => [edge.right, edge]))
    const freeLeft = graph.left.filter(name => !pairedLeft.has(name))
    if (!freeLeft.length) {
      record('Teljes párosítás a bal oldalon', 'Minden bal oldali csúcsnak van párja. A párosítás tovább nem növelhető.')
      return steps
    }

    const queue: SearchEntry[] = freeLeft.map(name => ({ vertex: { side: 'left', name }, parent: null, edge: null }))
    const visitedLeft = new Set(freeLeft)
    const visitedRight = new Set<string>()
    let endpoint: SearchEntry | undefined
    record('Javítóút keresése', `Szabad kezdőcsúcsok: ${freeLeft.join(', ')}. A sor elejéről dolgozunk.`, queue)
    while (queue.length && !endpoint) {
      const current = queue.shift()!
      const { name, side } = current.vertex
      if (side === 'right') {
        const paired = partnerEdge.get(name)!
        if (visitedLeft.has(paired.left)) continue
        visitedLeft.add(paired.left)
        queue.push({ vertex: { side: 'left', name: paired.left }, parent: current, edge: paired })
        record(`${name} → ${paired.left}`, 'A párosításban lévő élen jobbról balra haladunk.', queue, paired)
        continue
      }
      for (const right of graph.right) {
        const edge = graph.edges.find(item => item.left === name && item.right === right)
        if (!edge || matching.has(edge) || visitedRight.has(right)) continue
        visitedRight.add(right)
        const next: SearchEntry = { vertex: { side: 'right', name: right }, parent: current, edge }
        if (!partnerEdge.has(right)) {
          endpoint = next
          break
        }
        queue.push(next)
        record(`${name} → ${right}`, 'A párosításon kívüli élen balról jobbra lépünk. A jobb oldali csúcsnak már van párja.', queue, edge)
      }
    }
    if (!endpoint) {
      record('Nincs több javítóút', 'A keresés nem ért el szabad jobb oldali csúcsot. A jelenlegi párosítás maximális számosságú.')
      return steps
    }
    const path: NonNullable<Step['path']> = { vertices: [], edges: [] }
    for (let entry: SearchEntry | null = endpoint; entry; entry = entry.parent) {
      path.vertices.unshift(entry.vertex)
      if (entry.edge) path.edges.unshift(entry.edge)
    }
    record('Javítóút megtalálva', `Elértük a szabad ${endpoint.vertex.name} csúcsot. Az út élei felváltva a párosításon kívül és belül vannak.`,
      queue, endpoint.edge ?? undefined, path)
    for (const edge of path.edges) {
      if (matching.has(edge)) matching.delete(edge)
      else matching.add(edge)
    }
    record('Javítóút átfordítva', `Az úton megcseréltük a párosított és a párosításon kívüli éleket. A párosítás mérete eggyel nőtt: ${matching.size}.`,
      [], undefined, path)
  }
}
