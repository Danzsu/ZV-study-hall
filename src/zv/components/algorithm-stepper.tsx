import { Fragment, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type FormEvent, type KeyboardEvent } from 'react'
import { runStepper, util } from '@/lib/steppers/engine.js'
import { createScene, layoutFrames, sceneMarkup, usedLegend } from '@/lib/steppers/scene.js'
import { GraphTraceControls, useTracePlayback } from './graph-trace-controls'
import './algorithm-stepper.css'

type Params = Record<string, unknown>
export type StepperCase = { name: string; params: Params }
type Frame = {
  scene: { type: string; title?: string; br?: boolean }[]
  line: number | number[] | null
  msg: string
  vars: Record<string, unknown> | null
  stats: Record<string, unknown> | null
}
type Input = {
  key: string
  label: string
  type: 'array' | 'number' | 'text' | 'textarea' | 'select'
  wide?: boolean
  placeholder?: string
  options?: { value: string; label: string }[]
  parse?: (text: string) => unknown
  format?: (value: any) => string
}
export type Stepper = {
  title: string
  intro: string
  code: string[]
  codeTitle?: string
  layout?: 'wide'
  scenarios: StepperCase[]
  inputs?: Input[]
  inputHelp?: string
  validate?: (params: any) => void
  legend?: { s: string; label: string }[]
  notes?: string
  run: (params: any, recorder: any) => void
}

const { num, parseNums } = util as { num: (text: string, label: string) => number; parseNums: (text: string) => number[] }
// Time to read the explanation of a step at normal speed, plus a glance at the drawing.
const readingDelay = (text: string) => Math.min(10000, 900 + 40 * text.replace(/<[^>]+>/g, '').length)
const custom = -1
const noExamples: StepperCase[] = []
const useBrowserLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect
const keyword = /^(eljárás|függvény|ha|különben|amíg|ciklus|minden|vissza|kész|akkor|egyébként|ismételd)(?![\p{L}])/u

function prepare(stepper: Stepper, params: Params) {
  const frames = runStepper(stepper, params) as Frame[]
  return { frames, ...layoutFrames(frames) }
}

function showValue(value: unknown): string {
  if (Array.isArray(value)) return `[${value.join(', ')}]`
  return value === null || value === undefined ? '–' : String(value)
}

function readInput(input: Input, text: string): unknown {
  if (input.parse) return input.parse(text)
  if (input.type === 'number') return num(text, input.label)
  if (input.type !== 'array') return text
  const values = parseNums(text)
  if (!values.length) throw new Error(`${input.label}: adj meg legalább egy elemet.`)
  return values
}

function motionAllowed() {
  return !window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

function Pseudocode({ lines, title, active }: { lines: string[]; title: string; active: number[] }) {
  return <div className="stepper-code">
    <h4>{title}</h4>
    <ol>
      {lines.map((line, i) => {
        const indent = line.length - line.trimStart().length
        const [body, comment] = line.trimStart().split(/(?=▷)/)
        const word = body.match(keyword)?.[0] ?? ''
        return <li key={i} data-active={active.includes(i + 1) || undefined}>
          <span style={{ paddingInlineStart: `${indent * 0.55}em` }}>
            {word && <b>{word}</b>}{body.slice(word.length)}{comment && <i>{comment}</i>}
          </span>
        </li>
      })}
    </ol>
  </div>
}

function Variables({ current, previous }: { current: Frame['vars']; previous: Frame['vars'] }) {
  if (!current || !Object.keys(current).length) return null
  return <div className="stepper-variables">
    <h4>Változók</h4>
    <dl>
      {Object.entries(current).map(([name, value]) => <Fragment key={name}>
        <dt>{name}</dt>
        <dd><span key={showValue(value)} data-changed={(previous && showValue(previous[name]) !== showValue(value)) || undefined}>{showValue(value)}</span></dd>
      </Fragment>)}
    </dl>
  </div>
}

function CustomInput({ stepper, params, onRun }: { stepper: Stepper; params: Params; onRun: (params: Params) => void }) {
  const id = useId()
  const [error, setError] = useState('')

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const fields = new FormData(event.currentTarget)
    try {
      const next = Object.fromEntries(stepper.inputs!.map(input => [input.key, readInput(input, String(fields.get(input.key) ?? ''))]))
      stepper.validate?.(next)
      onRun(next)
      setError('')
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : String(problem))
    }
  }

  return <details className="stepper-custom">
    <summary>Saját bemenet</summary>
    {/* Remounted when another case is chosen, so the fields start from that case. */}
    <form key={JSON.stringify(params)} onSubmit={submit}>
      <div className="stepper-fields">
        {stepper.inputs!.map(input => {
          const value = input.format ? input.format(params[input.key]) : Array.isArray(params[input.key])
            ? (params[input.key] as unknown[]).join(', ') : String(params[input.key] ?? '')
          const field = { id: `${id}-${input.key}`, name: input.key, defaultValue: value }
          return <label key={input.key} htmlFor={field.id} data-wide={input.wide || undefined}>{input.label}
            {input.type === 'select' ? <select {...field}>
              {input.options!.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
            </select> : input.type === 'textarea' ? <textarea {...field} rows={2} placeholder={input.placeholder} />
              : <input {...field} type="text" autoComplete="off" placeholder={input.placeholder} />}
          </label>
        })}
      </div>
      {stepper.inputHelp && <p dangerouslySetInnerHTML={{ __html: stepper.inputHelp }} />}
      <p className="stepper-error" role="alert">{error}</p>
      <button className="button primary" type="submit">Futtatás</button>
    </form>
  </details>
}

