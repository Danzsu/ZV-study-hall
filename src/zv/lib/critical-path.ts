export type ScheduleDurations = { specification: number; rules: number; adapter: number; integration: number }

export function criticalPathSchedule({ specification, rules, adapter, integration }: ScheduleDurations) {
  const rulesEnd = specification + rules
  const adapterEnd = specification + adapter
  const integrationStart = Math.max(rulesEnd, adapterEnd)
  const finish = integrationStart + integration
  const rulesLatestStart = integrationStart - rules
  const adapterLatestStart = integrationStart - adapter
  const rows = [
    { activity: 'A', duration: specification, es: 0, lf: Math.min(rulesLatestStart, adapterLatestStart),
      esRule: 'A-nak nincs elődje', lfRule: `min(${rulesLatestStart}, ${adapterLatestStart})` },
    { activity: 'B', duration: rules, es: specification, lf: integrationStart, esRule: 'A EF', lfRule: 'D LS' },
    { activity: 'C', duration: adapter, es: specification, lf: integrationStart, esRule: 'A EF', lfRule: 'D LS' },
    { activity: 'D', duration: integration, es: integrationStart, lf: finish,
      esRule: `max(${rulesEnd}, ${adapterEnd})`, lfRule: 'a projekt befejezése' },
  ].map(row => ({
    ...row, ef: row.es + row.duration, ls: row.lf - row.duration, slack: row.lf - row.duration - row.es,
  }))
  const criticalPaths = [
    ...(rulesEnd === integrationStart ? ['A → B → D'] : []),
    ...(adapterEnd === integrationStart ? ['A → C → D'] : []),
  ]
  return { rows, finish, criticalPaths }
}
