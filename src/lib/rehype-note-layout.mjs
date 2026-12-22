// Layout rewrites for the imported notes, applied to the MDX tree:
// 1. Inline source citations (<SourceLink>text</SourceLink>) leave the reading text; the sources are
//    listed once at the end of the topic instead. Self-closing <SourceLink /> entries (source lists) stay.
// 2. A code block is paired with the paragraphs that introduce it and the <Reveal> that explains it,
//    so the code and its explanation sit side by side. A <Reveal> that holds code of its own goes under
//    the pair at full width instead, so that code is not squeezed into the text column. Inside an <ExamExample> the solution stays
//    out of the pair: it is drawn as a strip under the exam box.
// 3. On topic pages the chapter-end check folds into a <details>, and the topic's own glossary
//    (<TopicGlossary>) goes right before the last one, or at the end when a topic has none.

import path from 'node:path'
import { isCardFile } from './card-file.mjs'

const MAX_INTRO_PARAGRAPHS = 3

const isWhitespace = node => node.type === 'text' && !node.value.trim()
const isElement = (node, tag) => node.type === 'element' && node.tagName === tag
const isComponent = (node, name) => (node.type === 'mdxJsxFlowElement' || node.type === 'mdxJsxTextElement') && node.name === name
function containsCode(node) {
  return (node.children ?? []).some(child => isElement(child, 'pre') || containsCode(child))
}
const isInlineCitation = node => isComponent(node, 'SourceLink') && node.children?.length > 0
const div = (className, children) => ({ type: 'element', tagName: 'div', properties: { className: [className] }, children })

function textOf(node) {
  if (node.type === 'text') return node.value
  return (node.children ?? []).map(textOf).join('')
}

const strippedParagraphs = new WeakSet()

function removeCitations(parent) {
  const kept = []
  const children = parent.children
  for (let i = 0; i < children.length; i++) {
    const child = children[i]
    if (!isInlineCitation(child)) { kept.push(child); continue }
    strippedParagraphs.add(parent)
    // The space before the citation goes too when punctuation, another citation or the end follows.
    const previous = kept.at(-1)
    const next = children[i + 1]
    const nextStartsTight = !next || isInlineCitation(next) || (next.type === 'text' && /^\s*([.,;:!?)]|$)/.test(next.value))
    if (previous?.type === 'text' && nextStartsTight) previous.value = previous.value.replace(/\s+$/, '')
  }
  parent.children = kept
}

function isEmptyAfterCitations(paragraph) {
  if (!strippedParagraphs.has(paragraph)) return false
  const text = textOf(paragraph).trim()
  return text === '' || /^Források?:?[\s,.;]*$/.test(text)
}

function pairCodeBlocks(parent, inExam) {
  const children = parent.children.filter(node => !isWhitespace(node))
  const result = []
  for (let i = 0; i < children.length; i++) {
    const node = children[i]
    if (!isElement(node, 'pre')) { result.push(node); continue }
    const intro = []
    while (intro.length < MAX_INTRO_PARAGRAPHS && result.length && isElement(result.at(-1), 'p')) intro.unshift(result.pop())
    const explanation = []
    const below = []
    if (!inExam && isComponent(children[i + 1] ?? {}, 'Reveal')) (containsCode(children[i + 1]) ? below : explanation).push(children[++i])
    if (intro.length || explanation.length) {
      result.push(div('code-pair', [div('code-pair-code', [node]), div('code-pair-text', [...intro, ...explanation])]), ...below)
    } else result.push(node, ...below)
  }
  parent.children = result
}

function walk(node, inExam) {
  if (!node.children) return
  const childInExam = inExam || isComponent(node, 'ExamExample')
  for (const child of node.children) walk(child, childInExam)
  if (isElement(node, 'p') || isElement(node, 'li') || isElement(node, 'td')) removeCitations(node)
  node.children = node.children.filter(child => !(isElement(child, 'p') && isEmptyAfterCitations(child)))
  if (node.type === 'root' || node.type === 'mdxJsxFlowElement') pairCodeBlocks(node, childInExam)
}

const CHAPTER_CHECK = /^(Fejezetvégi önellenőrzés|Önellenőrzés megoldással)$/i

function attribute(name, value) {
  return { type: 'mdxJsxAttribute', name, value }
}

function foldChapterChecks(tree, file) {
  const filePath = file.path ?? file.history?.[0]
  if (!filePath) return
  const topic = path.basename(filePath, path.extname(filePath))
  if (topic.startsWith('_')) return
  const subject = path.basename(path.dirname(filePath))
  const glossary = { type: 'mdxJsxFlowElement', name: 'TopicGlossary', attributes: [attribute('subject', subject), attribute('topic', topic)], children: [] }

  const children = tree.children
  const checkStarts = children.flatMap((node, index) => (isElement(node, 'h2') && CHAPTER_CHECK.test(textOf(node).trim()) ? [index] : []))
  if (!checkStarts.length) { children.push(glossary); return }

  const result = []
  let index = 0
  while (index < children.length) {
    if (!checkStarts.includes(index)) { result.push(children[index++]); continue }
    const heading = children[index++]
    const body = []
    // The check ends at the next section or at the topic's source list, which stays unfolded.
    while (index < children.length && !isElement(children[index], 'h2') && !isComponent(children[index], 'Sources')) body.push(children[index++])
    if (checkStarts.at(-1) === children.indexOf(heading)) result.push(glossary)
    result.push({
      type: 'element', tagName: 'details', properties: { className: ['chapter-check'] },
      children: [{ type: 'element', tagName: 'summary', properties: {}, children: [heading] }, div('chapter-check-body', body)],
    })
  }
  tree.children = result
}

export default function rehypeNoteLayout() {
  return (tree, file) => {
    if (isCardFile(file)) return
    walk(tree, false)
    foldChapterChecks(tree, file)
  }
}
