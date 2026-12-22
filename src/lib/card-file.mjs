// The memory cards of a subject live beside its notes, but are not part of them: the term marking
// and the note layout leave this file alone.
export const CARD_FILE = '_memokartyak'

export const isCardFile = file => String(file.path ?? file.history?.[0] ?? '').endsWith(`${CARD_FILE}.mdx`)
