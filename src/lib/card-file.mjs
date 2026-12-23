// The memory cards of a subject live beside its notes, but are not part of them: the term marking
// and the note layout leave these files alone.
export const CARD_FILES = { theory: '_memokartyak', method: '_feladatkartyak' }

export const isCardFile = file => Object.values(CARD_FILES).some(name => String(file.path ?? file.history?.[0] ?? '').endsWith(`${name}.mdx`))
