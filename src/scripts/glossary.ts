// Glossary page: free-text and topic filters.
const input = document.getElementById('g-filter') as HTMLInputElement | null
const entries = [...document.querySelectorAll<HTMLElement>('.g-entry')]
const chips = [...document.querySelectorAll<HTMLButtonElement>('.chips .chip')]
const normalize = (s: string) => s.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '')
let topic = 'all'

function apply() {
  const query = normalize(input?.value ?? '')
  for (const entry of entries) {
    const textMatch = !query || normalize(entry.textContent ?? '').includes(query)
    entry.hidden = !(textMatch && (topic === 'all' || entry.dataset.topic === topic))
  }
  for (const section of document.querySelectorAll<HTMLElement>('.g-section')) {
    section.hidden = !section.querySelector('.g-entry:not([hidden])')
  }
}
input?.addEventListener('input', apply)
for (const chip of chips) {
  chip.addEventListener('click', () => {
    topic = chip.dataset.topic ?? 'all'
    chips.forEach(c => c.setAttribute('aria-pressed', String(c === chip)))
    apply()
  })
}

export {}
