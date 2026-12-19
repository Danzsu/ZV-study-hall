// Subject-scoped search on the Pagefind index built after `astro build` (absent in `astro dev`).
type PagefindResult = { data: () => Promise<{ url: string; excerpt: string; meta: { title?: string }; sub_results?: { title: string; url: string; excerpt: string }[] }> }
type Pagefind = { search: (q: string, o: object) => Promise<{ results: PagefindResult[] }> }

const box = document.querySelector<HTMLElement>('.search')
const input = document.getElementById('search-input') as HTMLInputElement | null
const list = document.getElementById('search-results') as HTMLElement | null
const subject = box?.dataset.subject
const base = document.body.dataset.base ?? '/'

let pagefind: Pagefind | null | undefined
async function loadPagefind() {
  if (pagefind !== undefined) return pagefind
  try {
    const url = `${base}pagefind/pagefind.js`
    pagefind = (await import(/* @vite-ignore */ url)) as Pagefind
  } catch {
    pagefind = null
  }
  return pagefind
}

let activeIndex = -1
let requestId = 0

async function render() {
  if (!input || !list) return
  const query = input.value.trim()
  if (!query) { list.classList.remove('open'); return }
  const id = ++requestId
  const engine = await loadPagefind()
  if (id !== requestId) return
  if (!engine) {
    list.innerHTML = '<div class="search-empty">A kereső a buildelt oldalon működik (pnpm build).</div>'
    list.classList.add('open')
    return
  }
  const { results } = await engine.search(query, { filters: { subject } })
  const pages = await Promise.all(results.slice(0, 6).map(r => r.data()))
  if (id !== requestId) return
  const hits = pages.flatMap(page => {
    const subs = (page.sub_results ?? []).slice(0, 3)
    return subs.length ? subs.map(sub => ({ title: sub.title, url: sub.url, where: page.meta.title ?? '', excerpt: sub.excerpt }))
      : [{ title: page.meta.title ?? page.url, url: page.url, where: '', excerpt: page.excerpt }]
  }).slice(0, 10)
  activeIndex = hits.length ? 0 : -1
  list.innerHTML = hits.length
    ? hits.map((hit, i) => `<a href="${hit.url}" class="${i === 0 ? 'active' : ''}">${hit.title}<small>${hit.where ? `${hit.where} · ` : ''}${hit.excerpt}</small></a>`).join('')
    : '<div class="search-empty">Nincs találat ebben a tárgyban.</div>'
  list.classList.add('open')
}

input?.addEventListener('input', render)
input?.addEventListener('focus', () => { if (input.value) render() })
input?.addEventListener('keydown', event => {
  const items = [...(list?.querySelectorAll('a') ?? [])]
  if ((event.key === 'ArrowDown' || event.key === 'ArrowUp') && items.length) {
    event.preventDefault()
    activeIndex = (activeIndex + (event.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length
    items.forEach((a, i) => a.classList.toggle('active', i === activeIndex))
  } else if (event.key === 'Enter' && items[activeIndex]) {
    location.href = items[activeIndex].href
  } else if (event.key === 'Escape') {
    input.blur()
    list?.classList.remove('open')
  }
})
document.addEventListener('click', event => { if (!(event.target as Element).closest('.search')) list?.classList.remove('open') })
document.addEventListener('keydown', event => {
  if (event.key === '/' && !(event.target as Element).closest('input, textarea, select')) { event.preventDefault(); input?.focus() }
})

export {}
