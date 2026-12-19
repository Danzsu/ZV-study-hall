// Stable, ASCII anchor id for a glossary term ("Döntési lefedettség" → "dontesi-lefedettseg").
export function termId(term) {
  return term.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
}
