'use client'

import { useId, useLayoutEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { bellmanFordCode, breadthFirstCode, componentsAfterRemoval, dagShortestPathCode, decomposeFlow, formatWeight, GraphInputError, graphShapes, graphTrace, maximumGraphEdges, maximumGraphVertices, minimumGraphVertices, parseGraph, spareCirculation,
  type Algorithm, type ConnectivityRemoval, type Graph, type Step } from '@/lib/graph-algorithms'
import { GraphTraceControls, GraphTraceStatus, LabHistory, useTracePlayback } from './graph-trace-controls'
import { FlowDecompositionState, FlowState, flowDiagram } from './flow-state'
import { MengerState } from './menger-state'
import { ConnectivityState } from './connectivity-state'
import { EulerReading } from './euler-reading'
import { TraceInstruction, TraceProgram } from './trace-instruction'
import base from './graph-degree-lab.module.css'
import styles from './graph-algorithm-lab.module.css'

const flowCode = [
  'Indítsd a folyamot nulláról, külön forrással és nyelővel.',
  'Indíts szélességi keresést a maradékgráfban.',
  'Pozitív maradékkapacitású élen jegyezd fel az új csúcs elődjét.',
  'Keresd meg a javítóút legkisebb maradékkapacitását.',
  'Növeld a folyamot ennyivel, a visszaéleken vond le ugyanezt.',
  'Ha a nyelő elérhetetlen, az elért csúcsok adják a vágás forrásoldalát.',
]
const decompositionCode = [
  'Másold le az élek folyamát.',
  'Fejts le egy forrás–nyelő utat a legkisebb éle szerinti mennyiséggel.',
  'Vonj le egy körön annyit, amennyit a legkisebb folyamú éle enged.',
  'Ha minden él kiürült, add vissza az utakat és a köröket.',
]
const kahnCode = [
  'Számold meg a befokokat. Tedd sorba a nulla befokú csúcsokat.',
  'Vedd ki az első csúcsot és írd a sorrend végére.',
  'Csökkentsd a szomszéd befokát. Ha nulla lett, tedd sorba.',
  'Ha maradt csúcs, mutasd meg a kört, egyébként add vissza a sorrendet.',
]

function graphProgram(algorithm: Algorithm, step: Step, index: number, last: number) {
  const config = labs[algorithm]
  if ('code' in config && step.codeLine !== undefined) return { lines: config.code, active: step.codeLine }
  if (step.flow) {
    const { cut, augmented, path, active, queue } = step.flow
    const line = cut ? 5 : augmented ? 4 : path.length ? 3 : active ? 2 : queue.length ? 1 : 0
    return { lines: flowCode, active: line }
  }
  if (step.decomposition) {
    const part = step.decomposition.parts.at(-1)
    return { lines: decompositionCode, active: index === 0 ? 0 : index === last ? 3 : part?.kind === 'cycle' ? 2 : 1 }
  }
  if (algorithm === 'topological') {
    return { lines: kahnCode, active: index === 0 ? 0 : index === last ? 3 : step.activeEdge === undefined ? 1 : 2 }
  }
}

const labs = {
  bfs: {
    title: 'Szélességi bejárás lépésenként',
    vertices: 'A B C D E F',
    edges: 'A B\nA C\nB D\nC D\nC E\nD F\nE F',
    columns: ['Éltávolság', 'Előd'],
    intro: 'A sor elejéről kivett csúcsnak keresünk új szomszédokat. A mintában töröld az A B élt, és ellenőrizd B új éltávolságát.',
    code: breadthFirstCode,
  },
  dijkstra: {
    title: 'Dijkstra-labor',
    code: ['d[s] ← 0, minden más címke ∞', 'Véglegesítsd a legkisebb véges becslésű, még nyitott u csúcsot.',
      'Minden u → v élre: ha v végleges, folytasd a következő éllel.',
      'Hasonlítsd össze d[u] + súly(u,v) és d[v] értékét.',
      'Ha rövidebb: d[v] ← d[u] + súly(u,v), előd[v] ← u.',
      'Ha nincs véges nyitott címke, olvasd ki az utat az elődökből.'],
    cost: 'Lineáris minimumkereséssel és kimenő éllistákkal O(V² + E) idő. A címkék, elődök és jelölések O(V) helyet foglalnak.',
    vertices: 'S A B T Z',
    edges: 'S A 7\nS B 2\nB A 1\nA T 2\nB T 8',
    columns: ['Távolság', 'Előd', 'Állapot'],
    intro: 'Kövesd, mikor válik véglegessé egy csúcs távolsága, és melyik él ad rövidebb utat.',
  },
  'bellman-ford': {
    title: 'Bellman–Ford-labor',
    vertices: 'S A B T X Y',
    edges: 'S A 2\nS B 5\nB A -6\nA T 2\nX Y -2\nY X 1',
    columns: ['Távolság', 'Előd', 'Állapot'],
    intro: 'Kövesd a távolságcímkéket. Adj hozzá egy A B 1 élt, és figyeld meg, mely csúcsok távolságára hat az így elérhető negatív kör.',
    code: bellmanFordCode,
  },
  'dag-shortest-path': {
    title: 'Legrövidebb utak DAG-ban',
    vertices: 'S A B T Z',
    edges: 'S A 1\nS B 4\nB A -5\nA T 2\nB T 5',
    columns: ['Távolság', 'Előd', 'Állapot'],
    intro: 'Figyeld meg, miért kerül B sorra A előtt, pedig S-ből először A kap kisebb címkét. Adj hozzá egy A B 1 élt, és ellenőrizd a kör hatását.',
    code: dagShortestPathCode,
  },
  kruskal: {
    title: 'Kruskal-labor',
    vertices: 'A B C D',
    edges: 'A B 1\nB C 2\nA C 3\nC D 4\nB D 6',
    columns: ['Komponens'],
    intro: 'Építs minimális feszítőfát úgy, hogy csak külön komponenseket összekötő éleket fogadsz el.',
  },
  euler: {
    title: 'Euler-labor',
    vertices: 'A B C D E',
    edges: 'A B\nB C\nC A\nC D\nD E\nE C',
    columns: ['Fokszám', 'Fel nem használt élek'],
    intro: 'A Hierholzer-algoritmus zárt sétákat fűz össze úgy, hogy minden élt pontosan egyszer használjon.',
  },
  dfs: {
    title: 'DFS-labor',
    code: ['Indíts bejárást minden még fehér gyökérből.', 'Belépéskor tedd verembe a csúcsot, jegyezd fel az időt. Fehér szomszédnál lépj beljebb.',
      'Szürke szomszéd: visszaél egy aktív őshöz.', 'Fekete szomszéd: osztályozd az élt a belépési idők alapján.',
      'Ha elfogytak a szomszédok, vedd ki a csúcsot a veremből és rögzítsd a kilépési időt.',
      'Ha minden csúcs befejeződött, add vissza a DFS-erdőt.'],
    cost: 'Szomszédsági listával O(V + E) idő. A verem és a csúcsok jelölései O(V) helyet igényelnek.',
    vertices: 'A B C D Z',
    edges: 'A B\nB D\nD A\nA D\nA C\nC D',
    columns: ['Belépés', 'Kilépés', 'Szülő', 'Állapot'],
    intro: 'Kövesd a mélységi bejárás vermét, a közös órával mért időbélyegeket és a négy éltípust. A kimenő éleket a megadási sorrendben vizsgáljuk.',
  },
  'topological-dfs': {
    title: 'Topologikus rendezés DFS-sel',
    code: [
      'Indíts DFS-t minden még fehér gyökérből.',
      'Tedd verembe a csúcsot. Fehér szomszédnál lépj beljebb.',
      'Szürke szomszéd esetén állj meg, mert visszaél zár kört.',
      'A már befejezett szomszédot ne járd be újra.',
      'Kilépéskor vedd ki a csúcsot a veremből és tedd a sorrend elejére.',
      'Add vissza a fordított befejezési sorrendet.',
    ],
    vertices: 'A B C D E',
    edges: 'A C\nB C\nB D\nC E\nD E',
    columns: ['Belépés', 'Kilépés', 'Szülő', 'Állapot'],
    intro: 'A befejezett csúcsok a készülő sorrend elejére kerülnek. Ha a DFS visszaélet talál, irányított kör miatt a rendezés megáll.',
  },
  topological: {
    title: 'Topologikus rendezés labor',
    vertices: 'A B C D E',
    edges: 'A C\nB C\nB D\nC E\nD E',
    columns: ['Maradék befok', 'Hely a sorrendben'],
    intro: 'Kahn algoritmusa mindig egy nulla befokú csúcsot vesz ki a sorból. Kövesd, melyik él feldolgozása után válik újabb csúcs választhatóvá.',
  },
  'max-flow': {
    title: 'Maximális folyam labor',
    vertices: 'S A B C D T',
    edges: 'S A 1\nS B 1\nA C 1\nA D 1\nB C 1\nC T 1\nD T 1\nC A 1',
    columns: [],
    intro: 'Az Edmonds–Karp-algoritmus szélességi kereséssel talál javítóutakat. Kövesd, mikor kell visszavonni egy korábbi döntést ahhoz, hogy nőjön a folyam.',
  },
  menger: {
    title: 'Menger-labor',
    vertices: 'S A B C D E T',
    edges: 'S A\nS B\nA C\nB C\nC D\nC E\nD T\nE T',
    columns: [],
    intro: 'Válassz két végpontot, és hasonlítsd össze, hány út fér el közöttük közös él, illetve közös belső csúcs nélkül.',
  },
  connectivity: {
    title: 'Összefüggőségi labor',
    vertices: 'A B C D E F',
    edges: 'A B\nB C\nC A\nC D\nD E\nE F\nF D',
    columns: [],
    intro: 'Próbálj törölni egy élt vagy csúcsot, és figyeld meg a megmaradt komponenseket. Minden próbatörlés az eredeti gráfból indul.',
  },
}

function graphPoints(vertices: string[]) {
  return new Map(vertices.map((vertex, index) => {
    const angle = 2 * Math.PI * index / vertices.length - Math.PI / 2
    return [vertex, vertices.length === 1 ? [220, 136] : [220 + 161 * Math.cos(angle), 136 + 99 * Math.sin(angle)]]
  }))
}

function GraphPreview({ graph, step, algorithm, numbered, labels, separatorView, endpoints, removal, components, hideVertices, draftEdge, dense }: {
  graph: Graph; step: Step; algorithm: Algorithm; numbered: boolean; labels?: string[]; separatorView?: boolean; endpoints?: [string, string]
  removal?: ConnectivityRemoval; components?: string[][]; hideVertices?: boolean; dense?: boolean
  draftEdge?: { from: string; to: string; index: number }
}) {
  const marker = useId()
  const { directed, weighted } = graphShapes[algorithm]
  const result = step.menger
  const connectivity = step.connectivity
  const deletedVertex = removal?.kind === 'vertex' ? removal.name : undefined
  const componentIds = new Map(components?.flatMap((component, index) => component.map(vertex => [vertex, index + 1] as const)))
  const pathEdges = new Set(result?.paths.flatMap(path => path.edges))
  const points = graphPoints(graph.vertices)
  return <svg className={styles.diagram} data-dense={dense || undefined} data-euler={algorithm === 'euler' || undefined} viewBox="0 0 440 272" aria-hidden="true">
    {directed && <defs><marker id={marker} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto" markerUnits="userSpaceOnUse">
      <path d="M 0 0 L 10 5 L 0 10 z" fill="context-stroke" />
    </marker></defs>}
    {graph.edges.concat(draftEdge?.index === -1 ? [{ from: draftEdge.from, to: draftEdge.to, weight: 0 }] : []).map(({ from, to, weight }, index, visibleEdges) => {
      if ((removal?.kind === 'edge' && removal.index === index) || from === deletedVertex || to === deletedVertex) return null
      const pending = index === graph.edges.length
      const [x1, y1] = points.get(from)!
      const [x2, y2] = points.get(to)!
      const distance = Math.hypot(x2 - x1, y2 - y1)
      const dx = (x2 - x1) / distance
      const dy = (y2 - y1) / distance
      const direction = step.activeVertex === to ? 1 : -1
      const offset = directed && visibleEdges.some(edge => edge.from === to && edge.to === from) ? 7 : 0
      return <g key={index} data-state={result ? (!separatorView && pathEdges.has(index) ? 'selected' : undefined) : step.edges[index]}
        data-active={step.activeEdge === index || undefined}
        data-edge-preview={pending ? 'new' : index === draftEdge?.index ? 'existing' : undefined}
        data-separator={((separatorView && result?.mode === 'edge' && result.separator.includes(index))
          || (!removal && connectivity?.bridges.includes(index))) || undefined}>
        <line x1={x1 + dx * 19 - dy * offset} y1={y1 + dy * 19 + dx * offset}
          x2={x2 - dx * 22 - dy * offset} y2={y2 - dy * 22 + dx * offset}
          markerEnd={directed ? `url(#${marker})` : undefined} />
        {algorithm === 'euler' && step.activeEdge === index && <circle className={styles.traveller}
          cx={direction === 1 ? x2 - dx * 26 : x1 + dx * 26}
          cy={direction === 1 ? y2 - dy * 26 : y1 + dy * 26} r={6}
          style={{ '--departure': `translate(${-direction * dx * (distance - 52)}px, ${-direction * dy * (distance - 52)}px)` } as React.CSSProperties} />}
        {weighted && !pending && !dense && <text className={styles.weight}
          x={x1 + (x2 - x1) * .55 - dy * (offset + 9)} y={y1 + (y2 - y1) * .55 + dx * (offset + 9)}>
          {labels?.[index] ?? formatWeight(weight)}
        </text>}
      </g>
    })}
    {!hideVertices && graph.vertices.map((vertex, index) => {
      if (vertex === deletedVertex) return null
      const [x, y] = points.get(vertex)!
      const finished = step.traversal?.finished.includes(vertex)
      const inStack = step.traversal?.stack.includes(vertex)
      const distance = algorithm === 'dijkstra' ? step.rows[index]?.values[0] : undefined
      const component = componentIds.get(vertex)
      const articulation = !removal && connectivity?.articulations.includes(vertex)
      return <g className={styles.vertex} key={vertex} data-stack={inStack || undefined} data-finished={finished || undefined} data-active={step.activeVertex === vertex || undefined}
        data-unbounded={step.unbounded?.includes(vertex) || undefined}
        data-cut={step.flow?.cut?.source.includes(vertex) || undefined}
        data-separator={separatorView && result?.mode === 'vertex' && result.separator?.includes(vertex) || undefined}
        data-articulation={articulation || undefined} data-component={component}>
        {(endpoints?.includes(vertex) || articulation) && <circle cx={x} cy={y} r={22} />}
        <circle cx={x} cy={y} r={18} />
        <text x={x} y={y} fontSize={14} data-short={vertex.length === 1 || (numbered && index < 9) || undefined}>{numbered ? index + 1 : vertex}</text>
        {distance !== undefined && !dense && <text className={styles.distance} x={x} y={y + 28}>d={distance}</text>}
        {finished && <text className={styles.distance} x={x} y={y + 27}>✓</text>}
        {component && <text className={styles.componentNumber} x={x} y={y + 27}>{component}.</text>}
      </g>
    })}
  </svg>
}

function GraphEditor({ graph, algorithm, initialStep, onApply, onPause, onInspect }: {
  graph: Graph; algorithm: Algorithm; initialStep: Step; onApply: (edges: string, vertices?: string[]) => void; onPause: () => void; onInspect: () => void
}) {
  const { directed, weighted } = graphShapes[algorithm]
  const [showDiagram, setShowDiagram] = useState(false)
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [weight, setWeight] = useState('1')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [deletingVertex, setDeletingVertex] = useState(false)
  const disclosure = useRef<HTMLDetailsElement>(null)
  const points = useRef<HTMLDivElement>(null)
  const deleteMode = useRef<HTMLButtonElement>(null)
  const newVertexFocus = useRef<string>(null)
  const errorId = useId()
  const numbered = graph.vertices.some(vertex => vertex.length > 3)
  const weightLabel = algorithm === 'max-flow' ? 'Kapacitás' : 'Súly'
  const edgeLabel = `${from}${directed ? ' → ' : ' – '}${to}`
  const findEdge = (first: string, last: string) => graph.edges.findIndex(edge =>
    edge.from === first && edge.to === last || !directed && edge.from === last && edge.to === first)
  const edgeIndex = findEdge(from, to)
  const edgeLimitReached = edgeIndex < 0 && graph.edges.length >= maximumGraphEdges
  const minimumVertices = minimumGraphVertices(algorithm)
  const canDelete = graph.vertices.length > minimumVertices
  const canAdd = graph.vertices.length < maximumGraphVertices

  function clearSelection() {
    if (deletingVertex) deleteMode.current?.focus({ preventScroll: true })
    else Array.from(points.current?.querySelectorAll('button') ?? [])
      .find(button => button.dataset.vertex === from)?.focus()
    setDeletingVertex(false)
    setFrom('')
    setTo('')
    setError('')
    setNotice('')
  }

  useLayoutEffect(() => {
    if (!newVertexFocus.current) return
    const vertex = newVertexFocus.current
    newVertexFocus.current = null
    Array.from(points.current?.querySelectorAll('button') ?? [])
      .find(button => button.dataset.vertex === vertex)?.focus({ preventScroll: true })
  }, [graph])

  function edgeRows(edges: Graph['edges']) {
    return edges.map(edge => `${edge.from} ${edge.to}${weighted ? ` ${edge.weight / 1000}` : ''}`)
  }

  function addVertex() {
    const name = Array.from('ABCDEFGHIJKLMNOPQRSTUVWXYZ').find(vertex => !graph.vertices.includes(vertex))
    if (!canAdd || !name) return
    onApply(edgeRows(graph.edges).join('\n'), [...graph.vertices, name])
    newVertexFocus.current = name
    setDeletingVertex(false)
    setFrom('')
    setTo('')
    setError('')
    setNotice(`${name} csúcs hozzáadva. A futás visszaállt az elejére.`)
  }

  function deleteVertex(name: string) {
    if (!canDelete) return
    const vertices = graph.vertices.filter(vertex => vertex !== name)
    const edges = graph.edges.filter(edge => edge.from !== name && edge.to !== name)
    const removed = graph.edges.length - edges.length
    deleteMode.current?.focus({ preventScroll: true })
    onApply(edgeRows(edges).join('\n'), vertices)
    setDeletingVertex(false)
    setNotice(`${name} csúcs ${removed ? `és a hozzá tartozó ${removed} él ` : ''}törölve. A futás visszaállt az elejére.`)
  }

  function choose(vertex: string) {
    onPause()
    setError('')
    setNotice('')
    if (deletingVertex) {
      deleteVertex(vertex)
      return
    }
    if (!from || to || vertex === from) {
      setFrom(!to && vertex === from ? '' : vertex)
      setTo('')
      return
    }
    const existing = graph.edges[findEdge(from, vertex)]
    setTo(vertex)
    setWeight(existing ? String(existing.weight / 1000) : '1')
  }

  function changeEdge(remove: boolean) {
    if (!from || !to || (remove && edgeIndex < 0)) return
    if (!remove && edgeLimitReached) return
    const rows = edgeRows(graph.edges)
    const [first, last] = edgeIndex >= 0 ? [graph.edges[edgeIndex].from, graph.edges[edgeIndex].to] : [from, to]
    const row = `${first} ${last}${weighted ? ` ${weight.trim()}` : ''}`
    if (remove) rows.splice(edgeIndex, 1)
    else if (edgeIndex < 0) rows.push(row)
    else rows[edgeIndex] = row
    try {
      onApply(rows.join('\n'))
      if (remove) clearSelection()
      else setError('')
      setNotice(`${edgeLabel} él ${remove ? 'törölve' : edgeIndex < 0 ? 'hozzáadva' : 'frissítve'}. A futás visszaállt az elejére.`)
    } catch (reason) {
      if (!(reason instanceof GraphInputError)) throw reason
      setError(reason.message)
      setNotice('')
    }
  }

  return <details ref={disclosure} className={styles.edgeEditor} onToggle={event => {
    const expanded = event.currentTarget.open
    setShowDiagram(expanded)
    if (expanded) onPause()
  }}>
    <summary onClick={() => { if (disclosure.current?.open) setDeletingVertex(false) }}>Gráf szerkesztése</summary>
    <div className={styles.edgeWorkspace} onKeyDown={event => {
      if (event.key !== 'Escape' || (!from && !deletingVertex)) return
      event.preventDefault()
      event.stopPropagation()
      clearSelection()
    }}>
      <p>{deletingVertex ? 'Válassz egy csúcsot a csúcs és a kapcsolódó élek törléséhez.' :
        `Válaszd ki az él két végpontját az ábrán. ${directed ? 'Az első csúcsból indul a nyíl.' : 'A sorrend mindegy.'}`}</p>
      <div ref={points} className={styles.editableDiagram} role="group" aria-label="A gráf csúcsai" data-delete-vertex={deletingVertex || undefined}>
        {showDiagram && <GraphPreview graph={graph} step={initialStep} algorithm={algorithm} numbered={numbered} hideVertices
          draftEdge={from && to && !edgeLimitReached && graph.vertices.includes(from) && graph.vertices.includes(to)
            ? { from, to, index: edgeIndex } : undefined} />}
        {[...graphPoints(graph.vertices)].map(([vertex, [x, y]], index) => <button key={vertex} className={styles.vertexButton}
          type="button" style={{ left: `${x / 4.4}%`, top: `${y / 2.72}%` }}
          aria-label={numbered ? `${index + 1}. csúcs${deletingVertex ? ' törlése' : ''} – ${vertex}`
            : deletingVertex ? `${vertex} csúcs törlése` : `Csúcs ${vertex}`}
          aria-pressed={deletingVertex ? undefined : from === vertex || to === vertex} data-vertex={vertex}
          data-picked={from === vertex ? 'first' : to === vertex ? 'second' : undefined}
          onClick={() => choose(vertex)}>{numbered ? index + 1 : vertex}</button>)}
      </div>
      {numbered && <p>{graph.vertices.map((vertex, index) => `${index + 1}. ${vertex}`).join(' · ')}</p>}
      <div className={styles.edgeActions} role="group" aria-label="Csúcsok szerkesztése">
        <button type="button" className="button" aria-disabled={!canAdd} onClick={addVertex}>Új csúcs</button>
        <button ref={deleteMode} type="button" className="button" aria-disabled={!canDelete} aria-pressed={deletingVertex} onClick={() => {
          if (!canDelete) return
          onPause()
          setDeletingVertex(!deletingVertex)
          setFrom('')
          setTo('')
          setError('')
          setNotice('')
        }}>Csúcs törlése</button>
        {(from || deletingVertex) && <button type="button" className="button" onClick={clearSelection}>Kijelölés törlése</button>}
      </div>
      {!canAdd && <p>A gráf elérte a {maximumGraphVertices} csúcsos határt.</p>}
      {!canDelete && <p>A futtatáshoz legalább {minimumVertices} csúcs kell.</p>}
      <p aria-live="polite">{notice || (deletingVertex ? 'Csúcstörlés bekapcsolva.' : !from ? 'Válaszd az első végpontot.' : !to
        ? `Első végpont: ${from}. Válaszd a másodikat.` : edgeIndex >= 0
          ? `Kiválasztott él: ${edgeLabel}.` : edgeLimitReached
            ? `Kiválasztott végpontok: ${edgeLabel}.` : `Előnézet: ${edgeLabel}. Az él még nincs hozzáadva.`)}</p>
      {from && to && <form className={styles.edgeActions} onSubmit={event => {
        event.preventDefault()
        changeEdge(!weighted && edgeIndex >= 0)
      }}>
        {weighted && <label>{weightLabel} <input value={weight} maxLength={11} inputMode="decimal"
          aria-invalid={Boolean(error) || undefined} aria-describedby={error ? errorId : undefined} onChange={event => {
          setWeight(event.target.value)
          setError('')
          setNotice('')
        }} /></label>}
        <button className="button primary" type="submit" aria-disabled={edgeLimitReached || undefined}>
          {edgeIndex < 0 ? 'Él hozzáadása' : weighted ? `${weightLabel} mentése` : 'Él törlése'}
        </button>
        {weighted && <button className="button" type="button" aria-disabled={edgeIndex < 0} onClick={() => changeEdge(true)}>Él törlése</button>}
        {edgeLimitReached && <p>A gráfban már {maximumGraphEdges} él van. Egy új élhez törölj egy meglévőt.</p>}
      </form>}
      {error && <p id={errorId} role="alert" className={styles.feedback}>{error}</p>}
      {notice && <button className={`button ${styles.inspectGraph}`} type="button" onClick={() => {
        setDeletingVertex(false)
        if (disclosure.current) disclosure.current.open = false
        onInspect()
      }}>Ugrás az algoritmushoz</button>}
    </div>
  </details>
}

export function GraphTraversalLab({ mode }: { mode: 'dfs' | 'topological' }) {
  return <GraphAlgorithmLab algorithm={mode === 'dfs' ? 'dfs' : 'topological-dfs'} compareTraversal />
}

export function GraphAlgorithmLab({ algorithm: initialAlgorithm, compareTraversal = false }: {
  algorithm: Algorithm; compareTraversal?: boolean
}) {
  const id = useId()
  const traceStart = useRef<HTMLDivElement>(null)
  const [algorithm, setAlgorithm] = useState(initialAlgorithm)
  const config = labs[algorithm]
  const sample = compareTraversal ? labs['topological-dfs'] : config
  const { directed, weighted } = graphShapes[algorithm]
  const [vertexInput, setVertexInput] = useState(sample.vertices)
  const [edgeInput, setEdgeInput] = useState(sample.edges)
  const [graph, setGraph] = useState(() => parseGraph(algorithm, sample.vertices, sample.edges))
  const [start, setStart] = useState(graph.vertices[0])
  const distinctEndpoints = algorithm === 'max-flow' || algorithm === 'menger'
  const shortestPath = algorithm === 'dijkstra' || algorithm === 'bellman-ford' || algorithm === 'dag-shortest-path'
  const [target, setTarget] = useState(shortestPath || distinctEndpoints ? 'T' : graph.vertices[0])
  const [mengerMode, setMengerMode] = useState<'edge' | 'vertex'>('edge')
  const [separatorView, setSeparatorView] = useState(false)
  const [removal, setRemoval] = useState<ConnectivityRemoval>()
  const [residualView, setResidualView] = useState(true)
  const [flowMode, setFlowMode] = useState<'maximum' | 'decomposition'>('maximum')
  const [addCirculation, setAddCirculation] = useState(false)
  const [index, setIndex] = useState(0)
  const [dirty, setDirty] = useState(false)
  const [editorVersion, setEditorVersion] = useState(0)
  const [error, setError] = useState<GraphInputError | null>(null)
  const trace = useMemo(() => graphTrace(algorithm, graph, start, target, mengerMode), [algorithm, graph, start, target, mengerMode])
  const finalFlow = trace.at(-1)?.flow
  const spareCycle = useMemo(() => finalFlow ? spareCirculation(graph, finalFlow.amounts) : [], [graph, finalFlow])
  const steps = useMemo(() => finalFlow && flowMode === 'decomposition'
    ? decomposeFlow(graph, finalFlow, start, target, addCirculation ? spareCycle : []) : trace,
  [finalFlow, flowMode, graph, start, target, addCirculation, spareCycle, trace])
  const last = steps.length - 1
  const step = steps[index]
  const program = graphProgram(algorithm, step, index, last)
  const connectivity = step.connectivity
  const components = connectivity && removal ? componentsAfterRemoval(graph, removal) : undefined
  const { move: seek, running, setPlaying, speedControl, toggle } = useTracePlayback(index, dirty ? 0 : last, setIndex)
  const [following, setFollowing] = useState(false)
  function move(next: number) {
    setFollowing(false)
    seek(next)
  }
  const compact = Boolean(program) || compareTraversal || algorithm === 'kruskal' || algorithm === 'euler'
  const numbered = graph.vertices.some(vertex => vertex.length > 3)
  const diagram = step.flow ? flowDiagram(graph, step, residualView) : {
    graph, step, labels: step.decomposition?.amounts.map(formatWeight),
  }

  function edit() {
    move(0)
    setDirty(true)
    setError(null)
  }

  function commitGraph(next: Graph, reset = false) {
    setGraph(next)
    const retainedTarget = !reset && next.vertices.includes(target) ? target : undefined
    const newStart = !reset && next.vertices.includes(start) ? start
      : distinctEndpoints && retainedTarget ? next.vertices.find(vertex => vertex !== retainedTarget)! : next.vertices[0]
    setStart(newStart)
    if (distinctEndpoints) {
      setTarget(retainedTarget && retainedTarget !== newStart ? retainedTarget : next.vertices.findLast(vertex => vertex !== newStart)!)
    } else {
      setTarget(reset && shortestPath ? 'T'
        : next.vertices.includes(target) ? target : next.vertices[next.vertices.length - 1])
    }
    setDirty(false)
    setError(null)
    setAddCirculation(false)
    setRemoval(undefined)
    move(0)
  }

  function apply(vertices: string, edges: string, reset = false) {
    try {
      commitGraph(parseGraph(algorithm, vertices, edges), reset)
      setEditorVersion(version => version + 1)
    } catch (reason) {
      if (!(reason instanceof GraphInputError)) throw reason
      setError(reason)
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    apply(vertexInput, edgeInput)
  }

  const dense = (algorithm === 'dijkstra' || algorithm === 'bellman-ford' || algorithm === 'dag-shortest-path')
    && (graph.edges.length > 10 || graph.vertices.length > 8)
  const edge = step.activeEdge === undefined ? undefined : graph.edges[step.activeEdge]
  const current = step.rows.find(row => row.vertex === step.activeVertex)
  const preview = <GraphPreview {...diagram} algorithm={algorithm} numbered={numbered} dense={dense} separatorView={separatorView && step.menger?.separator !== null}
    endpoints={step.menger ? [start, target] : undefined} removal={removal} components={components} />
  const visual = dense ? <figure className={styles.denseFigure} data-weighted-preview="">
    {preview}
    <figcaption>{edge
      ? <><b>{edge.from} → {edge.to}</b> · súly {formatWeight(edge.weight)}</>
      : current ? <><b>{current.vertex}</b> · távolságcímke {current.values[0]}</>
      : 'A súlyokat az „Élek és állapotuk” részben találod.'}</figcaption>
  </figure> : preview
  const status = <div ref={traceStart} tabIndex={-1} role="group" aria-label="Az algoritmus aktuális állapota" className={styles.traceStart}>
    <GraphTraceStatus className={styles.feedback} title={components ? 'A törlés eredménye' : step.title}
    progress={!step.menger && !connectivity ? { index, last } : undefined}>
    <p>{components
      ? `Komponensek száma: ${connectivity!.components.length} → ${components.length}.`
      : step.explanation}</p>
    {components && <span className="sr-only">{components.map((component, index) => `${index + 1}. komponens: ${component.join(', ')}.`).join(' ')}</span>}
    {step.flow && <span className="sr-only">Folyam értéke: {formatWeight(step.flow.value)}. Keresési sor: {step.flow.queue.join(', ') || 'üres'}.</span>}
    {step.decomposition && <span className="sr-only">Hátralévő nettó folyam: {formatWeight(step.decomposition.value)}. Éleken maradt mennyiségek összege: {formatWeight(step.decomposition.total)}.</span>}
    {step.traversal && <span className="sr-only">
      Verem: {step.traversal.stack.join(', ') || 'üres'}. Felfedezési sorrend: {step.traversal.discovered.join(', ') || 'üres'}.
      {step.traversal.order
        ? ` ${index === last ? 'Topologikus' : 'Készülő topologikus'} sorrend: ${step.traversal.order.join(', ') || 'üres'}.`
        : ` Befejezési sorrend: ${step.traversal.finished.join(', ') || 'üres'}.`}
    </span>}
    {program && <TraceInstruction {...program} />}
    </GraphTraceStatus>
  </div>

  const controls = <GraphTraceControls index={index} last={last} onMove={move}
    onPlayback={last > 0 ? () => { setFollowing(false); toggle() } : undefined} playing={running} replayable
    workspace={compact ? { visual, status, speed: speedControl } : undefined} />

  return <section className={`lab ${base.lab} ${styles.lab}`} aria-labelledby={`${id}-heading`}>
    <h3 id={`${id}-heading`}>{compareTraversal ? 'DFS és topologikus rendezés' : config.title}</h3>
    {compareTraversal && <div className={styles.actions}>
      <label>Mód <select className={`${base.startSelect} ${styles.modeSelect}`} value={algorithm} onChange={event => {
        setAlgorithm(event.target.value === 'dfs' ? 'dfs' : 'topological-dfs')
        move(0)
      }}>
        <option value="dfs">Mélységi bejárás</option>
        <option value="topological-dfs">Topologikus rendezés</option>
      </select></label>
    </div>}
    <p>{config.intro}</p>
    {compareTraversal && <p>A mintában adj hozzá egy <code>E → B</code> élt, majd próbáld ki mindkét módot. Az új él kört hoz létre. Figyeld meg, melyik él lesz visszaél, és hol áll meg a topologikus rendezés.</p>}
    {!dirty && <GraphEditor key={editorVersion} graph={graph} algorithm={algorithm}
      initialStep={trace[0]} onPause={() => setPlaying(false)} onInspect={() => {
        traceStart.current?.focus({ preventScroll: true })
        traceStart.current?.scrollIntoView({ block: 'center' })
      }} onApply={(edges, vertices) => {
        const names = (vertices ?? graph.vertices).join(' ')
        commitGraph(parseGraph(algorithm, names, edges))
        if (vertices) setVertexInput(names)
        setEdgeInput(edges)
      }} />}
    <form className={styles.editor} onSubmit={submit}>
      <div>
        <label htmlFor={`${id}-vertices`}>Csúcsok</label>
        <input id={`${id}-vertices`} value={vertexInput} maxLength={200} spellCheck={false}
          aria-invalid={error?.field === 'vertices' || undefined}
          aria-describedby={`${id}-vertex-format${error?.field === 'vertices' ? ` ${id}-error` : ''}`}
          onChange={event => { setVertexInput(event.target.value); edit() }} />
        <p className={styles.help} id={`${id}-vertex-format`}>Legfeljebb {maximumGraphVertices} csúcs, szóközzel vagy vesszővel elválasztva.</p>
      </div>
      <div>
        <label htmlFor={`${id}-edges`}>{algorithm === 'max-flow' ? 'Élek és kapacitások' : 'Élek'}</label>
        <textarea id={`${id}-edges`} value={edgeInput} maxLength={1200} rows={5} spellCheck={false}
          aria-invalid={error?.field === 'edges' || undefined}
          aria-describedby={`${id}-edge-format${error?.field === 'edges' ? ` ${id}-error` : ''}`}
          onChange={event => { setEdgeInput(event.target.value); edit() }} />
        <p className={styles.help} id={`${id}-edge-format`}>
          Egy sor egy él, például <code>{weighted ? 'A B 2' : 'A B'}</code>.
          {' '}{directed ? 'Az él az első csúcsból a másodikba mutat.' : 'Az élek irányítatlanok.'}
          {algorithm === 'dijkstra' && ' A súly legyen nemnegatív.'}
          {algorithm === 'max-flow' && ' A harmadik érték a nemnegatív kapacitás.'} Legfeljebb {maximumGraphEdges} él.
        </p>
      </div>
      <div className={styles.actions}>
        <button className="button primary" type="submit">Gráf alkalmazása</button>
        <button className="button" type="button" onClick={() => {
          setVertexInput(sample.vertices)
          setEdgeInput(sample.edges)
          apply(sample.vertices, sample.edges, true)
        }}>Mintagráf visszaállítása</button>
      </div>
      {error && <p id={`${id}-error`} className={styles.feedback} role="alert">{error.message}</p>}
    </form>

    {dirty ? <p className={styles.feedback} role="status">A bemenet megváltozott. A futtatáshoz alkalmazd a gráfot.</p> : <>
      {algorithm === 'max-flow' && <div className={styles.actions}>
        <label>Mód <select className={`${base.startSelect} ${styles.modeSelect}`} value={flowMode} onChange={event => {
          setFlowMode(event.target.value === 'decomposition' ? 'decomposition' : 'maximum')
          move(0)
        }}>
          <option value="maximum">Maximális folyam</option>
          <option value="decomposition">Folyamfelbontás</option>
        </select></label>
      </div>}
      {(shortestPath || algorithm === 'bfs' || algorithm === 'dfs' || algorithm === 'topological-dfs' || distinctEndpoints) && <div className={styles.actions}>
        <label>{algorithm === 'max-flow' ? 'Forrás' : 'Kezdőcsúcs'} <select className={base.startSelect} value={start}
          onChange={event => { setStart(event.target.value); setAddCirculation(false); move(0) }}>
          {graph.vertices.map(vertex => <option key={vertex} value={vertex} disabled={distinctEndpoints && vertex === target}>{vertex}</option>)}
        </select></label>
        {(shortestPath || distinctEndpoints) && <label>{algorithm === 'max-flow' ? 'Nyelő' : 'Célcsúcs'} <select className={base.startSelect} value={target}
          onChange={event => { setTarget(event.target.value); setAddCirculation(false); move(0) }}>
          {graph.vertices.map(vertex => <option key={vertex} value={vertex} disabled={distinctEndpoints && vertex === start}>{vertex}</option>)}
        </select></label>}
        {distinctEndpoints && <button className="button" type="button" onClick={() => {
          setStart(target)
          setTarget(start)
          setAddCirculation(false)
          move(0)
        }}>{algorithm === 'max-flow' ? 'Forrás és nyelő cseréje' : 'Végpontok cseréje'}</button>}
      </div>}
      {step.menger && <div className={`${styles.actions} ${styles.stackedActions}`}>
        <label>Függetlenség <select className={`${base.startSelect} ${styles.modeSelect}`} value={mengerMode}
          onChange={event => {
            setMengerMode(event.target.value === 'vertex' ? 'vertex' : 'edge')
            setSeparatorView(false)
          }}>
          <option value="edge">Élfüggetlen utak</option>
          <option value="vertex">Belső csúcsfüggetlen utak</option>
        </select></label>
        <label>Kiemelés <select className={`${base.startSelect} ${styles.modeSelect}`} value={separatorView && step.menger.separator !== null ? 'separator' : 'paths'}
          onChange={event => setSeparatorView(event.target.value === 'separator')}>
          <option value="paths">Utak</option>
          <option value="separator" disabled={step.menger.separator === null}>Elválasztó halmaz</option>
        </select></label>
      </div>}
      {connectivity && <div className={`${styles.actions} ${styles.stackedActions}`}>
        <label>Törlendő elem <select className={`${base.startSelect} ${styles.modeSelect}`}
          value={removal ? removal.kind === 'edge' ? `edge:${removal.index}` : `vertex:${removal.name}` : ''}
          onChange={event => {
            const [kind, value] = event.target.value.split(':')
            setRemoval(kind === 'edge' ? { kind, index: Number(value) }
              : kind === 'vertex' ? { kind, name: value } : undefined)
          }}>
          <option value="">Eredeti gráf</option>
          <optgroup label="Élek">{graph.edges.map(({ from, to }, index) => (
            <option key={index} value={`edge:${index}`}>{from}–{to}{connectivity.bridges.includes(index) && ' · híd'}</option>
          ))}</optgroup>
          <optgroup label="Csúcsok">{graph.vertices.map(name => (
            <option key={name} value={`vertex:${name}`}>{name}{connectivity.articulations.includes(name) && ' · elvágó csúcs'}</option>
          ))}</optgroup>
        </select></label>
      </div>}
      {step.decomposition && <>
        <p>A felbontás az aktuális hálózaton kiszámított maximális folyamból indul. A körfolyam az éleken növeli a mennyiséget, a forrás és a nyelő közti nettó folyamot változatlanul hagyja.</p>
        {spareCycle.length ? <label className={styles.flowToggle}>
          <input type="checkbox" checked={addCirculation} onChange={event => {
            setAddCirculation(event.target.checked)
            move(0)
          }} /> Körfolyam hozzáadása a szabad kapacitásokból
        </label> : <p>A szabad kapacitású élekből ezen a hálózaton nem áll össze irányított kör.</p>}
      </>}
      {algorithm === 'euler' ? <EulerReading steps={steps} index={index} following={following}
        onFollow={setFollowing} onSeek={setIndex} pause={setPlaying}>
        {controls}
      </EulerReading> : !step.menger && !connectivity && controls}
      {!compact && status}
      {!step.menger && !connectivity && <LabHistory index={index} onMove={move} onPause={() => setPlaying(false)}
        describe={i => i === 0 && steps[i].title === 'Kezdőállapot'
          ? steps[i].explanation : steps[i].title + ' · ' + steps[i].explanation} />}
      {step.traversal && <dl className={styles.traversal}>
        <div><dt>Verem <small>(aljától a tetejéig)</small></dt><dd>{step.traversal.stack.join(' → ') || 'Üres'}</dd></div>
        <div><dt>Felfedezési sorrend</dt><dd>{step.traversal.discovered.join(' → ') || '—'}</dd></div>
        <div><dt>Befejezési sorrend</dt><dd>{step.traversal.finished.join(' → ') || '—'}</dd></div>
        {algorithm === 'topological-dfs' && <div>
          <dt>{index === last ? 'Topologikus sorrend' : 'Készülő topologikus sorrend'}</dt>
          <dd>{step.traversal.order?.join(' → ') || (index === last && !step.traversal.order ? 'Irányított kör miatt nincs sorrend' : '—')}</dd>
        </div>}
      </dl>}
      {step.flow && <div className={styles.actions}>
        <label>Ábra <select className={`${base.startSelect} ${styles.modeSelect}`} value={residualView ? 'residual' : 'network'}
          onChange={event => setResidualView(event.target.value === 'residual')}>
          <option value="residual">Maradékgráf</option>
          <option value="network">Eredeti hálózat</option>
        </select></label>
        {step.flow.cut && <button type="button" className="button" aria-pressed={!residualView}
          onClick={() => setResidualView(!residualView)}>Vágás kiemelése a hálózaton</button>}
        <p>{residualView ? 'Az ábrán az egy irányba mutató maradékkapacitások összeadódnak.'
          : 'Az éleken a jelenlegi folyam és a kapacitás látható.'}
        {!residualView && step.flow.active?.reverse &&
          ` A kiemelt ${step.flow.active.to} → ${step.flow.active.from} eredeti élen a folyam visszavonását vizsgáljuk.`}
        {step.flow.cut && ' A vastag keret a vágás forrásoldalát jelöli.'}</p>
      </div>}
      {step.decomposition && <p>Az ábra az éleken maradt folyamot mutatja.
        {step.edges.includes('selected') && ' A vastag vonal a legutóbb leválasztott összetevő éleit jelöli.'}</p>}
      {step.menger && <p>A két végpontot dupla kör jelöli. {separatorView && step.menger.separator !== null
        ? 'A szaggatott kiemelés az elválasztó halmaz elemeit jelöli.'
        : 'A vastag vonalak a megtalált utak éleit jelölik.'}</p>}
      {connectivity && <p>{components
        ? 'Az ábrán a csúcs alatti szám a komponens sorszáma a listában.'
        : 'A szaggatott vonal híd, a duplán keretezett csúcs elvágó csúcs.'}</p>}
      <div className={compact ? styles.state : styles.layout} data-code-trace={program ? true : undefined}>
        {!compact && visual}
        {step.flow ? <FlowState graph={graph} flow={step.flow} numbered={numbered} />
          : step.decomposition ? <FlowDecompositionState graph={graph} state={step.decomposition} numbered={numbered}
            highlighted={step.edges.flatMap((state, index) => state === 'selected' ? [index] : [])} />
          : step.menger ? <MengerState graph={graph} result={step.menger} numbered={numbered} />
          : connectivity ? <ConnectivityState graph={graph} result={connectivity} components={components} numbered={numbered} />
          : step.rows.length > 0 && <div className={styles.state}>
          {!step.traversal && <p>{step.summary}</p>}
          <div className={styles.table} data-euler={algorithm === 'euler' || undefined} data-distance={shortestPath || undefined} tabIndex={0} role="region" aria-label={`Csúcsok állapota – ${config.title}`}>
            <table aria-label="Csúcsok állapota">
              <thead><tr><th scope="col">Csúcs</th>{config.columns.map(column => <th key={column} scope="col">{column}</th>)}</tr></thead>
              <tbody>{step.rows.map((row, rowIndex) => <tr key={row.vertex} data-active={step.activeVertex === row.vertex || undefined}>
                <th scope="row">{numbered && <span className={styles.nodeNumber} aria-hidden="true">{rowIndex + 1}.</span>}{row.vertex}</th>
                {row.values.map((value, i) => <td key={i}>{value}</td>)}
              </tr>)}</tbody>
            </table>
          </div>
        </div>}
      </div>
      {'cost' in config && <p><strong>Műveletigény.</strong> {config.cost}</p>}
      {program && <TraceProgram {...program} className={styles.code} label="Algoritmus pszeudokódja" />}
      {!step.flow && !step.decomposition && !step.menger && !connectivity && graph.edges.length > 0 && <details className="recap">
        <summary>Élek és állapotuk</summary>
        <ul>{graph.edges.map(({ from, to, weight }, i) => <li key={i}>
          {from}{directed ? ' → ' : ' – '}{to}
          {weighted && ` (${formatWeight(weight)})`}
          {i === step.activeEdge && ' · Most vizsgált él'}
          {step.edgeNotes?.[i] && ` · ${step.edgeNotes[i]}`}
          {!step.edgeNotes && step.edges[i] === 'selected' && (algorithm === 'euler' ? ' · Összefűzött séta' : algorithm === 'kruskal' ? ' · Elfogadva' : index === last ? ' · A legrövidebb út része' : ' · Elődél')}
          {!step.edgeNotes && step.edges[i] === 'rejected' && ' · Elutasítva'}
          {algorithm === 'euler' && step.edges[i] === 'walking' && ' · Aktuális részkör'}
        </li>)}</ul>
      </details>}
    </>}
  </section>
}
