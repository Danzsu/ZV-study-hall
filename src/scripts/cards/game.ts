// The memory card round: which card is on top, what has been answered, and what the browser remembers.
import { answeredCount, cardKey, cardsIn, DEFAULT_CHOICE, forgetCards, knownCount, MIXED, parseProgress, pickRound, shuffle, type CardKind, type Choice, type Progress } from '../../lib/card-round'
import { CHECK_COLORS, CROSS_COLORS, sprite } from '../../lib/pixel-sprites'
import { flyCoins, landOnPile, moveAnswerIcon, SPARK_COLORS, sparks, streakBanner } from './effects'
import { createCardMenu } from './menu'
import { createCardMotion, enter, reducedMotion, type Side } from './motion'

type Card = { id: string; freq: number; deck: string; kind: CardKind; template: HTMLTemplateElement; source: Element }
type RoundState = { queue: string[]; answers: Record<string, Side>; streak: number; bestStreak: number; coins: number }
type Answered = { before: RoundState; id: string; side: Side; savedBefore?: Progress[string] }

const STORAGE_KEY = 'zv-cards'
const VISIBLE_CARDS = 3
const PILE_SIZE = 7

const byId = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T
const root = byId('cards')
const views = { decks: document.getElementById('card-decks'), round: byId('card-round'), result: byId('card-result') }
const deckGrid = document.getElementById('deck-grid')
const table = byId('card-table')
const track = byId('round-track')
const coins = byId('coins')
const flipButton = byId<HTMLButtonElement>('card-flip')
const undoButton = byId<HTMLButtonElement>('card-undo')
const sides: Record<Side, HTMLElement> = { known: byId('side-known'), unknown: byId('side-unknown') }
const answerButtons: Record<Side, HTMLButtonElement> = { known: byId<HTMLButtonElement>('answer-known'), unknown: byId<HTMLButtonElement>('answer-unknown') }
const pileOf = (side: Side) => sides[side].querySelector<HTMLElement>('.pile')!

// ---------- Cards and saved progress ----------
const cards = new Map<string, Card>()
for (const template of root.querySelectorAll<HTMLTemplateElement>('template[data-deck]')) {
  const deck = template.dataset.deck!
  const kind = template.dataset.kind as CardKind
  for (const source of template.content.querySelectorAll<HTMLElement>('[data-card]')) {
    const id = cardKey(deck, kind, source.dataset.card!)
    cards.set(id, { id, freq: Number(source.dataset.freq), deck, kind, template, source })
  }
}
const cardsOf = (deck: string, kind: CardKind) => cardsIn([...cards.values()], deck, kind)
function statusOf(deck: string, kind: CardKind) {
  const ids = cardsOf(deck, kind).map(card => card.id)
  const progress = loadProgress()
  return { total: ids.length, known: knownCount(ids, progress), answered: answeredCount(ids, progress) }
}

let memory: Progress = {}
/** Read afresh each time, so that two open tabs do not overwrite each other's answers. */
function loadProgress(): Progress {
  try { memory = parseProgress(localStorage.getItem(STORAGE_KEY)) } catch { /* storage is blocked: remember within the page */ }
  return memory
}
function saveProgress(progress: Progress) {
  memory = progress
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(progress)) } catch { /* see loadProgress */ }
}
function remember(id: string, entry: Progress[string] | undefined) {
  const others = forgetCards([id], loadProgress())
  saveProgress(entry ? { ...others, [id]: entry } : others)
}

// ---------- Views ----------
function show(view: keyof typeof views) {
  for (const [name, element] of Object.entries(views)) if (element) element.hidden = name !== view
  scrollTo(0, 0)
}
const isPlaying = () => !views.round.hidden

function showDecks() {
  clearTable()
  show('decks')
}

