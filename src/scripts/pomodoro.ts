// Pomodoro without a visible countdown: a sound and a companion reminder mark the end of a phase.
// The deadline lives in localStorage so it survives moving between topic pages.

type Phase = 'focus' | 'break'
type Running = { phase: Phase; endsAt: number }

const REMINDERS = [
  { img: 'window.gif', title: 'Nyissunk ablakot!', text: 'Tarts pár perc szünetet. Állj fel és szellőztess egy kicsit.' },
  { img: 'drink.gif', title: 'Igyál pár kortyot!', text: 'Egy pohár víz most többet ér, mint még egy bekezdés.' },
  { img: 'stretch.gif', title: 'Nyújtózz egyet!', text: 'Mozgasd át a vállad és a nyakad, aztán jöhet a következő szakasz.' },
  { img: 'tea.gif', title: 'Teaszünet', text: 'Főzz egy teát, és nézz ki az ablakon pár percig.' },
]
const BACK_TO_WORK = { img: 'read.gif', title: 'Vissza a jegyzethez!', text: 'Letelt a szünet. Folytasd ott, ahol abbahagytad.' }

const STORAGE = { running: 'zv-pomo-running', sound: 'zv-pomo-sound', focus: 'zv-pomo-focus', pause: 'zv-pomo-break', companion: 'zv-pomo-companion', reminder: 'zv-pomo-reminder' }

const base = document.body.dataset.base ?? '/'
const button = document.getElementById('pomo-toggle') as HTMLButtonElement
const panel = document.getElementById('pomo-panel') as HTMLElement
const toast = document.getElementById('companion-toast') as HTMLElement
const focusSelect = document.getElementById('pomo-focus') as HTMLSelectElement
const breakSelect = document.getElementById('pomo-break') as HTMLSelectElement
const soundSelect = document.getElementById('pomo-sound') as HTMLSelectElement
const companionSwitch = document.getElementById('pomo-companion') as HTMLInputElement
const startButton = document.getElementById('pomo-start') as HTMLButtonElement

function bindSetting(control: HTMLSelectElement | HTMLInputElement, key: string) {
  const stored = localStorage.getItem(key)
  if (control instanceof HTMLInputElement) {
    if (stored !== null) control.checked = stored === '1'
    control.addEventListener('change', () => localStorage.setItem(key, control.checked ? '1' : '0'))
  } else {
    if (stored !== null) control.value = stored
    control.addEventListener('change', () => localStorage.setItem(key, control.value))
  }
}
bindSetting(focusSelect, STORAGE.focus)
bindSetting(breakSelect, STORAGE.pause)
bindSetting(soundSelect, STORAGE.sound)
bindSetting(companionSwitch, STORAGE.companion)

const setPanel = (open: boolean) => { panel.hidden = !open; button.setAttribute('aria-expanded', String(open)) }
button.addEventListener('click', () => setPanel(Boolean(panel.hidden)))
document.addEventListener('click', event => {
  if (!(event.target as Element).closest('#pomo-panel, #pomo-toggle')) setPanel(false)
})
document.addEventListener('keydown', event => { if (event.key === 'Escape') setPanel(false) })

let audio: AudioContext | undefined
function playSound(kind: string) {
  if (kind === 'off') return
  audio ??= new AudioContext()
  const patterns: Record<string, [number, number, number, OscillatorType][]> = {
    chime: [[880, 0, 0.5, 'sine'], [1320, 0.18, 0.6, 'sine']],
    arcade: [[523, 0, 0.09, 'square'], [659, 0.1, 0.09, 'square'], [784, 0.2, 0.09, 'square'], [1047, 0.3, 0.2, 'square']],
    soft: [[440, 0, 0.25, 'triangle']],
  }
  const now = audio.currentTime
  for (const [frequency, at, length, type] of patterns[kind] ?? patterns.chime) {
    const oscillator = audio.createOscillator()
    const gain = audio.createGain()
    oscillator.type = type
    oscillator.frequency.value = frequency
    gain.gain.setValueAtTime(0.0001, now + at)
    gain.gain.exponentialRampToValueAtTime(type === 'square' ? 0.05 : 0.18, now + at + 0.02)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + at + length)
    oscillator.connect(gain).connect(audio.destination)
    oscillator.start(now + at)
    oscillator.stop(now + at + length + 0.05)
  }
}

let hideTimer: number | undefined
function showToast(reminder: { img: string; title: string; text: string }) {
  if (!companionSwitch.checked) return
  toast.innerHTML = `<img src="${base}companion/${reminder.img}" alt="" width="112" height="112">
    <div><span class="who">✦ JR.Kazeaze</span><h3></h3><p></p></div>
    <button class="btn icon close" type="button" aria-label="Bezárás">✕</button>`
  toast.querySelector('h3')!.textContent = reminder.title
  toast.querySelector('p')!.textContent = reminder.text
  toast.querySelector('.close')!.addEventListener('click', () => toast.classList.remove('show'))
  toast.classList.add('show')
  clearTimeout(hideTimer)
  hideTimer = window.setTimeout(() => toast.classList.remove('show'), 15000)
}
function nextBreakReminder() {
  const index = Number(localStorage.getItem(STORAGE.reminder) ?? 0)
  localStorage.setItem(STORAGE.reminder, String(index + 1))
  return REMINDERS[index % REMINDERS.length]
}

const readRunning = (): Running | null => JSON.parse(localStorage.getItem(STORAGE.running) ?? 'null')
let phaseTimer: number | undefined

function render() {
  const running = readRunning()
  button.classList.toggle('running', Boolean(running))
  startButton.textContent = running ? 'Leállítás' : 'Indítás'
}

function schedule() {
  clearTimeout(phaseTimer)
  const running = readRunning()
  render()
  if (!running) return
  phaseTimer = window.setTimeout(finishPhase, Math.max(0, running.endsAt - Date.now()))
}

function start(phase: Phase) {
  const minutes = Number(phase === 'focus' ? focusSelect.value : breakSelect.value)
  localStorage.setItem(STORAGE.running, JSON.stringify({ phase, endsAt: Date.now() + minutes * 60_000 }))
  schedule()
}

function finishPhase() {
  const running = readRunning()
  if (!running || running.endsAt > Date.now() + 500) return schedule()
  // The site was closed when the phase ended long ago: stop quietly instead of greeting with an old reminder.
  if (Date.now() - running.endsAt > 10 * 60_000) { localStorage.removeItem(STORAGE.running); return schedule() }
  playSound(soundSelect.value)
  if (running.phase === 'focus') { showToast(nextBreakReminder()); start('break') }
  else { showToast(BACK_TO_WORK); start('focus') }
}

startButton.addEventListener('click', () => {
  if (readRunning()) { localStorage.removeItem(STORAGE.running); schedule() } else start('focus')
})
document.getElementById('pomo-test-sound')!.addEventListener('click', () => playSound(soundSelect.value))
document.getElementById('pomo-preview')!.addEventListener('click', () => {
  setPanel(false)
  playSound(soundSelect.value)
  showToast(nextBreakReminder())
})
addEventListener('storage', event => { if (event.key === STORAGE.running) schedule() })
schedule()

export {}
