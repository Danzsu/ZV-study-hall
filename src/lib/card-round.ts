// Which cards a memory card round holds, and what the browser remembers between rounds.
// No DOM here, so tests/card-round.test.ts can run it in Node.

export const MIXED = 'mixed'
export const ROUND_SIZES = [10, 15, 20]

/** `theory` cards sum up a topic, `method` cards teach how to solve a type of exam task. */
export type CardKind = 'theory' | 'method'
export type Choice = { kind: CardKind; size: number }
export const DEFAULT_CHOICE: Choice = { kind: 'theory', size: 15 }

export type Progress = Record<string, { known: boolean; at: number }>
type CardInfo = { id: string; freq: number }

export function shuffle<T>(items: T[], random: () => number = Math.random): T[] {
  const result = [...items]
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]]
  }
  return result
}

/** The progress is saved under this key. Theory cards came first, so theirs has no kind in it. */
export const cardKey = (deck: string, kind: CardKind, card: string) => (kind === 'theory' ? `${deck}/${card}` : `${deck}/${kind}/${card}`)

/** The cards of one kind in a deck; the mixed deck holds those of every subject. */
export const cardsIn = <T extends { deck: string; kind: CardKind }>(cards: T[], deck: string, kind: CardKind) =>
  cards.filter(card => card.kind === kind && (deck === MIXED || card.deck === deck))

function parseJson(raw: string | null): any {
  try { return JSON.parse(raw ?? 'null') } catch { return null }
}

/** Reads the last choice made in the menu, or the default when there is none or it is damaged. */
export function parseChoice(raw: string | null): Choice {
  const { kind, size } = parseJson(raw) ?? {}
  return (kind === 'theory' || kind === 'method') && ROUND_SIZES.includes(size) ? { kind, size } : DEFAULT_CHOICE
}

/** Reads saved progress, dropping entries that are damaged. */
export function parseProgress(raw: string | null): Progress {
  const saved: unknown = parseJson(raw)
  if (typeof saved !== 'object' || saved === null || Array.isArray(saved)) return {}
  return Object.fromEntries(Object.entries(saved).filter(([, entry]) =>
    typeof entry?.known === 'boolean' && Number.isFinite(entry?.at))) as Progress
}

export const knownCount = (ids: string[], progress: Progress) => ids.filter(id => progress[id]?.known).length
export const answeredCount = (ids: string[], progress: Progress) => ids.filter(id => progress[id]).length

export function forgetCards(ids: string[], progress: Progress): Progress {
  const forgotten = new Set(ids)
  return Object.fromEntries(Object.entries(progress).filter(([id]) => !forgotten.has(id)))
}

/** Not-yet-known cards first, then unseen ones by exam frequency, then known ones, longest unseen first. */
export function pickRound(cards: CardInfo[], progress: Progress, size: number, random: () => number = Math.random): string[] {
  const rank = ({ id }: CardInfo) => (progress[id] ? (progress[id].known ? 2 : 0) : 1)
  // Shuffling before the stable sort keeps equally frequent cards from always coming in the same order.
  const queue = shuffle(cards, random).sort((a, b) => rank(a) - rank(b)
    || (rank(a) === 1 ? b.freq - a.freq : progress[a.id].at - progress[b.id].at))
  return shuffle(queue.slice(0, size).map(card => card.id), random)
}