// ---------- State of the round ----------
let deckName = MIXED
let choice: Choice = DEFAULT_CHOICE
let roundIds: string[] = []
let state: RoundState = { queue: [], answers: {}, streak: 0, bestStreak: 0, coins: 0 }
let history: Answered[] = []
let onTable: HTMLElement[] = []
let coinsInFlight = 0 // not counted on the display until they land
let moment = 0 // changes when flights still in the air must not count any more

const motion = createCardMotion({
  table, sides, isPlaying,
  cardBelow: () => onTable[1],
  onTurn: turned,
  onThrow: answer,
})

function clearTable() {
  moment++
  coinsInFlight = 0
  for (const leftover of root.querySelectorAll('.card.flying, .spark, .streak-banner')) leftover.remove()
}

function startRound(ids: string[], from?: DOMRect) {
  clearTable()
  roundIds = ids
  state = { queue: [...ids], answers: {}, streak: 0, bestStreak: 0, coins: 0 }
  history = []
  flipButton.classList.add('inviting')
  show('round')
  layOut()
  motion.deal(onTable, from)
  enter([
    { element: root.querySelector('.hud')!, offset: '0 -14px' }, { element: sides.unknown, offset: '-18px 0' },
    { element: sides.known, offset: '18px 0' }, { element: root.querySelector('.flip-bar')!, offset: '0 14px' },
  ], { delay: 140 })
}
function startDeck(deck: string, chosen: Choice, from?: DOMRect) {
  deckName = deck
  choice = chosen
  startRound(pickRound(cardsOf(deck, chosen.kind), loadProgress(), chosen.size), from)
}

// ---------- Drawing ----------
function createCard(id: string): HTMLElement {
  const { deck, kind, template, source } = cards.get(id)!
  const element = document.importNode(source, true) as HTMLElement
  element.dataset.deck = deck
  element.querySelector('.card-subject')!.textContent = template.dataset.title! + (kind === 'method' ? ' – feladatmegoldás' : '')
  element.querySelector('.card-art')!.setAttribute('style', template.dataset.art!)
  return element
}

/** The text shrinks until the content fits the card, whose size is fixed. */
function fitText(card: HTMLElement) {
  const narrow = innerWidth < 760
  const title = card.querySelector<HTMLElement>('.card-title')!
  for (let size = narrow ? 38 : 56; size >= 22; size -= 2) {
    title.style.fontSize = `${size}px`
    if (title.offsetHeight <= size * (narrow ? 2.2 : 1.2) && title.scrollWidth <= title.clientWidth) break
  }
  const content = card.querySelector<HTMLElement>('.card-content')!
  const padding = parseFloat(getComputedStyle(content).paddingLeft) * 2
  const fits = (size: number) => {
    content.style.fontSize = `${size}px`
    const width = content.clientWidth - padding + 1
    return content.scrollHeight <= content.clientHeight
      && [...content.children].every(child => child.scrollWidth <= child.clientWidth && (child as HTMLElement).offsetWidth <= width)
  }
  let low = 9
  let high = innerWidth >= 1080 ? 26 : 22
  if (fits(high)) return
  while (high - low > .25) {
    const middle = (low + high) / 2
    if (fits(middle)) low = middle
    else high = middle
  }
  fits(low)
}

