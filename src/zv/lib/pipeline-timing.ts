export function pipelineTiming(durations: readonly [number, number, number], itemCount: number) {
  const stageAvailableAt = [0, 0, 0]
  return Array.from({ length: itemCount }, () => {
    let readyAt = 0
    return durations.map((duration, stage) => {
      const start = Math.max(readyAt, stageAvailableAt[stage])
      const end = start + duration
      stageAvailableAt[stage] = end
      readyAt = end
      return { start, end }
    })
  })
}