/** Steps through one algorithm: cases, drawing, explanation, pseudocode and variables move together. */
export function AlgorithmStepper({ stepper, examples = noExamples }: { stepper: Stepper; examples?: StepperCase[] }) {
  const id = useId()
  const cases = useMemo(() => [...examples, ...stepper.scenarios], [examples, stepper])
  const [selected, setSelected] = useState(0)
  const [params, setParams] = useState(cases[0].params)
  const [index, setIndex] = useState(0)
  const { frames, layouts, boxes } = useMemo(() => prepare(stepper, params), [stepper, params])
  const last = frames.length - 1
  const frame = frames[index]
  const { move, controls, speedControl } = useTracePlayback(index, last, setIndex, readingDelay(frame.msg))

  // The server markup shows the first frame; the live scene replaces it and is patched from then on.
  const [firstFrame] = useState(() => ({ __html: sceneMarkup(frame.scene, layouts[index], boxes) }))
  const host = useRef<HTMLDivElement>(null)
  const scene = useRef<ReturnType<typeof createScene>>(null)
  const shown = useRef<{ frames: Frame[]; index: number }>(null)
  useBrowserLayoutEffect(() => {
    scene.current = createScene(host.current!)
    return () => {
      scene.current?.finish()
      shown.current = null
    }
  }, [])
  useBrowserLayoutEffect(() => {
    const oneStep = shown.current?.frames === frames && Math.abs(shown.current.index - index) === 1
    scene.current!.render(frame.scene, layouts[index], boxes, { animate: oneStep && motionAllowed(), duration: 480 })
    shown.current = { frames, index }
  }, [frame, frames, layouts, boxes, index])

  function choose(next: number, nextParams: Params) {
    prepare(stepper, nextParams) // Throws on an input the algorithm rejects, before anything changes.
    move(0)
    setSelected(next)
    setParams(nextParams)
  }

  // The arrows step from anywhere in the lab, except where a field needs them.
  function handleArrow(event: KeyboardEvent<HTMLElement>) {
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
    if ((event.target as HTMLElement).closest('input, select, textarea')) return
    const next = event.key === 'ArrowRight' ? index + 1 : event.key === 'ArrowLeft' ? index - 1 : undefined
    if (next === undefined) return
    event.preventDefault()
    if (next >= 0 && next <= last) move(next)
  }

  const shownStates = useMemo(() => usedLegend(stepper.legend ?? [], layouts[index]), [stepper, layouts, index])
  const active = frame.line === null ? [] : [frame.line].flat()
  return <section className="lab stepper" aria-labelledby={id} tabIndex={-1} onKeyDown={handleArrow}>
    <h3 id={id}>{stepper.title}</h3>
    <div className="stepper-intro" dangerouslySetInnerHTML={{ __html: stepper.intro }} />
    <div className="stepper-cases" role="group" aria-label="Esetek">
      {cases.map((item, i) => <button key={item.name} type="button" aria-pressed={selected === i}
        onClick={event => {
          choose(i, item.params)
          event.currentTarget.scrollIntoView({ block: 'nearest', inline: 'nearest' })
        }}>{item.name}</button>)}
      {selected === custom && <span>Saját bemenet</span>}
    </div>
    {stepper.inputs && <CustomInput stepper={stepper} params={params} onRun={next => choose(custom, next)} />}
    <div className="stepper-body" data-layout={stepper.layout}>
      <div className="stepper-main">
        <div ref={host} className="stepper-scene" dangerouslySetInnerHTML={firstFrame} />
        {frame.stats && <div className="stepper-stats">
          {Object.entries(frame.stats).map(([name, value]) => <span key={name}>{name}: <b>{showValue(value)}</b></span>)}
        </div>}
        {stepper.legend && <p className="stepper-legend">
          {stepper.legend.map(item => <span key={item.label} className={`chip s-${item.s}`} data-idle={!shownStates.has(item.s) || undefined}>{item.label}</span>)}
        </p>}
        <div className="stepper-dock">
          <div className="stepper-message" role="status" aria-atomic="true" dangerouslySetInnerHTML={{ __html: frame.msg }} />
          <GraphTraceControls {...controls} dock={{ speed: speedControl }} />
        </div>
      </div>
      <div className="stepper-side">
        <Pseudocode lines={stepper.code} title={stepper.codeTitle ?? 'Pszeudokód'} active={active} />
        <Variables current={frame.vars} previous={index > 0 ? frames[index - 1].vars : null} />
      </div>
    </div>
    {stepper.notes && <details className="recap">
      <summary>Megjegyzések, lépésszám</summary>
      <div dangerouslySetInnerHTML={{ __html: stepper.notes }} />
    </details>}
    <noscript><p>A léptetéshez engedélyezni kell a JavaScriptet. A kiinduló állapot és a pszeudokód enélkül is látszik.</p></noscript>
  </section>
}
