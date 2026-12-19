import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { PixelIcon } from './pixel-icon'
import styles from './graph-degree-lab.module.css'
import panel from './graph-algorithm-lab.module.css'
import trace from './lab-history.module.css'

// Default pause between automatically played steps that carry a sentence of explanation.
export const traceStepDelay = 2200

// Arrow, Home and End keys on a playback button move through the trace, like the shared controls.
export function traceKeyDestination(event: KeyboardEvent<HTMLElement>, index: number, last: number) {
  if (!(event.target instanceof HTMLButtonElement) || event.altKey || event.ctrlKey
    || event.metaKey || event.shiftKey || event.defaultPrevented) return undefined
  const destinations: Record<string, number> = { ArrowLeft: index - 1, ArrowRight: index + 1, Home: 0, End: last }
  return Object.hasOwn(destinations, event.key) ? destinations[event.key] : undefined
}

// Content that opens above the controls when a step changes the layout (a revealed prediction, say)
// would push them away. When layoutKey changes and the controls were on screen, scroll by the same
// amount so they stay where the reader saw them. Offsets are measured from the lab's top, so content
// opening elsewhere on the page does not count. A change made from inside the lab but outside the
// controls (checking a prediction, switching mode) keeps the reader's place instead.
export function useStableControls<T extends HTMLElement>(layoutKey: string) {
  const controls = useRef<T>(null)
  const layout = useRef<{ offset: number; key: string } | null>(null)
  useLayoutEffect(() => {
    const element = controls.current
    if (!element) {
      layout.current = null
      return
    }
    const lab = element.closest('section')
    const top = element.getBoundingClientRect().top
    const offset = top - (lab?.getBoundingClientRect().top ?? 0)
    const previous = layout.current
    layout.current = { offset, key: layoutKey }
    if (!previous || previous.key === layoutKey) return
    const focus = document.activeElement
    if (focus && lab?.contains(focus) && !element.contains(focus)) return
    const shift = offset - previous.offset
    if (top - shift >= 0 && top - shift < window.innerHeight) window.scrollBy({ top: shift, behavior: 'instant' })
  })
  return controls
}

export function useTracePlayback(index: number, last: number, setIndex: (index: number) => void, delay = 1100) {
  const [playing, setPlaying] = useState(false)
  const [speed, setSpeed] = useState(1)
  const running = playing && index < last

  useEffect(() => {
    if (!running) return
    function pauseWhenHidden() {
      if (document.hidden) setPlaying(false)
    }
    document.addEventListener('visibilitychange', pauseWhenHidden)
    const timer = window.setTimeout(() => {
      if (document.hidden) return setPlaying(false)
      setIndex(index + 1)
      if (index + 1 === last) setPlaying(false)
    }, delay / speed)
    return () => {
      window.clearTimeout(timer)
      document.removeEventListener('visibilitychange', pauseWhenHidden)
    }
  }, [index, last, running, speed, setIndex, delay])

  function move(next: number) {
    setPlaying(false)
    setIndex(next)
  }

  const speedControl = <label className={panel.speed}>Lejátszási sebesség
    <select className={styles.startSelect} value={speed} onChange={event => setSpeed(Number(event.target.value))}>
      <option value="0.5">0,5×</option><option value="1">1×</option><option value="2">2×</option>
    </select>
  </label>
  function toggle() {
    if (last < 1) return
    if (index === last) setIndex(0)
    setPlaying(!running)
  }
  return { move, running, setPlaying, speedControl, toggle,
    controls: { index, last, onMove: move, playing: running, onPlayback: toggle, replayable: true } }
}

export function LabHistory({ index, describe, onMove, onPause }: {
  index: number
  describe: (step: number) => string
  onMove: (step: number) => void
  onPause?: () => void
}) {
  const disclosure = useRef<HTMLDetailsElement>(null)
  const returning = useRef(false)
  const recent = Array.from({ length: Math.min(index, 5) }, (_, i) => index - i - 1)

  // The chosen row disappears on rewind. Restore focus after the new frame has rendered.
  useLayoutEffect(() => {
    if (!returning.current || !disclosure.current) return
    returning.current = false
    disclosure.current.open = false
    const summary = disclosure.current.querySelector('summary')!
    summary.focus({ preventScroll: true })
    summary.scrollIntoView({ block: 'end', behavior: 'instant' })
  }, [index])

  return <details ref={disclosure} className={`recap ${trace.history}`}>
    <summary onClick={() => { if (!disclosure.current?.open) onPause?.() }}>
      Előzmények · <span>{index === 0 ? 'kezdőállapot' : `${index}. lépés`}</span>
    </summary>
    {index === 0 ? <p>Az első lépés után innen térhetsz vissza a kezdőállapothoz.</p> : <>
      <p>{index > 5 ? 'Az előző öt állapotból választhatsz.' : 'Honnan folytatod a futást?'}</p>
      <ol reversed start={index - 1} aria-label="Korábbi állapotok">
        {recent.map(step => <li key={step}>
          <button type="button" onFocus={onPause} onClick={() => {
            returning.current = true
            onMove(step)
          }}>
            <strong><PixelIcon name="back" size={16} />{step === 0 ? 'Kezdőállapot' : `${step}. lépés`}</strong>
            <span>{describe(step)}</span>
          </button>
        </li>)}
      </ol>
    </>}
  </details>
}

type TraceProps = {
  index: number
  last: number
  onMove: (index: number) => void
  onReset?: () => void
  onPlayback?: () => void
  playing?: boolean
  replayable?: boolean
  resetLabel?: string
  allowSeek?: boolean
  workspace?: { visual: ReactNode; status: ReactNode; speed?: ReactNode }
}

