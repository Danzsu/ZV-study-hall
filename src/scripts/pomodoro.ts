// Pomodoro in the header: the clock replaces the tomato icon while a round runs.
// Deadlines are absolute and live in localStorage, so the timer survives page loads and syncs across tabs.
import { showCard } from './companion'

type Phase = 'focus' | 'short' | 'long'
type Timer = { phase: Phase; round: number; duration: number; end: number; left: number }
type Minutes = Record<Phase, number>
type Sound = { sound: number; volume: number }

const STORAGE = { timer: 'zv-pomo-timer', minutes: 'zv-pomo-minutes', sound: 'zv-pomo-sound' }
const DEFAULT_MINUTES: Minutes = { focus: 25, short: 5, long: 10 }
const DEFAULT_SOUND: Sound = { sound: 0, volume: 35 }
const PHASE_NAME: Record<Phase, string> = { focus: 'Fókusz', short: 'Rövid szünet', long: 'Hosszú szünet' }
const MINUTE = 60_000

const widget = document.getElementById('pomo-toggle') as HTMLButtonElement
const panel = document.getElementById('pomo-panel') as HTMLElement
const playButton = document.getElementById('pomo-play') as HTMLButtonElement
const resetButton = document.getElementById('pomo-reset') as HTMLButtonElement
const minuteInputs = [...panel.querySelectorAll<HTMLInputElement>('[data-minutes]')]
const soundSelect = document.getElementById('pomo-sound') as HTMLSelectElement
const volumeInput = document.getElementById('pomo-volume') as HTMLInputElement
const volumeValue = document.getElementById('pomo-volume-value') as HTMLOutputElement

function readJson<T>(key: string, fallback: T): T {
  try { return JSON.parse(localStorage.getItem(key) ?? 'null') ?? fallback } catch { return fallback }
}
const readMinutes = (): Minutes => ({ ...DEFAULT_MINUTES, ...readJson<Partial<Minutes>>(STORAGE.minutes, {}) })
const readSound = (): Sound => ({ ...DEFAULT_SOUND, ...readJson<Partial<Sound>>(STORAGE.sound, {}) })
const readTimer = () => readJson<Timer | null>(STORAGE.timer, null)
function saveTimer(timer: Timer | null) {
  if (timer) localStorage.setItem(STORAGE.timer, JSON.stringify(timer))
  else localStorage.removeItem(STORAGE.timer)
}

/** Moves a running timer past every deadline it missed; a suspended tab skips whole cycles at once. */
function advance(timer: Timer, now: number): Timer {
  if (!timer.end || now < timer.end) return timer
  const minutes = readMinutes()
  const cycle = (4 * minutes.focus + 3 * minutes.short + minutes.long) * MINUTE
  let { phase, round, duration, end } = timer
  end += Math.floor((now - end) / cycle) * cycle
  while (end <= now) {
    if (phase === 'focus') phase = round === 4 ? 'long' : 'short'
    else { round = round % 4 + 1; phase = 'focus' }
    duration = minutes[phase] * MINUTE
    end += duration
  }
  return { phase, round, duration, end, left: duration }
}

// Sounds are synthesised, so no audio files ship: arcade arpeggio, glittery chime (from ZV Hub) and a two-note bell.
const SOUNDS: { wave: OscillatorType; notes: number[]; gap: number; length: number }[] = [
  { wave: 'square', notes: [523, 659, 784, 1047], gap: 0.1, length: 0.12 },
  { wave: 'sine', notes: [784, 988, 1175, 1568], gap: 0.09, length: 0.46 },
  { wave: 'sine', notes: [659, 988], gap: 0.21, length: 0.8 },
]
let audio: AudioContext | undefined
function playSound({ sound, volume }: Sound = readSound()) {
  if (!volume) return
  try { audio ??= new AudioContext() } catch { return }
  if (audio.state === 'suspended') void audio.resume().catch(() => {})
  const { wave, notes, gap, length } = SOUNDS[sound] ?? SOUNDS[0]
  // Square waves sound much louder than sines at the same gain.
  const peak = (volume / 100) * (wave === 'square' ? 0.08 : 0.2)
  notes.forEach((frequency, index) => {
    const at = audio!.currentTime + index * gap
    const oscillator = audio!.createOscillator()
    const gain = audio!.createGain()
    oscillator.type = wave
    oscillator.frequency.value = frequency
    gain.gain.setValueAtTime(0.0001, at)
    gain.gain.exponentialRampToValueAtTime(peak, at + 0.015)
    gain.gain.exponentialRampToValueAtTime(0.0001, at + length)
    oscillator.connect(gain).connect(audio!.destination)
    oscillator.start(at)
    oscillator.stop(at + length + 0.05)
  })
}

function announce(timer: Timer) {
  playSound()
  if (timer.phase === 'focus') {
    showCard({ scene: 'read', kind: 'timer', title: 'Vége a szünetnek!', text: `Indul a ${timer.round}. fókuszkör.` })
  } else {
    const title = timer.round === 4 ? 'Négy kör kész!' : `Szép munka, kész a ${timer.round}. kör!`
    showCard({ scene: timer.phase === 'long' ? 'festival' : 'sparkle', kind: 'timer', title, text: `${PHASE_NAME[timer.phase]} következik · ${timer.duration / MINUTE} perc` })
  }
}

