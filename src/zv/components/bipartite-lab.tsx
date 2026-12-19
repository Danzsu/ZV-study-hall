'use client'

import { useId, useLayoutEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { hallSubset, hallWitness, matchingTrace, maximumBipartiteSide, readVertexNames, SAMPLE_BIPARTITE_GRAPH,
  type BipartiteEdge, type BipartiteGraph } from '@/lib/bipartite-graph'
import { GraphTraceControls } from './graph-trace-controls'
import { LabStep } from './lab-step'
import base from './graph-degree-lab.module.css'
import graphStyles from './graph-algorithm-lab.module.css'
import styles from './bipartite-lab.module.css'

type Step = ReturnType<typeof matchingTrace>[number]
type Side = 'left' | 'right'
type BoardOperation = 'edges' | 'delete' | 'subset'
const sides = ['left', 'right'] as const
const edgeLabel = ({ left, right }: BipartiteEdge) => `${left}–${right}`
const setLabel = (vertices: string[]) => vertices.length ? `{${vertices.join(', ')}}` : '∅'

type Endpoint = { side: Side; name: string }

function BipartiteDiagram({ graph, step, hall, first, second, editingEdge, status, operation, editable, choose, clear, remove, add, toggleOperation }: {
  graph: BipartiteGraph; step?: Step; hall?: ReturnType<typeof hallSubset>
  first?: Endpoint; second?: Endpoint; editingEdge?: BipartiteEdge; status: string
  choose: (endpoint: Endpoint) => void; clear: () => void; remove: (edge: BipartiteEdge) => void
  operation: BoardOperation; editable: Record<Side, boolean>; add: (side: Side) => string | undefined
  toggleOperation: (operation: Exclude<BoardOperation, 'edges'>) => void
}) {
  const secondButton = useRef<HTMLButtonElement>(null)
  const deleteButton = useRef<HTMLButtonElement>(null)
  const plot = useRef<HTMLDivElement>(null)
  const pendingFocus = useRef<Endpoint | 'delete'>(null)
  const rows = Math.max(graph.left.length, graph.right.length)
  const y = (side: Side, index: number) => 100 * (index + 0.5) / graph[side].length
  const canDelete = (side: Side) => editable[side] && graph[side].length > 1
  const canAdd = (side: Side) => editable[side] && graph[side].length < maximumBipartiteSide

  useLayoutEffect(() => {
    const target = pendingFocus.current
    pendingFocus.current = null
    if (!target) return
    const control = target === 'delete' ? deleteButton.current : Array.from(plot.current?.querySelectorAll('button') ?? [])
      .find(button => button.dataset.side === target.side && button.dataset.vertex === target.name)
    if (!control) return
    control.focus({ preventScroll: true })
    const bounds = control.getBoundingClientRect()
    const hit = document.elementFromPoint(bounds.left + bounds.width / 2, bounds.top + bounds.height / 2)
    if (!control.contains(hit) || bounds.top < 0 || bounds.bottom > window.innerHeight) {
      control.scrollIntoView({ block: 'end', inline: 'nearest' })
    }
  }, [graph])

  return <div className={styles.board} role="group"
    aria-label={operation === 'subset' ? 'Hall-részhalmaz az ábrán' : operation === 'delete' ? 'Csúcsok törlése a gráfon' : 'Élek rajzolása'}
    onKeyDown={event => {
      if (event.key !== 'Escape' || (!first && operation === 'edges')) return
      if (first && event.target instanceof HTMLElement && !event.target.matches('[aria-pressed]')) {
        secondButton.current?.focus({ preventScroll: true })
      }
      clear()
    }}>
    <div className={styles.sides}><b>Bal oldal</b><b>Jobb oldal</b></div>
    <div ref={plot} className={styles.plot} style={{ height: `${rows * 3.4}rem` }}>
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        {graph.edges.map(edge => <line key={edgeLabel(edge)} x1="20" x2="80"
          y1={y('left', graph.left.indexOf(edge.left))} y2={y('right', graph.right.indexOf(edge.right))}
          data-paired={step?.matching.includes(edge) || undefined}
          data-active={(hall?.subset.includes(edge.left) || step?.active === edge || step?.path?.edges.includes(edge)) || undefined}
          data-editing={editingEdge === edge || undefined}
          vectorEffect="non-scaling-stroke" />)}
      </svg>
      {sides.map(side => graph[side].map((name, index) => {
        const label = `${side === 'left' ? 'Bal' : 'Jobb'} csúcs ${name}`
        const disabled = operation === 'delete' ? !canDelete(side) : operation === 'subset' && side === 'right'
        const pressed = operation === 'subset' ? side === 'left' ? hall?.subset.includes(name) : undefined
          : operation === 'edges' ? (first?.side === side && first.name === name) || (second?.side === side && second.name === name) : undefined
        return <button type="button" className={styles.node} key={side + name}
          ref={second?.side === side && second.name === name ? secondButton : undefined}
          style={{ left: side === 'left' ? '20%' : '80%', top: `${y(side, index)}%` }}
          aria-label={operation === 'delete' ? `${label} törlése` : label} aria-pressed={pressed} aria-disabled={disabled || undefined}
          tabIndex={operation === 'subset' && side === 'right' ? -1 : undefined}
          data-side={side} data-vertex={name} data-delete={operation === 'delete' && !disabled || undefined}
          data-highlight={(side === 'left' ? hall?.subset : hall?.neighbors)?.includes(name) || undefined}
          onClick={() => {
            if (disabled) return
            if (operation === 'delete') pendingFocus.current = 'delete'
            choose({ side, name })
          }}>{name}</button>
      }))}
    </div>
    <div className={styles.vertexActions} role="group" aria-label="Gráf és részhalmaz műveletei">
      {sides.map(side => <button key={side} type="button" className="button" aria-disabled={!canAdd(side)} onClick={() => {
        if (!canAdd(side)) return
        const name = add(side)
        if (name) pendingFocus.current = { side, name }
      }}>Új {side === 'left' ? 'bal' : 'jobb'} csúcs</button>)}
      <button ref={deleteButton} type="button" className="button" aria-pressed={operation === 'delete'}
        aria-disabled={!sides.some(canDelete)} onClick={() => {
          if (sides.some(canDelete)) toggleOperation('delete')
        }}>Csúcs törlése</button>
      {hall && <button type="button" className="button" aria-pressed={operation === 'subset'} onClick={() => {
        toggleOperation('subset')
        if (operation !== 'subset') plot.current?.querySelector<HTMLButtonElement>('button[data-side="left"]')?.focus()
      }}>X kijelölése az ábrán</button>}
    </div>
    <div className={styles.boardFeedback}>
      <p role="status" aria-label="Élszerkesztés">{status}</p>
      {sides.some(side => !editable[side]) && <p>A módosított névlistát a „Gráf szerkesztése” panelen alkalmazhatod.</p>}
      {sides.some(side => graph[side].length === maximumBipartiteSide) && <p>Oldalanként legfeljebb {maximumBipartiteSide} csúcs lehet.</p>}
      {operation === 'delete' && sides.some(side => graph[side].length === 1) && <p>Mindkét oldalon legalább egy csúcsnak meg kell maradnia.</p>}
      {editingEdge && <button className="button" type="button" onClick={event => {
        if (document.activeElement === event.currentTarget) secondButton.current?.focus({ preventScroll: true })
        remove(editingEdge)
      }}>Él törlése</button>}
    </div>
  </div>
}

export function BipartiteLab() {
  const id = useId()
  const [graph, setGraph] = useState(SAMPLE_BIPARTITE_GRAPH)
  const [draft, setDraft] = useState({ left: graph.left.join(' '), right: graph.right.join(' ') })
  const [error, setError] = useState<{ side: Side; message: string }>()
  const [editorStatus, setEditorStatus] = useState('')
  const [first, setFirst] = useState<Endpoint>()
  const [second, setSecond] = useState<Endpoint>()
  const [operation, setOperation] = useState<BoardOperation>('edges')
  const [mode, setMode] = useState<'matching' | 'hall'>('matching')
  const [index, setIndex] = useState(0)
  const [selected, setSelected] = useState<string[]>([])
  const [checked, setChecked] = useState<'pass' | 'fail'>()
  const editable = { left: draft.left === graph.left.join(' '), right: draft.right === graph.right.join(' ') }
  const steps = useMemo(() => matchingTrace(graph), [graph])
  const step = steps[index]
  const previous = steps[Math.max(0, index - 1)].matching
  const added = step.matching.filter(edge => !previous.some(other => other.left === edge.left && other.right === edge.right))
  const removed = previous.filter(edge => !step.matching.some(other => other.left === edge.left && other.right === edge.right))
  const hall = hallSubset(graph, selected)
  const editingEdge = first && second ? graph.edges.find(edge =>
    edge.left === (first.side === 'left' ? first.name : second.name) &&
    edge.right === (first.side === 'right' ? first.name : second.name)) : undefined
  const matchingText = step.matching.map(edgeLabel).join(', ') || 'üres'
  const queueText = step.queue.map(({ name, side }) => `${name} (${side === 'left' ? 'bal' : 'jobb'})`).join(', ') || 'üres'
  const pathText = step.path?.vertices.map(({ name, side }) => {
    const otherSide = side === 'left' ? graph.right : graph.left
    return otherSide.includes(name) ? `${name} (${side === 'left' ? 'bal' : 'jobb'})` : name
  }).join(' → ')

  function clearSelection() {
    setFirst(undefined)
    setSecond(undefined)
    setEditorStatus('')
    setOperation('edges')
  }

  function applyGraph(next: BipartiteGraph) {
    clearSelection()
    setGraph(next)
    setIndex(0)
    setSelected(current => current.filter(name => next.left.includes(name)))
    setChecked(undefined)
  }

  function changeEdge(left: string, right: string) {
    const edge = graph.edges.find(item => item.left === left && item.right === right)
    applyGraph({ ...graph, edges: edge ? graph.edges.filter(item => item !== edge) : [...graph.edges, { left, right }] })
    setEditorStatus(`${edge ? 'Törölve' : 'Hozzáadva'}: ${left}–${right}. A keresés kezdőállapotban van.`)
  }

  function addVertex(side: Side) {
    const available = side === 'left' ? 'abcdefghijklmnopqrstuvwxyz' : '123456789'
    const name = Array.from(available).find(value => !graph[side].includes(value))
    if (!editable[side] || graph[side].length >= maximumBipartiteSide || !name) return
    const vertices = [...graph[side], name]
    applyGraph({ ...graph, [side]: vertices })
    setDraft(current => ({ ...current, [side]: vertices.join(' ') }))
    setEditorStatus(`${side === 'left' ? 'Bal' : 'Jobb'} csúcs hozzáadva: ${name}.`)
    return name
  }

  function deleteVertex({ side, name }: Endpoint) {
    if (!editable[side] || graph[side].length <= 1) return
    const vertices = graph[side].filter(value => value !== name)
    const edges = graph.edges.filter(edge => edge[side] !== name)
    applyGraph({ ...graph, [side]: vertices, edges })
    setDraft(current => ({ ...current, [side]: vertices.join(' ') }))
    const removed = graph.edges.length - edges.length
    setEditorStatus(`${side === 'left' ? 'Bal' : 'Jobb'} csúcs törölve: ${name}.${removed ? ` Kapcsolódó élek törölve: ${removed}.` : ''}`)
  }

  function toggleSubset(name: string) {
    setSelected(current => current.includes(name) ? current.filter(item => item !== name) : [...current, name])
    setChecked(undefined)
  }

  function choose(endpoint: Endpoint) {
    if (operation === 'delete') {
      deleteVertex(endpoint)
      return
    }
    if (operation === 'subset') {
      if (endpoint.side === 'left') toggleSubset(endpoint.name)
      return
    }
    const active = [first, second].some(item => item?.side === endpoint.side && item.name === endpoint.name)
    if (active) {
      clearSelection()
      return
    }
    if (!first || second || first.side === endpoint.side) {
      setFirst(endpoint)
      setSecond(undefined)
      setEditorStatus(`Első végpont: ${endpoint.name} (${endpoint.side === 'left' ? 'bal' : 'jobb'}). Válassz a másik oldalról.`)
      return
    }
    const left = first.side === 'left' ? first.name : endpoint.name
    const right = first.side === 'right' ? first.name : endpoint.name
    const exists = graph.edges.some(edge => edge.left === left && edge.right === right)
    if (exists) {
      setSecond(endpoint)
      setEditorStatus(`Kijelölt él: ${left}–${right}.`)
    } else changeEdge(left, right)
  }

  const diagram = <BipartiteDiagram graph={graph} step={mode === 'matching' ? step : undefined}
    hall={mode === 'hall' ? hall : undefined} first={first} second={second} editingEdge={editingEdge}
    status={operation === 'delete' ? 'Válassz egy csúcsot a csúcs és a kapcsolódó élek törléséhez.' :
      operation === 'subset' ? 'Válaszd ki az X részhalmaz bal oldali csúcsait.' : editorStatus}
    operation={operation} editable={editable} choose={choose} clear={clearSelection} remove={edge => changeEdge(edge.left, edge.right)}
    add={addVertex} toggleOperation={next => {
      clearSelection()
      setOperation(operation === next ? 'edges' : next)
    }} />

  function applyVertices(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    let side: Side = 'left'
    try {
      const left = readVertexNames(draft.left)
      side = 'right'
      const right = readVertexNames(draft.right)
      const edges = graph.edges.filter(edge => left.includes(edge.left) && right.includes(edge.right))
      applyGraph({ left, right, edges })
      setDraft({ left: left.join(' '), right: right.join(' ') })
      setError(undefined)
      setEditorStatus('A csúcsok frissültek.')
    } catch (reason) {
      setError({ side, message: reason instanceof Error ? reason.message : 'Érvénytelen csúcsnév.' })
    }
  }

  return <section className={`lab ${base.lab} ${graphStyles.lab} ${styles.lab}`} aria-labelledby={`${id}-heading`}>
    <h3 id={`${id}-heading`}>Párosítás és Hall-feltétel</h3>
    <p>A gráf élei a bal és a jobb oldal között futnak. A módváltóval ugyanazon a gráfon dolgozhatsz.</p>
    <div className={graphStyles.actions}>
      <label>Mód <select className={`${base.startSelect} ${graphStyles.modeSelect}`} value={mode}
        onChange={event => {
          clearSelection()
          setMode(event.target.value === 'hall' ? 'hall' : 'matching')
        }}>
        <option value="matching">Javítóút keresése</option>
        <option value="hall">Hall-feltétel</option>
      </select></label>
    </div>
    <details className={`recap ${styles.editor}`}>
      <summary>Gráf szerkesztése</summary>
      <form className={graphStyles.editor} onSubmit={applyVertices}>
        {sides.map(side => <div key={side}>
          <label htmlFor={`${id}-${side}`}>{side === 'left' ? 'Bal oldali csúcsok' : 'Jobb oldali csúcsok'}</label>
          <input id={`${id}-${side}`} maxLength={70} value={draft[side]} spellCheck={false}
            aria-invalid={error?.side === side || undefined}
            aria-describedby={`${id}-format${error?.side === side ? ` ${id}-error` : ''}`}
            onChange={event => {
              setDraft({ ...draft, [side]: event.target.value })
              clearSelection()
              if (error?.side === side) setError(undefined)
            }} />
        </div>)}
        <p id={`${id}-format`} className={graphStyles.help}>Oldalanként 1–{maximumBipartiteSide} név, szóközzel elválasztva. Az éleket az ábrán vagy az éltáblában szerkesztheted.</p>
        <div className={graphStyles.actions}>
          <button type="submit" className="button">Csúcsok alkalmazása</button>
          <button type="button" className="button" onClick={() => {
            applyGraph(SAMPLE_BIPARTITE_GRAPH)
            setSelected([])
            setDraft({ left: SAMPLE_BIPARTITE_GRAPH.left.join(' '), right: SAMPLE_BIPARTITE_GRAPH.right.join(' ') })
            setError(undefined)
            setEditorStatus('A mintagráf visszaállt.')
          }}>Mintagráf visszaállítása</button>
        </div>

        {error && <p id={`${id}-error`} className={graphStyles.feedback} role="alert">{error.message}</p>}
      </form>
      <p>Jelöld be azokat a csúcspárokat, amelyek között legyen él. Az élek módosítása újraindítja a keresést.</p>
      {graph.right.length > 4 && <p className={styles.matrixHint}>A teljes éltáblához görgess oldalra a táblázatban.</p>}
      <div className={`${graphStyles.table} ${styles.matrix}`} tabIndex={0} role="region" aria-label="Élek szerkesztése">
        <table>
          <caption>Éltábla · bal × jobb oldal</caption>
          <thead><tr><th scope="col">Bal</th>{graph.right.map(right => <th key={right} scope="col">{right}</th>)}</tr></thead>
          <tbody>{graph.left.map(left => <tr key={left}><th scope="row">{left}</th>
            {graph.right.map(right => {
              const edge = graph.edges.find(item => item.left === left && item.right === right)
              return <td key={right}>
                <label className={styles.choice}>
                  <input type="checkbox" checked={Boolean(edge)} aria-label={`${left} – ${right} él`}
                    onChange={() => changeEdge(left, right)} />
                </label>
              </td>
            })}
          </tr>)}</tbody>
        </table>
      </div>
    </details>
    <p>Él szerkesztéséhez válassz egy-egy csúcsot a gráf két oldaláról.</p>
    {mode === 'matching' ? <>
      <GraphTraceControls index={index} last={steps.length - 1} onMove={setIndex} />
      <LabStep visual={<>{diagram}{added.length > 0 && <p><b>Párba került</b> · {added.map(edgeLabel).join(', ')}</p>}
        {removed.length > 0 && <p><b>Felbontott pár</b> · {removed.map(edgeLabel).join(', ')}</p>}</>} title={step.title} progress={{ index, last: steps.length - 1 }}
        next={steps[index + 1]?.title} label="Keresés állapota">
        <p>{step.explanation}</p>
        <span className="sr-only">Párosítás: {matchingText}. Sor: {queueText}. {pathText && `Javítóút: ${pathText}.`}</span>
      </LabStep>
    </> : <>
      <fieldset className={styles.subset}>
        <legend>X részhalmaz · jelöld be a bal oldali csúcsokat</legend>
        <div className={graphStyles.actions}>{graph.left.map(name => <label key={name}>
          <input type="checkbox" checked={selected.includes(name)} onChange={() => toggleSubset(name)} />{name}
        </label>)}</div>
      </fieldset>
      <button className="button primary" type="button" onClick={() => {
        const witness = hallWitness(graph)
        if (witness) setSelected(witness)
        setChecked(witness ? 'fail' : 'pass')
      }}>Minden részhalmaz ellenőrzése</button>
      <div className={graphStyles.feedback} role="status" aria-label="Hall-ellenőrzés">
        <strong>X = {setLabel(hall.subset)} · N(X) = {setLabel(hall.neighbors)}</strong>
        <p>{hall.satisfied
          ? `|N(X)| = ${hall.neighbors.length} ≥ ${hall.subset.length} = |X|. Erre a részhalmazra teljesül a feltétel.`
          : `|N(X)| = ${hall.neighbors.length} < ${hall.subset.length} = |X|. Ez a részhalmaz ellenpélda.`}</p>
        {checked && <p>{checked === 'pass'
          ? 'Minden bal oldali részhalmazra teljesül a Hall-feltétel. Létezik a bal oldalt lefedő párosítás.'
          : 'A fenti ellenpélda miatt nincs a teljes bal oldalt lefedő párosítás.'}</p>}
      </div>
    </>}
    <div className={graphStyles.layout}>
      {mode === 'hall' && diagram}
      {mode === 'matching' ? <dl className={styles.metrics}>
        <dt>Párosítás ({step.matching.length} él)</dt><dd>{matchingText}</dd>
        <dt>Sor (elejétől)</dt><dd>{queueText}</dd>
        <dt>Javítóút</dt><dd>{pathText ?? '—'}</dd>
        <dt>Az ábra jelölései</dt><dd>A párosított él vastag, folytonos vonal. A szaggatott vonal a vizsgált, párosításon kívüli élt jelöli.</dd>
      </dl> : <p>A kijelölt bal oldali csúcsok összes jobb oldali szomszédja bekerül N(X)-be. A közös szomszéd csak egyszer számít.</p>}
    </div>
  </section>
}
