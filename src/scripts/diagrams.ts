// Renders Mermaid diagrams when they come near the viewport, in the current arcade palette.
// Mermaid is loaded only on pages that have a diagram, and only once.
type Mermaid = typeof import('mermaid')['default']
let mermaid: Promise<Mermaid> | undefined
let counter = 0

// Custom properties hold light-dark(...) values; a probe element resolves them to rgb() Mermaid can parse.
function palette() {
  const probe = document.createElement('span')
  probe.hidden = true
  document.body.append(probe)
  const v = (name: string) => {
    probe.style.color = `var(${name})`
    return getComputedStyle(probe).color
  }
  const colors = {
    background: v('--surface'), primaryColor: v('--wash'), primaryTextColor: v('--text'), primaryBorderColor: v('--control-border'),
    lineColor: v('--muted'), secondaryColor: v('--surface-2'), tertiaryColor: v('--surface'), textColor: v('--text'),
    fontFamily: 'system-ui, sans-serif', fontSize: '15px',
    // xychart ignores the general colours and falls back to a pale default palette.
    xyChart: {
      backgroundColor: v('--surface-2'), titleColor: v('--text'), dataLabelColor: v('--surface'),
      xAxisLabelColor: v('--text'), xAxisTitleColor: v('--text'), xAxisTickColor: v('--muted'), xAxisLineColor: v('--muted'),
      yAxisLabelColor: v('--text'), yAxisTitleColor: v('--text'), yAxisTickColor: v('--muted'), yAxisLineColor: v('--muted'),
      plotColorPalette: [v('--accent'), v('--muted'), v('--control-border')].join(','),
    },
  }
  probe.remove()
  return colors
}

async function load() {
  mermaid ??= import('mermaid').then(({ default: m }) => m)
  return mermaid
}

async function render(figure: HTMLElement) {
  const source = figure.querySelector<HTMLElement>('.diagram-source')?.textContent ?? ''
  const canvas = figure.querySelector<HTMLElement>('.diagram-canvas')!
  try {
    const m = await load()
    m.initialize({ startOnLoad: false, securityLevel: 'strict', theme: 'base', themeVariables: palette(), flowchart: { htmlLabels: true } })
    const { svg } = await m.render(`diagram-${++counter}`, source)
    canvas.innerHTML = svg
    figure.dataset.rendered = 'true'
  } catch (error) {
    figure.dataset.rendered = 'error'
    console.warn('Diagram render failed', error)
  }
}

const figures = [...document.querySelectorAll<HTMLElement>('.diagram')]
const observer = new IntersectionObserver(async entries => {
  for (const entry of entries) {
    if (!entry.isIntersecting) continue
    observer.unobserve(entry.target)
    await render(entry.target as HTMLElement)
  }
}, { rootMargin: '400px 0px' })
figures.forEach(f => observer.observe(f))

// Theme switch: re-render what is already drawn, one after another (Mermaid is not re-entrant).
document.addEventListener('zv:theme', async () => {
  for (const f of figures.filter(f => f.dataset.rendered)) await render(f)
})

export {}
