import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import rehypeKatex from 'rehype-katex'

// KaTeX renames its CSS classes between versions, so the renderer and the stylesheet must match.
test('the stylesheet has a size for the subscripts rehype-katex renders', () => {
  const math = { type: 'element', tagName: 'code', properties: { className: ['math-inline'] }, children: [{ type: 'text', value: 'b_r' }] }
  const tree = { type: 'root', children: [math] }
  rehypeKatex()(tree as never, {} as never)

  const sizing = JSON.stringify(tree).match(/"className":\["([\w-]+)","reset-size6","size3"/)?.[1]
  const css = readFileSync(fileURLToPath(import.meta.resolve('katex/dist/katex.min.css')), 'utf8')
  assert.ok(sizing, 'no resized subscript in the output')
  assert.ok(css.includes(`.${sizing}.reset-size6.size3{font-size:`), `no font size for .${sizing}`)
})
