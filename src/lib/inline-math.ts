import katex from 'katex'

const escapeHtml = (text: string) =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

/** Plain text with `$…$` formulas, rendered to HTML (used where text is not MDX, e.g. glossary definitions). */
export function inlineMath(text: string): string {
  return text
    .split(/(\$[^$]+\$)/)
    .map(part =>
      part.length > 2 && part.startsWith('$') && part.endsWith('$')
        ? katex.renderToString(part.slice(1, -1), { throwOnError: false })
        : escapeHtml(part),
    )
    .join('')
}