const pad = (n: number) => String(n).padStart(2, '0')
function render() {
  const timer = readTimer()
  const focus = readMinutes().focus * MINUTE
  const shown = timer ?? { phase: 'focus' as Phase, round: 1, duration: focus, end: 0, left: focus }
  const remaining = shown.end ? Math.max(0, shown.end - Date.now()) : shown.left
  const seconds = Math.ceil(remaining / 1000)
  const digits = `${pad(Math.floor(seconds / 60))}:${pad(seconds % 60)}`
  const progress = 1 - remaining / shown.duration
  const state = !timer ? 'idle' : timer.end ? 'running' : 'paused'

  for (const element of document.querySelectorAll('[data-pomo-digits]')) element.textContent = digits
  for (const element of [widget, panel]) {
    element.dataset.state = state
    element.dataset.phase = shown.phase
    element.style.setProperty('--pomo-progress', String(progress))
  }
  widget.setAttribute('aria-label', timer ? `Pomodoro: ${PHASE_NAME[shown.phase]}, ${shown.round}. kör, ${digits}` : 'Pomodoro')
  for (const phase of panel.querySelectorAll<HTMLElement>('[data-phase]')) {
    phase.toggleAttribute('aria-current', phase.dataset.phase === shown.phase)
  }
  for (let n = 1; n <= 4; n++) {
    panel.querySelector(`.star-${n}`)?.classList.toggle('on', n <= shown.round)
    widget.querySelector(`[data-star="${n}"]`)?.classList.toggle('on', n <= shown.round)
  }
  panel.querySelector('#pomo-stars')!.setAttribute('aria-label', `${shown.round}. kör a négyből`)
  const action = timer?.end ? 'Szüneteltetés' : timer ? 'Folytatás' : 'Indítás'
  playButton.setAttribute('aria-label', action)
  playButton.title = action
  resetButton.disabled = !timer
}

function tick() {
  const timer = readTimer()
  if (timer?.end && Date.now() >= timer.end) {
    const next = advance(timer, Date.now())
    saveTimer(next)
    // A deadline missed by more than a minute (closed laptop) moves on silently.
    if (Date.now() - timer.end < MINUTE) announce(next)
  }
  render()
}

function toggle() {
  const timer = readTimer()
  const now = Date.now()
  if (!timer) {
    const duration = readMinutes().focus * MINUTE
    saveTimer({ phase: 'focus', round: 1, duration, end: now + duration, left: duration })
  } else if (timer.end) {
    saveTimer({ ...timer, end: 0, left: Math.max(1000, timer.end - now) })
  } else {
    saveTimer({ ...timer, end: now + timer.left })
  }
  render()
}

const setPanel = (open: boolean) => { panel.hidden = !open; widget.setAttribute('aria-expanded', String(open)) }
widget.addEventListener('click', () => setPanel(Boolean(panel.hidden)))
document.addEventListener('click', event => {
  if (!(event.target as Element).closest('#pomo-panel, #pomo-toggle')) setPanel(false)
})
document.addEventListener('keydown', event => { if (event.key === 'Escape') setPanel(false) })
playButton.addEventListener('click', toggle)
resetButton.addEventListener('click', () => { saveTimer(null); render() })

const minutes = readMinutes()
for (const input of minuteInputs) {
  const phase = input.dataset.minutes as Phase
  input.value = String(minutes[phase])
  input.addEventListener('change', () => {
    const value = input.valueAsNumber
    if (!Number.isInteger(value) || value < 1 || value > 180) { input.value = String(readMinutes()[phase]); return }
    localStorage.setItem(STORAGE.minutes, JSON.stringify({ ...readMinutes(), [phase]: value }))
    render()
  })
}

function renderSound() {
  const { sound, volume } = readSound()
  soundSelect.value = String(sound)
  volumeInput.value = String(volume)
  volumeValue.value = volume ? `${volume}%` : 'Néma'
}
function saveSound(change: Partial<Sound>) {
  localStorage.setItem(STORAGE.sound, JSON.stringify({ ...readSound(), ...change }))
  renderSound()
}
soundSelect.addEventListener('change', () => { saveSound({ sound: Number(soundSelect.value) }); playSound() })
volumeInput.addEventListener('input', () => saveSound({ volume: volumeInput.valueAsNumber }))
volumeInput.addEventListener('change', () => playSound())
document.getElementById('pomo-sound-test')?.addEventListener('click', () => playSound())
renderSound()

// The companion's "5 perc szünet" also pauses a running focus round.
addEventListener('zv-break', () => { if (readTimer()?.end) toggle() })
addEventListener('storage', event => {
  if (event.key === STORAGE.timer || event.key === STORAGE.minutes) render()
  if (event.key === STORAGE.sound) renderSound()
})
setInterval(tick, 1000)
tick()
