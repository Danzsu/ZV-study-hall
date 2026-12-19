const threads = ['A', 'B', 'C'] as const
export type PriorityThread = typeof threads[number]
const priorities = { A: 1, B: 3, C: 2 } as const

export function priorityInversionTrace(inherit: boolean) {
  const remaining = { A: 2, B: 1, C: 3 }
  const duration = remaining.A + remaining.B + remaining.C
  const snapshot = (time: number, ran: PriorityThread | null) => {
    const waiting = remaining.A > 0 && remaining.B > 0
    return {
      time,
      ran,
      remaining: { ...remaining },
      waiting,
      effectiveA: inherit && waiting ? priorities.B : priorities.A,
    }
  }
  const frames = [snapshot(0, null)]

  for (let time = 1; time <= duration; time += 1) {
    const previous = frames[time - 1]
    const rank = { ...priorities, A: previous.effectiveA }
    const ready = threads.filter(thread => remaining[thread] > 0 && (thread !== 'B' || !previous.waiting))
    const next = ready.reduce((best, thread) => rank[thread] > rank[best] ? thread : best)
    remaining[next] -= 1
    frames.push(snapshot(time, next))
  }
  return frames
}
