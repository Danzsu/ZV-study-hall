// Sidebar: highlight the section being read, and tick a topic once its end has been reached.
const DONE_KEY = 'zv-done'
const layout = document.querySelector<HTMLElement>('.layout')
const subject = layout?.dataset.subject
const topic = layout?.dataset.topic

const readDone = (): string[] => JSON.parse(localStorage.getItem(DONE_KEY) ?? '[]')
const doneKey = (slug: string) => `${subject}/${slug}`

for (const link of document.querySelectorAll<HTMLAnchorElement>('.toc-topic')) {
  if (readDone().includes(doneKey(link.dataset.topic ?? ''))) link.classList.add('is-done')
}

const links = [...document.querySelectorAll<HTMLAnchorElement>('.toc-sections a')]
const targets = links.map(a => document.getElementById(decodeURIComponent(a.hash.slice(1)))).filter((el): el is HTMLElement => Boolean(el))

let lastActive: HTMLElement | undefined
function updateActive() {
  const line = innerHeight * 0.3
  const passed = targets.filter(el => el.getBoundingClientRect().top < line)
  const active = passed.at(-1) ?? targets[0]
  if (active === lastActive) return
  lastActive = active
  for (const link of links) {
    const on = Boolean(active) && decodeURIComponent(link.hash.slice(1)) === active.id
    link.classList.toggle('active', on)
    const sidebar = link.closest('.sidebar')
    if (on && sidebar) {
      const box = link.getBoundingClientRect(), frame = sidebar.getBoundingClientRect()
      if (box.top < frame.top || box.bottom > frame.bottom) sidebar.scrollTop += box.top - frame.top - frame.height / 3
    }
  }
}
let queued = false
addEventListener('scroll', () => {
  if (queued) return
  queued = true
  requestAnimationFrame(() => { queued = false; updateActive() })
}, { passive: true })
updateActive()

const end = document.querySelector('.pager')
if (end && subject && topic) {
  new IntersectionObserver(([entry], observer) => {
    if (!entry.isIntersecting) return
    const done = new Set(readDone())
    done.add(doneKey(topic))
    localStorage.setItem(DONE_KEY, JSON.stringify([...done]))
    document.querySelector('.toc-current .toc-topic')?.classList.add('is-done')
    observer.disconnect()
  }).observe(end)
}


export {}

// The mobile contents list sits over the page, so close it once a link is chosen.
const mobileToc = document.querySelector<HTMLDetailsElement>('.mobile-toc')
mobileToc?.addEventListener('click', event => {
  if ((event.target as HTMLElement).closest('a')) mobileToc.open = false
})
