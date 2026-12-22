// JR.Kazeaze: peeks in from the right edge, offers study tips now and then, and reminds the reader
// to drink every 20 minutes and to rest every hour. Reminders run independently of the pomodoro.

type Card = { scene: string; title: string; text: string; kind: 'water' | 'rest' | 'timer' }
type Options = { enabled: boolean; water: boolean; rest: boolean }
type Moment = { scene: string; text: string; tip?: boolean }

const MINUTE = 60_000
const STORAGE = { options: 'zv-kaz-options', clock: 'zv-kaz-clock', pause: 'zv-kaz-pause' }
const DEFAULT_OPTIONS: Options = { enabled: true, water: true, rest: true }
const base = document.body.dataset.base ?? '/'
const quiet = 'quietCompanion' in document.body.dataset
const sprite = (scene: string) => `${base}companion/${scene}${['wave', 'nod', 'wake', 'ears', 'tail', 'side-peek'].includes(scene) ? '.webp' : '.gif'}`

const TIPS = [
  'Mielőtt elkezdesz egy alfejezetet, idézz fel három dolgot, amit már tudsz a témáról.',
  'Takard le a magyarázatot, és próbálj saját példát mondani a fogalomra.',
  'A kidolgozott feladatnál előbb oldd meg magad, csak utána nyisd le a megoldást.',
  'A léptethető ábránál mondd ki hangosan, mi változik a következő lépésben.',
  'Egy fejezet végén írd le fejből a három legfontosabb definíciót.',
  'Ha egy fogalom ismerős, de nem tudod definiálni, kattints rá: a fogalomtár elmagyarázza.',
  'Rövid, rendszeres ismétlés többet ér egy hosszú éjszakai tanulásnál.',
  'Egy laborban változtass meg egy bemenetet, és tippeld meg előre az eredményt.',
]
const MOMENTS: Moment[] = [
  { scene: 'peek', text: '' }, { scene: 'read', text: '' }, { scene: 'stretch', text: '' }, { scene: 'think', text: '' },
  { scene: 'idea', text: 'Van egy ötletem!', tip: true }, { scene: 'point', text: 'Kérsz egy tippet?', tip: true },
  { scene: 'write', text: '' }, { scene: 'inspect', text: 'Mutassak egy trükköt?', tip: true }, { scene: 'wink', text: '' },
]
const REST_CARDS: [string, string, string][] = [
  ['breeze', 'Egy kis friss levegő?', 'Lépj az ablakhoz és vegyél pár mély levegőt.'],
  ['window', 'Nyissunk ablakot!', 'Állj fel és szellőztess egy kicsit.'],
  ['tea', 'Frissítsd fel magad!', 'Nézz a távolba és lazítsd el a vállad.'],
  ['stretch', 'Nyújtózzunk egyet!', 'Állj fel és sétálj pár lépést.'],
]
const WATER_CARDS: [string, string][] = [
  ['Igyunk vizet!', 'Én is iszom egy kicsit. Te is?'],
  ['Pár korty belefér?', 'Ideje inni egy kis vizet!'],
  ['Koccintsunk vízzel!', 'Én a tálkámból iszom vizet. Te megtöltötted a poharad?'],
]

function read<T>(key: string, fallback: T, tab = false): T {
  try { return JSON.parse((tab ? sessionStorage : localStorage).getItem(key) ?? 'null') ?? fallback } catch { return fallback }
}
function save(key: string, value: unknown, tab = false) {
  try { (tab ? sessionStorage : localStorage).setItem(key, JSON.stringify(value)) } catch { /* private mode: keep defaults */ }
}
const options = (): Options => ({ ...DEFAULT_OPTIONS, ...read<Partial<Options>>(STORAGE.options, {}) })
const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches

// ---------- Reminder card (also used by the pomodoro) ----------
const card = document.getElementById('kaz-card') as HTMLDialogElement
card.querySelector('.kaz-card-close')!.addEventListener('click', () => card.close())
card.addEventListener('click', event => { if (event.target === card) card.close() })

