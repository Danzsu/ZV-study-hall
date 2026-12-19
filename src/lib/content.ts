import type { AstroComponentFactory } from 'astro/runtime/server/index.js'

export type MdxModule = {
  default: AstroComponentFactory
  frontmatter: { title: string; n?: string; minutes?: number; objectives?: string[] }
  getHeadings: () => { depth: number; slug: string; text: string }[]
}
export type GlossaryEntry = {
  id: string; term: string; definition: string; topic: string; n: string; topicTitle: string; anchor: string | null
  also: { topic: string; n: string; topicTitle: string; anchor: string | null }[]
}

const modules = import.meta.glob<MdxModule>('../content/*/*.mdx', { eager: true })
const glossaries = import.meta.glob<GlossaryEntry[]>('../data/*/glossary.json', { eager: true, import: 'default' })

export const noteModule = (subject: string, file: string): MdxModule | undefined => modules[`../content/${subject}/${file}.mdx`]
export const glossaryOf = (subject: string): GlossaryEntry[] => glossaries[`../data/${subject}/glossary.json`] ?? []

/** Sidebar sections: the note's h2 headings. */
export const tocOf = (module: MdxModule | undefined) =>
  (module?.getHeadings() ?? []).filter(h => h.depth === 2).map(h => ({ id: h.slug, text: h.text.replace(/^\d+(\.\d+)*\.?\s+/, '') }))