/** Keeps three cards on the table; the top one is in play. */
function fillTable(immediately: boolean) {
  while (onTable.length < VISIBLE_CARDS && state.queue[onTable.length]) {
    const card = createCard(state.queue[onTable.length])
    card.style.setProperty('--depth', String(immediately ? onTable.length : VISIBLE_CARDS))
    if (!immediately) card.style.opacity = '0'
    if (immediately && !onTable.length) card.classList.add('top')
    table.append(card)
    fitText(card)
    onTable.push(card)
    void card.offsetWidth // lets the new card fade in and rise from below
    card.style.opacity = ''
  }
  onTable.forEach((card, i) => {
    card.style.setProperty('--depth', String(i))
    card.style.zIndex = String(5 - i)
    card.classList.toggle('top', i === 0)
  })
  if (onTable[0]) motion.activate(onTable[0])
}
function layOut() {
  for (const card of onTable) card.remove()
  onTable = []
  fillTable(true)
  showStatus()
  showPiles()
}
function showCoins() { byId('coin-count').textContent = String(state.coins - coinsInFlight) }
function showStatus() {
  const { queue, answers } = state
  track.innerHTML = roundIds.map(id => `<i class="${answers[id] ?? (queue[0] === id ? 'current' : '')}"></i>`).join('')
  const known = roundIds.filter(id => answers[id] === 'known').length
  track.setAttribute('aria-label', `${roundIds.length} kártyából ${known} megy, ${queue.length} van hátra`)
  undoButton.disabled = !history.length
  showCoins()
}
function showPiles() {
  for (const side of ['known', 'unknown'] as const) {
    const count = roundIds.filter(id => state.answers[id] === side).length
    const icon = side === 'known' ? sprite('check', 42) : sprite('cross', 34)
    pileOf(side).innerHTML = Array.from({ length: Math.min(count, PILE_SIZE) }, (_, i) =>
      `<i class="pixel-edge" style="--pile-x:${(i * 7) % 5 - 2}px;--pile-y:${-i * 4}px;--pile-turn:${(i * 47) % 13 - 6}deg">${icon}</i>`).join('')
    sides[side].querySelector('.pile-count')!.textContent = String(count)
  }
}

// ---------- Playing ----------
let arrowAngle = 0
function turned(faceDown: boolean, direction: number) {
  if (faceDown) {
    flipButton.classList.remove('inviting')
    for (const [side, delay] of [['unknown', 300], ['known', 360]] as const) setTimeout(() => replay(answerButtons[side], 'hop'), delay)
  }
  arrowAngle += direction * 180
  flipButton.querySelector('svg')!.style.rotate = `${arrowAngle}deg`
}
function replay(element: HTMLElement, className: string) {
  element.classList.remove(className)
  void element.offsetWidth
  element.classList.add(className)
}
const coinsFor = (streak: number) => (streak >= 6 ? 3 : streak >= 3 ? 2 : 1)

function answer(side: Side, speed?: number) {
  const id = state.queue[0]
  if (!id || !isPlaying()) return
  history.push({ before: state, id, side, savedBefore: loadProgress()[id] })
  const streak = side === 'known' ? state.streak + 1 : 0
  const won = side === 'known' ? coinsFor(streak) : 0
  state = {
    queue: state.queue.slice(1), answers: { ...state.answers, [id]: side },
    streak, bestStreak: Math.max(state.bestStreak, streak), coins: state.coins + won,
  }
  remember(id, { known: side === 'known', at: Date.now() })
  moveAnswerIcon(answerButtons[side], side)

  const card = onTable.shift()!
  const pose = motion.release()
  const startedAt = moment
  card.classList.remove('top', 'rising')
  card.classList.add('flying')
  card.style.zIndex = '9'
  const landed = () => {
    card.remove()
    if (startedAt === moment && isPlaying()) reward(side, won, streak)
  }
  if (reducedMotion()) landed()
  else {
    coinsInFlight += won
    motion.fly(card, side, { ...pose, speed }).then(landed, () => card.remove())
  }

  showStatus()
  if (state.queue.length) {
    flipButton.classList.add('inviting')
    fillTable(false)
  } else setTimeout(() => { if (startedAt === moment) finish() }, reducedMotion() ? 0 : 1050)
}

function reward(side: Side, won: number, streak: number) {
  showPiles()
  const pile = pileOf(side)
  const hasPile = pile.offsetWidth > 0 // hidden on narrow screens
  if (hasPile) landOnPile(pile, side)
  sparks(root, hasPile ? pile : sides[side], SPARK_COLORS[side], side === 'known' ? 18 : 9)
  if (!won || reducedMotion()) return
  const startedAt = moment
  flyCoins(root, hasPile ? pile : answerButtons.known, byId('coin'), won, () => {
    if (startedAt !== moment) return
    coinsInFlight--
    showCoins()
    replay(coins, 'gain')
  })
  if (streak >= 3) streakBanner(table, `${streak}× SOROZAT`)
}

