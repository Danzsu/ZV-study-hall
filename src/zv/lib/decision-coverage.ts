export const bookingCases = [
  { score: 40, late: false },
  { score: 60, late: false },
  { score: 50, late: true },
  { score: 40, late: true },
] as const

type Booking = { score: number; late: boolean }
type Decision = 'threshold' | 'late'
type Outcome = `${Decision}:${boolean}`
type DecisionPath = `${boolean}:${boolean}`

export function bookingPath({ score, late }: Booking): DecisionPath {
  return `${score >= 50}:${late}`
}

export type DecisionCoverageFrame = {
  covered: ReadonlySet<Outcome>
  paths: number
  visitedPaths: ReadonlySet<DecisionPath>
  current?: { booking: Booking; decision: Decision; value: boolean; isNew: boolean }
}

export function decisionCoverageTrace(cases: readonly Booking[]): DecisionCoverageFrame[] {
  const covered = new Set<Outcome>()
  const paths = new Set<DecisionPath>()
  const steps: DecisionCoverageFrame[] = [{ covered: new Set(), paths: 0, visitedPaths: new Set() }]
  for (const booking of cases) {
    const threshold = booking.score >= 50
    const decisions = [['threshold', threshold], ['late', booking.late]] as const
    for (const [decision, value] of decisions) {
      const outcome: Outcome = `${decision}:${value}`
      const isNew = !covered.has(outcome)
      covered.add(outcome)
      if (decision === 'late') paths.add(bookingPath(booking))
      steps.push({ covered: new Set(covered), paths: paths.size, visitedPaths: new Set(paths),
        current: { booking, decision, value, isNew } })
    }
  }
  return steps
}
