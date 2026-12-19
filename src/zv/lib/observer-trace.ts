export const observers = ['viewer', 'logger'] as const
type Observer = typeof observers[number]

type Frame = {
  action: 'start' | 'subscribe' | 'unsubscribe' | 'notify'
  observer?: Observer
  subscribers: readonly Observer[]
  recipients: readonly Observer[]
}

export function observerTrace(unsubscribeViewer: boolean): Frame[] {
  const subscribers = new Set<Observer>()
  const frames: Frame[] = [{ action: 'start', subscribers: [], recipients: [] }]
  for (const observer of observers) {
    subscribers.add(observer)
    frames.push({ action: 'subscribe', observer, subscribers: [...subscribers], recipients: [] })
  }
  frames.push({ action: 'notify', subscribers: [...subscribers], recipients: [...subscribers] })
  if (unsubscribeViewer) {
    subscribers.delete('viewer')
    frames.push({ action: 'unsubscribe', observer: 'viewer', subscribers: [...subscribers], recipients: [] })
  }
  frames.push({ action: 'notify', subscribers: [...subscribers], recipients: [...subscribers] })
  return frames
}
