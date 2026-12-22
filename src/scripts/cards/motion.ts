// How a card moves: turning, dragging, the flight to its pile and the deal. Values the reader can
// interrupt run on springs in one animation frame loop; one-way moves use the Web Animations API.

export type Side = 'known' | 'unknown'
/** Where a card was let go, and how fast (px/ms); the speed is missing when a button or key answered. */
export type Pose = { x: number; y: number; tilt: number; speed?: number }
type Spring = { value: number; velocity: number; target: number; stiffness: number; damping: number }
type Drag = {
  startX: number; startY: number; baseX: number; baseY: number
  lastX: number; lastTime: number; speed: number
  leverage: 1 | -1; turnDirection: 1 | -1; moved: boolean
}
type Options = {
  table: HTMLElement
  sides: Record<Side, HTMLElement>
  isPlaying: () => boolean
  cardBelow: () => HTMLElement | undefined
  onTurn: (faceDown: boolean, direction: number) => void
  onThrow: (side: Side, speed: number) => void
}

const ANSWER_DISTANCE = 130
const FLICK_DISTANCE = 36
const FLICK_SPEED = .55
const FLICK_PAUSE = 80 // ms; whoever holds the card still this long is not throwing it
const DRAG_THRESHOLD = 6
const SPRING_OUT = 'cubic-bezier(.22, 1.12, .32, 1)'
const EASE_OUT = 'cubic-bezier(.23, 1, .32, 1)'

const reducedMotionQuery = matchMedia('(prefers-reduced-motion: reduce)')
export const reducedMotion = () => reducedMotionQuery.matches
export const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))

const spring = (stiffness: number, damping: number): Spring => ({ value: 0, velocity: 0, target: 0, stiffness, damping })
function advance(s: Spring, seconds: number) {
  const steps = Math.ceil(seconds / .004)
  const step = seconds / steps
  for (let i = 0; i < steps; i++) {
    s.velocity += (-s.stiffness * (s.value - s.target) - s.damping * s.velocity) * step
    s.value += s.velocity * step
  }
}

