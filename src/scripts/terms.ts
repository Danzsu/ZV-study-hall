// Glossary terms in the notes: the first mention of each term is highlighted, every mention shows
// its definition on hover or focus, and a click opens the subject's glossary at that entry.
type Entry = { term: string; definition: string; topicTitle: string; n: string }

const dataNode = document.getElementById('glossary-data')
const glossary: Record<string, Entry> = dataNode ? JSON.parse(dataNode.textContent ?? '{}') : {}
const glossaryHref = dataNode?.dataset.href ?? ''

const seen = new Set<string>()
for (const term of document.querySelectorAll<HTMLElement>('.main .term')) {
  const id = term.dataset.term ?? ''
  if (!glossary[id]) { term.classList.remove('term'); continue }
  if (!seen.has(id)) { term.classList.add('first'); seen.add(id) }
  term.tabIndex = 0
  term.setAttribute('role', 'button')
  term.setAttribute('aria-describedby', 'term-pop')
}

const pop = document.createElement('div')
pop.className = 'term-pop'
pop.id = 'term-pop'
pop.setAttribute('role', 'tooltip')
document.body.append(pop)
let hideTimer: number | undefined

function escapeHtml(text: string) {
  return text.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!)
}

function show(el: HTMLElement) {
  const id = el.dataset.term!
  const entry = glossary[id]
  if (!entry) return
  clearTimeout(hideTimer)
  pop.innerHTML = `<b>${escapeHtml(entry.term)}</b><p>${escapeHtml(entry.definition.replace(/\$([^$]+)\$/g, '$1'))}</p>
    <p class="hint">${escapeHtml(entry.n)} · ${escapeHtml(entry.topicTitle)}</p><a href="${glossaryHref}#${id}">Fogalomtár →</a>`
  pop.classList.add('open')
  const rect = el.getBoundingClientRect()
  const width = pop.offsetWidth
  const left = Math.min(Math.max(12, rect.left + scrollX + rect.width / 2 - width / 2), document.documentElement.clientWidth - width - 12)
  const above = rect.top > pop.offsetHeight + 120
  pop.style.left = `${left}px`
  pop.style.top = `${(above ? rect.top - pop.offsetHeight - 10 : rect.bottom + 10) + scrollY}px`
}
const hide = () => { hideTimer = window.setTimeout(() => pop.classList.remove('open'), 160) }

document.addEventListener('mouseover', event => {
  const term = (event.target as Element).closest<HTMLElement>('.main .term')
  if (term) show(term)
})
document.addEventListener('mouseout', event => {
  if ((event.target as Element).closest('.main .term')) hide()
})
document.addEventListener('focusin', event => {
  const term = (event.target as Element).closest<HTMLElement>('.main .term')
  if (term) show(term)
})
document.addEventListener('focusout', event => { if ((event.target as Element).closest('.main .term')) hide() })
document.addEventListener('click', event => {
  const term = (event.target as Element).closest<HTMLElement>('.main .term')
  if (term) location.href = `${glossaryHref}#${term.dataset.term}`
})
document.addEventListener('keydown', event => {
  const term = (event.target as Element).closest?.<HTMLElement>('.main .term')
  if (term && event.key === 'Enter') location.href = `${glossaryHref}#${term.dataset.term}`
  if (event.key === 'Escape') pop.classList.remove('open')
})
pop.addEventListener('mouseenter', () => clearTimeout(hideTimer))
pop.addEventListener('mouseleave', hide)

export {}