export function GraphTraceControls(props: TraceProps) {
  if (props.onPlayback || props.last < 2) return <TraceView {...props} />
  return <TimedTrace {...props} />
}

function TimedTrace(props: TraceProps) {
  const { controls, running, setPlaying } = useTracePlayback(props.index, props.last, props.onMove, traceStepDelay)
  const group = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!running) return
    const lab = group.current?.closest('section')
    const disclosure = group.current?.closest('details')
    function interrupt(event: Event) {
      if (event.target instanceof Element && !group.current?.contains(event.target)
        && event.target.closest('button,input,select,summary,label,[role="button"]')) setPlaying(false)
    }
    function stop() { setPlaying(false) }
    lab?.addEventListener('click', interrupt, true)
    lab?.addEventListener('input', interrupt, true)
    disclosure?.addEventListener('toggle', stop)
    return () => {
      lab?.removeEventListener('click', interrupt, true)
      lab?.removeEventListener('input', interrupt, true)
      disclosure?.removeEventListener('toggle', stop)
    }
  }, [running, setPlaying])
  const reset = props.onReset
  return <TraceView {...props} {...controls} group={group}
    onReset={reset && (() => { setPlaying(false); reset() })} />
}

function TraceView({ index, last, onMove, onReset, onPlayback, playing, replayable, resetLabel = 'Alaphelyzet', allowSeek = true, workspace, group }: TraceProps & {
  group?: React.RefObject<HTMLDivElement | null>
}) {
  const atStart = index === 0
  const finished = index === last
  function handleKey(event: KeyboardEvent<HTMLDivElement>) {
    const next = traceKeyDestination(event, index, last)
    if (next === undefined) return
    event.preventDefault()
    if (event.key === 'Home' && onReset) { onReset(); return }
    if (next >= 0 && next <= last && (next !== index || event.key === 'Home')) onMove(next)
  }

  const replay = replayable && finished && last > 0
  const playLabel = playing ? 'Szünet' : replay ? 'Újrajátszás' : 'Lejátszás'
  const primary = <>
    <button className="button" type="button" aria-label="Előző lépés" aria-keyshortcuts="ArrowLeft" aria-disabled={atStart} onClick={() => !atStart && onMove(index - 1)}>
      <PixelIcon name="back" size={16} /> <span>{workspace || replayable ? 'Előző' : 'Előző lépés'}</span>
    </button>
    <button className={replayable && onPlayback ? 'button' : 'button primary'} type="button" aria-label="Következő lépés" aria-keyshortcuts="ArrowRight" aria-disabled={finished} onClick={() => !finished && onMove(index + 1)}>
      <span>{workspace || replayable ? 'Következő' : 'Következő lépés'}</span> <PixelIcon name="next" size={16} />
    </button>
    {onPlayback && <button className={replayable ? 'button primary' : 'button'} type="button" aria-disabled={finished && !replay} aria-label={playLabel}
      data-playback={replayable ? (replay ? 'replay' : playing ? 'pause' : 'play') : undefined}
      data-frame={replayable ? index : undefined}
      title={workspace ? playLabel : undefined}
      onClick={() => (!finished || replay) && onPlayback()}>
      {replay ? <span aria-hidden="true">↻</span> : playing ? <span className={panel.pause} aria-hidden="true" /> : <PixelIcon name="play" />}
      <span className={workspace ? panel.playLabel : undefined}>{playLabel}</span>
      {replayable && last > 0 && <span aria-hidden="true" className={trace.elapsed} style={{ transform: `scaleX(${index / last})` }} />}
    </button>}
  </>
  const secondary = <>
    <button className="button" type="button" aria-keyshortcuts="End" aria-disabled={finished} onClick={() => !finished && onMove(last)}>
      {!replayable && <PixelIcon name="play" size={16} />} Futtatás a végéig
    </button>
    <button className="button" type="button" aria-keyshortcuts="Home" onClick={onReset ?? (() => onMove(0))}>{resetLabel}</button>
    {allowSeek && last > 1 && <label className={styles.traceSeek}>
      <span>Ugrás lépéshez <strong aria-hidden="true">{index}/{last}</strong></span>
      <input type="range" min={0} max={last} step={1} value={index}
        aria-valuetext={index === 0 ? `Kezdőállapot, 0/${last}. lépés` : `${index}/${last}. lépés`}
        onChange={event => {
          if (workspace) event.currentTarget.focus({ preventScroll: true })
          onMove(event.currentTarget.valueAsNumber)
        }} />
    </label>}
  </>
  return <div ref={group} className={`${styles.traceControls} ${workspace ? panel.workspace : trace.standardControls}`}
    role="group" aria-label="Futtatás vezérlése" onKeyDown={handleKey}>
    {workspace ? <div className={panel.deck}>
      <div className={panel.visual}>{workspace.visual}</div>
      <div className={panel.transport}>{primary}</div>
      {workspace.status}
      <div className={panel.tools}>{secondary}{workspace.speed}</div>
    </div> : <>{primary}{secondary}</>}
  </div>
}

export function GraphTraceStatus({ className, title, progress, children }: {
  className?: string
  title: string
  progress?: { index: number; last: number }
  children?: ReactNode
}) {
  return <div className={className} role="status" aria-atomic="true">
    <strong>{progress && `${progress.index}/${progress.last}. lépés · `}{title}</strong>
    {children}
  </div>
}
