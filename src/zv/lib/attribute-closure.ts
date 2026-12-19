export const attributes = ['A', 'B', 'C', 'D'] as const
type Attribute = typeof attributes[number]

export const dependencies = [
  { from: 'A', to: 'B' },
  { from: 'B', to: 'C' },
] as const
type Dependency = typeof dependencies[number]

export function closureTrace(initial: readonly Attribute[]) {
  const known = new Set(initial)
  const steps: { known: Attribute[]; applied?: Dependency }[] = [
    { known: attributes.filter(attribute => known.has(attribute)) },
  ]
  for (;;) {
    const applicable = dependencies.find(({ from, to }) => known.has(from) && !known.has(to))
    if (!applicable) return steps
    known.add(applicable.to)
    steps.push({ known: attributes.filter(attribute => known.has(attribute)), applied: applicable })
  }
}

export function classifyKey(initial: readonly Attribute[]) {
  if (closureTrace(initial).at(-1)?.known.length !== attributes.length) return 'incomplete'
  const canRemoveAttribute = initial.some(attribute =>
    closureTrace(initial.filter(item => item !== attribute)).at(-1)?.known.length === attributes.length,
  )
  return canRemoveAttribute ? 'superkey' : 'candidate'
}

export function traceBinaryDecomposition(left: readonly Attribute[], right: readonly Attribute[]) {
  const common = left.filter(attribute => right.includes(attribute))
  const steps = closureTrace(common)
  const closed = steps[steps.length - 1].known
  return {
    common,
    steps,
    coversLeft: left.every(attribute => closed.includes(attribute)),
    coversRight: right.every(attribute => closed.includes(attribute)),
  }
}
