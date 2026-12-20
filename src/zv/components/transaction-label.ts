const subscriptDigits = '₀₁₂₃₄₅₆₇₈₉'

// The transaction labs read and compute with plain T1 names but show T₁, as the lesson text does.
export function withSubscripts(text: string) {
  return text.replace(/\bT(\d+)/g, (_, digits: string) => 'T' + [...digits].map(digit => subscriptDigits[Number(digit)]).join(''))
}
