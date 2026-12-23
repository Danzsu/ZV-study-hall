import type { AstroComponentFactory } from 'astro/runtime/server/index.js'
import { CARD_FILES } from './card-file.mjs'
import type { CardKind } from './card-round'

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
export type Source = { id: string; title: string; author?: string; url?: string }

const rawNotes = import.meta.glob<string>('../content/*/*.mdx', { eager: true, query: '?raw', import: 'default' })
const sourceLists = import.meta.glob<Source[]>('../data/*/sources.json', { eager: true, import: 'default' })
const sources = new Map(Object.values(sourceLists).flat().map(source => [source.id, source]))
const glossaries = import.meta.glob<GlossaryEntry[]>('../data/*/glossary.json', { eager: true, import: 'default' })

export const noteModule = (subject: string, file: string): MdxModule | undefined => modules[`../content/${subject}/${file}.mdx`]
export const glossaryOf = (subject: string): GlossaryEntry[] => glossaries[`../data/${subject}/glossary.json`] ?? []

export const sourceById = (id: string): Source | undefined => sources.get(id)

/** Sources a note cites, in order of first citation; empty when the note keeps its own <Sources> list. */
export function citedSourcesOf(subject: string, file: string): string[] {
  const raw = rawNotes[`../content/${subject}/${file}.mdx`] ?? ''
  if (raw.includes('<Sources')) return []
  return [...new Set([...raw.matchAll(/<SourceLink id="([^"]+)"/g)].map(match => match[1]))]
}

/** Ids of a subject's memory cards of one kind; empty when it has none. The saved progress is keyed by them. */
export function cardIdsOf(subject: string, kind: CardKind): string[] {
  const raw = rawNotes[`../content/${subject}/${CARD_FILES[kind]}.mdx`] ?? ''
  const ids = [...raw.matchAll(/<Card id="([^"]+)"/g)].map(match => match[1])
  const repeated = ids.find((id, index) => ids.indexOf(id) !== index)
  if (repeated) throw new Error(`Repeated card id in ${subject}/${CARD_FILES[kind]}: ${repeated}`)
  return ids
}
export const hasCards = (subject: string) => cardIdsOf(subject, 'theory').length > 0

/** Sidebar sections: the note's h2 headings, without the folded source list. */
export const tocOf = (module: MdxModule | undefined) =>
  (module?.getHeadings() ?? []).filter(h => h.depth === 2 && !/forrásai$/i.test(h.text)).map(h => ({ id: h.slug, text: h.text.replace(/^\d+(\.\d+)*\.?\s+/, '') }))