export function createCardMotion({ table, sides, isPlaying, cardBelow, onTurn, onThrow }: Options) {
  const newSprings = () => ({
    x: spring(210, 21), y: spring(210, 21), tilt: spring(170, 15), turn: spring(125, 18.4), leanX: spring(150, 17), leanY: spring(150, 17),
  })
  let springs = newSprings()
  let card: HTMLElement | null = null
  let drag: Drag | null = null
  let faceDown = false
  let frame = 0
  let lastFrame = 0

  function draw() {
    if (!card) return
    const { x, y, tilt, turn, leanX, leanY } = springs
    const angle = turn.value * Math.PI / 180
    const edgeOn = Math.abs(Math.sin(angle))
    const pull = clamp(x.value / 150, -1, 1)
    const part = (selector: string) => card!.querySelector<HTMLElement>(selector)!.style
    part('.card-mover').transform = `translate3d(${x.value}px, ${y.value - edgeOn * 12}px, 0) rotate(${tilt.value}deg)`
    part('.card-tilt').transform = `translateZ(${edgeOn * 40}px) rotateX(${leanX.value + edgeOn * 5}deg) rotateY(${leanY.value}deg)`
    part('.card-turn').transform = `translateZ(-7px) rotateY(${turn.value}deg)`
    part('.card-shadow').opacity = String(.5 - edgeOn * .2)
    part('.card-shadow').transform = `translateY(${10 + edgeOn * 30}px) scaleX(${Math.max(.12, Math.abs(Math.cos(angle)))})`

    const turning = edgeOn > .02
    const set = (name: string, value: number) => card!.style.setProperty(name, String(value))
    set('--dim', edgeOn * .34)
    set('--glare', turning ? Math.min(1, edgeOn * 1.6) : Math.min(.55, (Math.abs(leanX.value) + Math.abs(leanY.value)) / 16))
    set('--glare-x', turning ? (((turn.value % 180) + 180) % 180) / 180 : .5 + leanY.value / 16)
    set('--shift-x', leanY.value / 8)
    set('--shift-y', -leanX.value / 6)
    card.classList.toggle('committed', Math.abs(x.value) > ANSWER_DISTANCE)

    // The next card rises as the top one is pulled away.
    const below = cardBelow()
    if (below) {
      const covered = 1 - Math.abs(pull) * .7
      below.classList.toggle('rising', pull !== 0)
      below.style.transform = pull ? `translateY(${13 * covered}px) scale(${1 - .045 * covered})` : ''
    }
    for (const element of [card, sides.known, sides.unknown]) setPull(element, pull)
  }

  function tick(now: number) {
    const seconds = Math.min(.034, (now - lastFrame) / 1000 || .016)
    lastFrame = now
    let moving = drag !== null
    for (const [name, s] of Object.entries(springs)) {
      if (drag?.moved && (name === 'x' || name === 'y')) continue
      advance(s, seconds)
      if (Math.abs(s.value - s.target) < .02 && Math.abs(s.velocity) < .05) { s.value = s.target; s.velocity = 0 } else moving = true
    }
    draw()
    frame = moving ? requestAnimationFrame(tick) : 0
  }
  function settle() {
    if (reducedMotion()) {
      if (!drag) for (const s of Object.values(springs)) { s.value = s.target; s.velocity = 0 }
      draw()
    } else if (!frame) {
      lastFrame = performance.now()
      frame = requestAnimationFrame(tick)
    }
  }
  function lean(x: number, y: number) { springs.leanX.target = x; springs.leanY.target = y }

  function turn(direction = 1) {
    if (!card || !isPlaying()) return
    faceDown = !faceDown
    springs.turn.target += direction * 180
    springs.turn.velocity += direction * 340
    lean(0, 0)
    card.querySelector('.back')!.setAttribute('aria-hidden', String(!faceDown))
    card.querySelector('.front')!.setAttribute('aria-hidden', String(faceDown))
    onTurn(faceDown, direction)
    settle()
  }

  function listen(el: HTMLElement) {
    el.addEventListener('pointerdown', event => {
      if (el !== card || !isPlaying() || event.button) return
      el.setPointerCapture(event.pointerId)
      const box = el.getBoundingClientRect()
      drag = {
        startX: event.clientX, startY: event.clientY, baseX: springs.x.value, baseY: springs.y.value,
        lastX: event.clientX, lastTime: event.timeStamp, speed: 0, moved: false,
        // Held by its upper part the card swings one way, by its lower part the other.
        leverage: (event.clientY - box.top) / box.height < .62 ? 1 : -1,
        turnDirection: (event.clientX - box.left) / box.width < .5 ? -1 : 1,
      }
    })
    el.addEventListener('pointermove', event => {
      if (el !== card) return
      if (!drag) {
        if (event.pointerType !== 'mouse' || faceDown || reducedMotion()) return
        const box = el.getBoundingClientRect()
        const fromCentre = (position: number, start: number, size: number) => clamp((position - start) / size - .5, -.5, .5)
        lean(-fromCentre(event.clientY, box.top, box.height) * 11, fromCentre(event.clientX, box.left, box.width) * 15)
        settle()
        return
      }
      const dx = event.clientX - drag.startX
      if (!drag.moved && Math.abs(dx) < DRAG_THRESHOLD) return
      drag.moved = true
      drag.speed = drag.speed * .6 + (event.clientX - drag.lastX) / Math.max(1, event.timeStamp - drag.lastTime) * .4
      drag.lastX = event.clientX
      drag.lastTime = event.timeStamp
      springs.x.value = drag.baseX + dx
      springs.y.value = drag.baseY + (event.clientY - drag.startY) * .45
      springs.x.target = springs.y.target = 0
      springs.tilt.target = springs.x.value / 26 * drag.leverage
      lean(0, clamp(drag.speed * 9, -16, 16))
      settle()
    })
    const release = (cancelled: boolean, time: number) => {
      if (!drag || el !== card) return
      const { moved, turnDirection } = drag
      const speed = time - drag.lastTime > FLICK_PAUSE ? 0 : drag.speed
      drag = null
      if (!moved) { if (!cancelled) turn(turnDirection); return }
      const x = springs.x.value
      const flicked = Math.abs(x) > FLICK_DISTANCE && Math.abs(speed) > FLICK_SPEED && Math.sign(speed) === Math.sign(x)
      if (!cancelled && (Math.abs(x) > ANSWER_DISTANCE || flicked)) { onThrow(x > 0 ? 'known' : 'unknown', speed); return }
      springs.x.velocity = speed * 1000
      springs.tilt.target = 0
      lean(0, 0)
      settle()
    }
    el.addEventListener('pointerup', event => release(false, event.timeStamp))
    el.addEventListener('pointercancel', event => release(true, event.timeStamp))
    el.addEventListener('pointerleave', () => { if (!drag && el === card) { lean(0, 0); settle() } })
  }

  /** Hands the controls to another card, face up. */
  function activate(next: HTMLElement) {
    if (card === next) return
    card = next
    faceDown = false
    drag = null
    springs = newSprings()
    draw()
    listen(next)
  }
  /** Lets go of the current card, so that it can fly away while the next one is in play. */
  function release(): Pose {
    cancelAnimationFrame(frame)
    frame = 0
    card = null
    drag = null
    for (const side of Object.values(sides)) setPull(side, 0)
    return { x: springs.x.value, y: springs.y.value, tilt: springs.tilt.value }
  }

  /** Centre of a pile relative to the table, or a point off the screen where piles are not shown. */
  function pilePlace(side: Side) {
    const pile = sides[side].querySelector('.pile')!.getBoundingClientRect()
    const box = table.getBoundingClientRect()
    if (!pile.width) return { x: (side === 'known' ? 1 : -1) * (innerWidth * .6 + box.width * .6), y: -30, scale: .9 }
    return { x: pile.left + pile.width / 2 - box.left - box.width / 2, y: pile.top + pile.height / 2 - box.top - box.height / 2, scale: pile.width / box.width }
  }

  /** One arc to the pile: it starts with the speed of the throw, or with a small wind-up after a button. */
  function fly(el: HTMLElement, side: Side, { x, y, tilt, speed }: Pose): Promise<unknown> {
    const target = pilePlace(side)
    const direction = side === 'known' ? 1 : -1
    const duration = speed === undefined ? 470 : 400
    const pulled = clamp(x * direction / 150, 0, 1)
    el.animate([{ [`--${side}`]: pulled }, { [`--${side}`]: 1 }], { duration: Math.max(40, 150 * (1 - pulled)), fill: 'forwards' })

    const bendX = speed === undefined ? x - direction * 150 : x + clamp(speed, -2.5, 2.5) * duration / 3
    const bendY = Math.min(y, target.y) - 50
    const frames = Array.from({ length: 29 }, (_, i) => {
      const t = i / 28
      const u = speed === undefined ? t * t * (3 - 2 * t) : 1 - (1 - t) ** 1.5
      const rest = 1 - u
      const landing = clamp((t - .84) / .16, 0, 1)
      const alongCurve = (from: number, bend: number, to: number) => rest * rest * from + 2 * u * rest * bend + u * u * to
      const turned = tilt * rest + direction * (3 * u + 9 * Math.sin(Math.PI * u))
      const scale = (1 + (target.scale * 1.22 - 1) * u) * (1 - landing * .18)
      return { transform: `translate3d(${alongCurve(x, bendX, target.x)}px, ${alongCurve(y, bendY, target.y)}px, 0) rotate(${turned}deg) scale(${scale})` }
    })
    return el.querySelector('.card-mover')!.animate(frames, { duration, fill: 'forwards' }).finished
  }

  /** Brings an answered card back from its pile. */
  function returnFrom(side: Side, el: HTMLElement) {
    if (reducedMotion()) return
    const from = pilePlace(side)
    const origin = { transformOrigin: '50% 50%' }
    el.animate([
      { translate: `${from.x}px ${from.y}px`, scale: from.scale, rotate: side === 'known' ? '12deg' : '-12deg', ...origin },
      { translate: '0 0', scale: 1, rotate: '0deg', ...origin },
    ], { duration: 480, easing: SPRING_OUT })
    el.animate([{ [`--${side}`]: 1 }, { [`--${side}`]: 0 }], { duration: 380 })
  }

  /** Deals the first cards from the chosen deck, or from below the screen. */
  function deal(cards: HTMLElement[], from?: DOMRect) {
    if (reducedMotion()) return
    const box = table.getBoundingClientRect()
    const x = from ? from.left + from.width / 2 - box.left - box.width / 2 : 0
    const y = from ? from.bottom - box.bottom : innerHeight - box.top
    const scale = from ? from.width / box.width : .92
    cards.forEach((el, i) => el.animate(
      [{ translate: `${x}px ${y}px`, scale, rotate: `${[0, 3, -3][i]}deg` }, { translate: '0 0', scale: 1, rotate: '0deg' }],
      { duration: 520, delay: i * 55, fill: 'backwards', easing: SPRING_OUT }))
  }

  return { activate, release, turn, fly, returnFrom, deal }
}

function setPull(element: HTMLElement, pull: number) {
  element.style.setProperty('--known', String(Math.max(0, pull)))
  element.style.setProperty('--unknown', String(Math.max(0, -pull)))
}

/** Staggered entrance; `offset` is where each element comes from. */
export function enter(elements: { element: Element; offset: string }[], { duration = 280, delay = 0, stagger = 45 } = {}) {
  if (reducedMotion()) return
  elements.forEach(({ element, offset }, i) => element.animate(
    [{ opacity: 0, translate: offset }, { opacity: 1, translate: '0 0' }],
    { duration, delay: delay + i * stagger, fill: 'backwards', easing: EASE_OUT }))
}