export function showCard({ scene, title, text, kind }: Card) {
  if (!options().enabled && kind !== 'timer') return
  card.dataset.kind = kind
  card.querySelector('img')!.src = sprite(scene)
  card.querySelector('strong')!.textContent = title
  card.querySelector('p')!.textContent = text
  card.querySelector('small')!.textContent = kind === 'timer' ? '✦ JR.Kazeaze · Pomodoro' : '✦ JR.Kazeaze'
  hideNotice()
  if (!card.open) card.showModal()
}

// ---------- Edge peek and panel ----------
const edge = document.getElementById('kaz-edge') as HTMLButtonElement
const panel = document.getElementById('kaz-panel') as HTMLDialogElement
const bubble = document.getElementById('kaz-bubble') as HTMLElement
const stage = document.getElementById('kaz-stage-img') as HTMLImageElement
const restore = document.getElementById('kaz-restore') as HTMLButtonElement | null
const breakButton = document.getElementById('kaz-break') as HTMLButtonElement
const tipButton = document.getElementById('kaz-tip') as HTMLButtonElement
let tipIndex = Math.floor(Math.random() * TIPS.length)
let showingTip = false

function animate(scene: string) { stage.src = sprite(scene) }

function openPanel(withTip = false) {
  hideNotice()
  edge.dataset.peek = 'false'
  selectTab('study')
  showingTip = withTip
  if (withTip) tipIndex = (tipIndex + 1) % TIPS.length
  animate(withTip ? 'idea' : 'wave')
  renderStudy()
  panel.showModal()
}
function renderStudy() {
  const pausedUntil = read<number>(STORAGE.pause, 0, true)
  const resting = pausedUntil > Date.now()
  breakButton.textContent = resting ? 'Folytatás' : '5 perc szünet'
  tipButton.disabled = resting
  tipButton.textContent = showingTip ? 'Másik tipp' : 'Tipp mutatása'
  if (resting) {
    const seconds = Math.ceil((pausedUntil - Date.now()) / 1000)
    bubble.textContent = `Szünet · ${Math.floor(seconds / 60)} perc ${seconds % 60} mp`
  } else {
    bubble.textContent = showingTip ? TIPS[tipIndex] : 'Kérsz egy tanulási tippet?'
  }
}
function selectTab(tab: string) {
  for (const button of panel.querySelectorAll<HTMLElement>('[data-kaz-tab]')) button.setAttribute('aria-selected', String(button.dataset.kazTab === tab))
  for (const section of panel.querySelectorAll<HTMLElement>('[data-kaz-section]')) section.hidden = section.dataset.kazSection !== tab
  if (tab === 'settings') bubble.textContent = 'Te döntöd el, mikor bukkanjak fel.'
  else renderStudy()
}

edge.addEventListener('click', () => openPanel())
edge.addEventListener('pointerenter', event => { if (event.pointerType === 'mouse') edge.dataset.peek = 'true' })
edge.addEventListener('pointerleave', () => { edge.dataset.peek = 'false' })
panel.querySelector('[data-kaz-close]')!.addEventListener('click', () => panel.close())
panel.addEventListener('click', event => { if (event.target === panel) panel.close() })
for (const button of panel.querySelectorAll<HTMLElement>('[data-kaz-tab]')) {
  button.addEventListener('click', () => { selectTab(button.dataset.kazTab!); animate('nod') })
}
tipButton.addEventListener('click', () => {
  if (showingTip) tipIndex = (tipIndex + 1) % TIPS.length
  showingTip = true
  animate('point')
  renderStudy()
})
breakButton.addEventListener('click', () => {
  const resting = read<number>(STORAGE.pause, 0, true) > Date.now()
  save(STORAGE.pause, resting ? 0 : Date.now() + 5 * MINUTE, true)
  if (!resting) dispatchEvent(new Event('zv-break'))
  animate(resting ? 'wake' : 'tea')
  renderStudy()
})

