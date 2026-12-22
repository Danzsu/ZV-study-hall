// Marks glossary terms in prose as <span class="term" data-term="id">. Which mention counts as the
// first one is decided in the browser, in reading order (see src/scripts/terms.ts).
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { isCardFile } from './card-file.mjs'

const PROSE_PARENTS = new Set(['p', 'li', 'td', 'th', 'dd'])
const SKIP_ELEMENTS = new Set(['a', 'code', 'pre', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'button', 'svg', 'math', 'script', 'style'])
const SKIP_COMPONENTS = new Set(['Term', 'SourceLink', 'LessonLink', 'Diagram', 'Figure', 'FrameSequence', 'Attachment', 'Video'])
const MAX_SUFFIX = 7 // Hungarian case endings: "V-modell|ben", "inkrementum|ot"

const cache = new Map()
function matchersFor(subject) {
  if (cache.has(subject)) return cache.get(subject)
  const file = join(process.cwd(), 'src/data', subject, 'glossary.json')
  const entries = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : []
  const matchers = entries
    .filter(entry => entry.term.length >= 4)
    .sort((a, b) => b.term.length - a.term.length)
    .map(entry => {
      const escaped = entry.term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
      const caseSensitive = entry.term === entry.term.toUpperCase()
      return { id: entry.id, pattern: new RegExp(`(?<![\\p{L}\\p{N}])${escaped}\\p{L}{0,${MAX_SUFFIX}}(?![\\p{L}\\p{N}])`, caseSensitive ? 'u' : 'iu') }
    })
  cache.set(subject, matchers)
  return matchers
}

function hasClass(node, name) {
  const value = node.properties?.className
  return Array.isArray(value) ? value.includes(name) : value === name
}

function splitText(value, matchers) {
  const pieces = []
  let rest = value
  while (rest) {
    let best = null
    for (const m of matchers) {
      const found = m.pattern.exec(rest)
      if (found && (!best || found.index < best.index)) best = { index: found.index, text: found[0], id: m.id }
    }
    if (!best) { pieces.push({ type: 'text', value: rest }); break }
    if (best.index) pieces.push({ type: 'text', value: rest.slice(0, best.index) })
    pieces.push({ type: 'element', tagName: 'span', properties: { className: ['term'], dataTerm: best.id }, children: [{ type: 'text', value: best.text }] })
    rest = rest.slice(best.index + best.text.length)
  }
  return pieces
}

function walk(node, matchers, inProse) {
  if (!node.children) return
  const next = []
  for (const child of node.children) {
    if (child.type === 'text' && inProse) { next.push(...splitText(child.value, matchers)); continue }
    if (child.type === 'element') {
      if (SKIP_ELEMENTS.has(child.tagName) || hasClass(child, 'katex') || hasClass(child, 'term')) { next.push(child); continue }
      walk(child, matchers, inProse || PROSE_PARENTS.has(child.tagName))
    } else if (child.type === 'mdxJsxFlowElement' || child.type === 'mdxJsxTextElement') {
      if (!SKIP_COMPONENTS.has(child.name)) walk(child, matchers, inProse)
    } else if (child.children) {
      walk(child, matchers, inProse)
    }
    next.push(child)
  }
  node.children = next
}

export default function rehypeTerms() {
  return (tree, file) => {
    const path = String(file.path ?? file.history?.[0] ?? '').replace(/\\/g, '/')
    const subject = /src\/content\/([^/]+)\//.exec(path)?.[1]
    if (!subject || isCardFile(file)) return
    const matchers = matchersFor(subject)
    if (matchers.length) walk(tree, matchers, false)
  }
}