function undo() {
  const last = history.pop()
  if (!last) return
  clearTable()
  state = last.before
  remember(last.id, last.savedBefore)
  motion.release()
  layOut()
  motion.returnFrom(last.side, onTable[0])
}

function finish() {
  clearTable()
  const missed = roundIds.filter(id => state.answers[id] === 'unknown')
  const known = roundIds.length - missed.length
  const { doneImage, moreImage } = views.result.dataset
  byId<HTMLImageElement>('result-image').src = missed.length ? moreImage! : doneImage!
  byId('result-title').textContent = missed.length ? 'Kör vége' : 'Hibátlan kör!'
  const score = (icon: string, count: number, label: string) => `<span role="img" aria-label="${count} ${label}">${icon}${count}</span>`
  byId('result-score').innerHTML = score(sprite('check', 48, CHECK_COLORS), known, 'megy')
    + (missed.length ? score(sprite('cross', 42, CROSS_COLORS), missed.length, 'még nem') : '')
    + score(sprite('coin', 42), state.coins, 'érme')
  const status = statusOf(deckName, choice.kind)
  byId('result-text').textContent = `A pakli ${status.total} ${choice.kind === 'theory' ? 'elméleti kártyájából' : 'feladatkártyájából'} ${status.known} megy.`
    + (state.bestStreak > 1 ? ` Leghosszabb sorozatod: ${state.bestStreak}.` : '')

  const retry = byId('result-retry')
  const next = byId('result-next')
  retry.hidden = !missed.length
  retry.querySelector('[data-label]')!.textContent = `Még egyszer: ${missed.length} kártya`
  next.classList.toggle('gold', !missed.length)
  next.querySelector('[data-label]')!.textContent = `Következő kör: ${Math.min(choice.size, status.total)} kártya`
  retry.onclick = () => startRound(shuffle(missed))
  show('result')
  // Enter starts the next round at once; the focus ring only appears when moving on with the keyboard.
  const proceed = missed.length ? retry : next
  proceed.classList.add('quiet-focus')
  proceed.addEventListener('blur', () => proceed.classList.remove('quiet-focus'), { once: true })
  proceed.focus({ preventScroll: true })

  enter([...views.result.children].map(element => ({ element, offset: '0 18px' })), { duration: 380, stagger: 60 })
  if (missed.length || reducedMotion()) return
  for (let i = 0; i < 4; i++) setTimeout(() => { if (!views.result.hidden) sparks(root, byId('result-image'), SPARK_COLORS.finish, 26) }, i * 260)
}

// ---------- Input ----------
flipButton.addEventListener('click', () => motion.turn())
undoButton.addEventListener('click', undo)
byId('result-next').addEventListener('click', () => startDeck(deckName, choice))
byId('result-menu').addEventListener('click', () => openMenu(deckName))
for (const side of ['known', 'unknown'] as const) answerButtons[side].addEventListener('click', () => answer(side))
// A clicked button must not keep the focus, or space would press it again instead of turning the card.
views.round.addEventListener('mousedown', event => { if ((event.target as Element).closest('button')) event.preventDefault() })

const KEYS: Record<string, { button: HTMLElement; act: () => void }> = {
  ArrowRight: { button: answerButtons.known, act: () => answer('known') },
  ArrowLeft: { button: answerButtons.unknown, act: () => answer('unknown') },
  ArrowUp: { button: flipButton, act: () => motion.turn() },
  ArrowDown: { button: flipButton, act: () => motion.turn(-1) },
  ' ': { button: flipButton, act: () => motion.turn() },
}
const isBusyElsewhere = () => document.querySelector('dialog[open]') !== null || !byId('pomo-panel').hidden
addEventListener('keydown', event => {
  const key = KEYS[event.key]
  if (!key || !isPlaying() || event.ctrlKey || event.metaKey || event.altKey || isBusyElsewhere()) return
  if (event.key === ' ' && (event.target as Element).closest('a, button')) return
  event.preventDefault()
  if (event.repeat) return
  key.button.classList.add('pressed')
  setTimeout(() => key.button.classList.remove('pressed'), 130)
  key.act()
})