for (const input of panel.querySelectorAll<HTMLInputElement>('[data-kaz-option]')) {
  const key = input.dataset.kazOption as keyof Options
  input.checked = options()[key]
  input.addEventListener('change', () => {
    save(STORAGE.options, { ...options(), [key]: input.checked })
    if (key === 'enabled' && !input.checked) panel.close()
    applyEnabled()
  })
}
restore?.addEventListener('click', () => {
  save(STORAGE.options, { ...options(), enabled: true })
  panel.querySelector<HTMLInputElement>('[data-kaz-option="enabled"]')!.checked = true
  applyEnabled()
})
function applyEnabled() {
  const { enabled } = options()
  edge.hidden = !enabled || quiet
  if (restore) restore.hidden = enabled
  if (!enabled) hideNotice()
}

// ---------- Spontaneous notices ----------
const notice = document.getElementById('kaz-notice') as HTMLElement
const noticeText = notice.querySelector('.kaz-notice-open span') as HTMLElement
const noticeImage = notice.querySelector('img') as HTMLImageElement
let noticeTimer: number | undefined
let noticeTip = false

function showNotice(moment: Moment) {
  noticeTip = Boolean(moment.tip)
  noticeText.textContent = moment.text
  noticeText.hidden = !moment.text
  noticeImage.src = sprite(moment.scene)
  notice.hidden = false
  clearTimeout(noticeTimer)
  noticeTimer = window.setTimeout(hideNotice, moment.text ? 8500 : 3500)
}
function hideNotice() { notice.hidden = true; clearTimeout(noticeTimer) }
notice.querySelector('.kaz-notice-open')!.addEventListener('click', () => openPanel(noticeTip))
notice.querySelector('.kaz-notice-close')!.addEventListener('click', hideNotice)

// ---------- Clock: reminders every 20 minutes, a spontaneous visit every 10–15 minutes ----------
type Clock = { origin: number; seen: number; spontaneous: number }
const nextVisit = (now: number) => now + (10 + Math.random() * 5) * MINUTE
const clock = read<Clock | null>(STORAGE.clock, null, true) ?? { origin: Date.now(), seen: 0, spontaneous: nextVisit(Date.now()) }
save(STORAGE.clock, clock, true)

function due(count: number): Card | null {
  const { water, rest } = options()
  // Every third 20-minute mark is the hourly rest; it mentions water too when both are on.
  if (rest && count % 3 === 0) {
    const [scene, title, action] = REST_CARDS[(count / 3 - 1) % REST_CARDS.length]
    return { scene, title, text: `${water ? 'Igyál pár kortyot! ' : ''}Tarts 5 perc szünetet. ${action}`, kind: 'rest' }
  }
  if (!water) return null
  const [title, text] = WATER_CARDS[(count - 1) % WATER_CARDS.length]
  return { scene: 'drink', title, text, kind: 'water' }
}

function busy() {
  return panel.open || card.open || document.querySelector('dialog[open]') !== null
    || document.activeElement?.matches('input, textarea, select, [contenteditable="true"]')
}

function tick() {
  const now = Date.now()
  if (panel.open) renderStudy()
  const { enabled } = options()
  const visible = !document.hidden
  const resting = read<number>(STORAGE.pause, 0, true) > now
  const count = Math.floor((now - clock.origin) / (20 * MINUTE))
  if (count > clock.seen && visible) {
    clock.seen = count
    clock.spontaneous = nextVisit(now)
    save(STORAGE.clock, clock, true)
    const reminder = enabled && !resting ? due(count) : null
    if (reminder) showCard(reminder)
    return
  }
  if (quiet || !enabled || !visible || !document.hasFocus() || resting || busy() || reducedMotion() || now < clock.spontaneous) return
  clock.spontaneous = nextVisit(now)
  save(STORAGE.clock, clock, true)
  showNotice(MOMENTS[Math.floor(Math.random() * MOMENTS.length)])
}

// The marker flips between ears and tail now and then, so the edge feels alive without moving much.
setInterval(() => {
  if (reducedMotion() || document.hidden) return
  const marker = edge.querySelector('.kaz-marker img') as HTMLImageElement
  const tail = edge.dataset.part !== 'tail'
  edge.dataset.part = tail ? 'tail' : 'ears'
  marker.src = sprite(tail ? 'tail' : 'ears')
}, 90_000)

applyEnabled()
setInterval(tick, 1000)
