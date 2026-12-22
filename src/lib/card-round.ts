// Which cards a memory card round holds, and what the browser remembers between rounds.
// No DOM here, so tests/card-round.test.ts can run it in Node.

export const ROUND_SIZE = 18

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

/** Reads saved progress, dropping entries that are damaged. */
export function parseProgress(raw: string | null): Progress {
  let saved: unknown
  try { saved = JSON.parse(raw ?? '{}') } catch { return {} }
  if (typeof saved !== 'object' || saved === null || Array.isArray(saved)) return {}
  return Object.fromEntries(Object.entries(saved).filter(([, entry]) =>
    typeof entry?.known === 'boolean' && Number.isFinite(entry?.at))) as Progress
}

export const knownCount = (ids: string[], progress: Progress) => ids.filter(id => progress[id]?.known).length

/** Not-yet-known cards first, then unseen ones by exam frequency, then known ones, longest unseen first. */
export function pickRound(cards: CardInfo[], progress: Progress, random: () => number = Math.random): string[] {
  const rank = ({ id }: CardInfo) => (progress[id] ? (progress[id].known ? 2 : 0) : 1)
  // Shuffling before the stable sort keeps equally frequent cards from always coming in the same order.
  const queue = shuffle(cards, random).sort((a, b) => rank(a) - rank(b)
    || (rank(a) === 1 ? b.freq - a.freq : progress[a.id].at - progress[b.id].at))
  return shuffle(queue.slice(0, ROUND_SIZE).map(card => card.id), random)
}
