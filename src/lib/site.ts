import subjects from '../data/subjects.json'

export type Topic = { n: string; slug: string; title: string; minutes: number; labs: number }
export type Subject = (typeof subjects)[number] & { topics: Topic[] }

export const SUBJECTS = subjects as Subject[]

/** Prefixes a site-relative path with the configured base ("/" locally, "/ZV-study-hall/" on Pages). */
export function withBase(path = ''): string {
  return `${import.meta.env.BASE_URL.replace(/\/$/, '')}/${path.replace(/^\//, '')}`
}

export function subjectBySlug(slug: string): Subject {
  const subject = SUBJECTS.find(s => s.slug === slug)
  if (!subject) throw new Error(`Unknown subject: ${slug}`)
  return subject
}

const SUBJECT_ART: Record<string, string> = { db: 'databases', tech: 'techniques', st: 'technology', alg: 'algorithms' }
const TOPIC_ART = ['workshop', 'prism', 'archive', 'bridges', 'beacon', 'harbor', 'terraces', 'viaduct', 'labyrinth', 'treehouse']

/** Inline CSS variables for an `.art-bg` element. */
export function subjectArt(subject: Subject): string {
  const name = SUBJECT_ART[subject.art]
  return `--day:url(${withBase(`lands/${name}-day-desktop.webp`)});--night:url(${withBase(`lands/${name}-night-desktop.webp`)})`
}

/** The landing page's picture, also the default footer. */
export const hubArt = `--day:url(${withBase('lands/hub-day-desktop.webp')});--night:url(${withBase('lands/hub-night-desktop.webp')})`

export function topicArt(index: number): string {
  const name = TOPIC_ART[index % TOPIC_ART.length]
  return `--day:url(${withBase(`lands/topic-${name}-day.webp`)});--night:url(${withBase(`lands/topic-${name}-night.webp`)})`
}

/** Topic page URL; the intro ("index") is the subject's root page. */
export const topicHref = (subject: string, topic: string) => withBase(topic === 'index' ? `${subject}/` : `${subject}/${topic}/`)
