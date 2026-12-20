// Wide code, tables and formulas get a visible scroll rail under them: arrow buttons and a draggable thumb
// instead of the thin native scrollbar. Interactive labs are left alone: React owns their DOM.
const SELECTOR = '.prose pre, .prose table, .katex-display, .table-scroll'

function attach(element: HTMLElement) {
  if (element.dataset.hscroll || element.closest('astro-island, .lab')) return
  element.dataset.hscroll = ''
  const rail = document.createElement('div')
  rail.className = 'hscroll'
  rail.hidden = true
  rail.innerHTML = `<button type="button" class="hscroll-btn" data-dir="-1" aria-label="Görgetés balra"></button>
    <div class="hscroll-track"><i class="hscroll-thumb"></i></div>
    <button type="button" class="hscroll-btn" data-dir="1" aria-label="Görgetés jobbra"></button>`
  element.after(rail)
  const track = rail.querySelector('.hscroll-track') as HTMLElement
  const thumb = rail.querySelector('.hscroll-thumb') as HTMLElement
  const [back, forward] = rail.querySelectorAll<HTMLButtonElement>('.hscroll-btn')

  const range = () => element.scrollWidth - element.clientWidth
  function update() {
    const overflow = range() > 2
    rail.hidden = !overflow
    element.classList.toggle('has-hscroll', overflow)
    if (!overflow) return
    const share = element.clientWidth / element.scrollWidth
    const position = element.scrollLeft / range()
    thumb.style.width = `${share * 100}%`
    thumb.style.left = `${position * (1 - share) * 100}%`
    back.disabled = element.scrollLeft <= 1
    forward.disabled = element.scrollLeft >= range() - 1
    element.dataset.fadeStart = String(!back.disabled)
    element.dataset.fadeEnd = String(!forward.disabled)
  }

  for (const button of [back, forward]) {
    button.addEventListener('click', () => element.scrollBy({ left: Number(button.dataset.dir) * element.clientWidth * 0.8, behavior: 'smooth' }))
  }
  track.addEventListener('pointerdown', event => {
    if (event.target === thumb) {
      const startX = event.clientX
      const startScroll = element.scrollLeft
      const ratio = element.scrollWidth / track.clientWidth
      thumb.setPointerCapture(event.pointerId)
      const move = (e: PointerEvent) => { element.scrollLeft = startScroll + (e.clientX - startX) * ratio }
      thumb.addEventListener('pointermove', move)
      thumb.addEventListener('pointerup', () => thumb.removeEventListener('pointermove', move), { once: true })
    } else {
      const box = track.getBoundingClientRect()
      element.scrollTo({ left: ((event.clientX - box.left) / box.width) * element.scrollWidth - element.clientWidth / 2, behavior: 'smooth' })
    }
  })
  element.addEventListener('scroll', update, { passive: true })
  new ResizeObserver(update).observe(element)
  update()
}

// Code sits beside its explanation only when it fits there; otherwise the text moves under the code.
function layoutCodePairs() {
  for (const pair of document.querySelectorAll<HTMLElement>('.code-pair')) {
    const code = pair.querySelector<HTMLElement>('.code-pair-code pre')
    if (!code) continue
    pair.classList.remove('stacked')
    if (code.scrollWidth > code.clientWidth + 2) pair.classList.add('stacked')
  }
}
layoutCodePairs()
let lastWidth = 0
const sheet = document.querySelector('.prose')
if (sheet) new ResizeObserver(([entry]) => {
  if (Math.abs(entry.contentRect.width - lastWidth) < 1) return
  lastWidth = entry.contentRect.width
  layoutCodePairs()
}).observe(sheet)

document.querySelectorAll<HTMLElement>(SELECTOR).forEach(attach)