let resizeTimer = 0
const refit = () => { if (isPlaying()) onTable.forEach(fitText) }
addEventListener('resize', () => { clearTimeout(resizeTimer); resizeTimer = window.setTimeout(refit, 120) })
document.fonts.addEventListener('loadingdone', refit) // the fonts of the formulas arrive late

// ---------- Choosing a deck, then the cards ----------
const { subjectHref } = root.dataset
const titleOf = (deck: string) => (deckGrid?.querySelector(`[data-deck="${deck}"] strong`)?.textContent ?? root.querySelector<HTMLElement>('template')!.dataset.title!)
const menu = createCardMenu({
  statusOf,
  onReset: (deck, kind) => saveProgress(forgetCards(cardsOf(deck, kind).map(card => card.id), loadProgress())),
  onStart(deck, chosen) {
    if (views.decks && !views.decks.hidden) leaveDecks(deck, chosen)
    else startDeck(deck, chosen)
  },
  // Without a deck chooser there is nothing behind the menu until the first round.
  onCancel() { if (subjectHref && views.round.hidden && views.result.hidden) location.href = subjectHref },
})
const openMenu = (deck: string) => menu.open({ slug: deck, title: titleOf(deck) })

function leaveDecks(deck: string, chosen: Choice) {
  const button = deckGrid!.querySelector<HTMLElement>(`[data-deck="${deck}"]`)!
  button.classList.add('chosen')
  deckGrid!.classList.add('leaving')
  setTimeout(() => {
    const from = button.getBoundingClientRect()
    button.classList.remove('chosen')
    deckGrid!.classList.remove('leaving')
    window.history.pushState(null, '')
    startDeck(deck, chosen, from)
  }, reducedMotion() ? 0 : 170)
}

if (deckGrid) {
  // A round is a step in the browser history, so Back returns to the decks instead of leaving the page.
  addEventListener('popstate', showDecks)
  for (const link of root.querySelectorAll('.decks-link')) {
    link.addEventListener('click', event => { event.preventDefault(); window.history.back() })
  }
  deckGrid.addEventListener('click', event => {
    const chosen = (event.target as Element).closest<HTMLElement>('.deck')
    if (chosen && !deckGrid.classList.contains('leaving')) openMenu(chosen.dataset.deck!)
  })
  // The deck under the mouse leans towards it.
  const leanDeck = (deck: HTMLElement, x: number, y: number) => {
    deck.style.setProperty('--rx', `${x}deg`)
    deck.style.setProperty('--ry', `${y}deg`)
  }
  deckGrid.addEventListener('pointermove', event => {
    const deck = (event.target as Element).closest<HTMLElement>('.deck')
    if (!deck || event.pointerType !== 'mouse' || reducedMotion()) return
    const box = deck.getBoundingClientRect()
    leanDeck(deck, (.5 - (event.clientY - box.top) / box.height) * 10, ((event.clientX - box.left) / box.width - .5) * 12)
  })
  deckGrid.addEventListener('pointerout', event => {
    const deck = (event.target as Element).closest<HTMLElement>('.deck')
    if (deck && !deck.contains(event.relatedTarget as Node)) leanDeck(deck, 0, 0)
  })
} else {
  const deck = root.querySelector('template')!.dataset.deck!
  openMenu(deck)
  // Coming back from the subject's page to a page kept in memory, where the menu was closed.
  addEventListener('pageshow', event => { if (event.persisted && views.round.hidden && views.result.hidden) openMenu(deck) })
}
