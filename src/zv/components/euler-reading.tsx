import { useEffect, useLayoutEffect, useMemo, useRef, type ReactNode } from 'react'
import type { Step } from '@/lib/graph-algorithms'
import styles from './euler-reading.module.css'

function checkpoints(steps: Step[]) {
  const first = steps.findIndex((step, i) => i > 0 && step.edges.includes('walking')
    && !steps[i + 1]?.edges.includes('walking'))
  if (first < 0) return []
  const total = steps[first].edges.length
  const used = steps[first].edges.filter(edge => edge === 'walking').length
  const remaining = total - used
  const next = steps[first + 2]
  return [
    { at: 0, name: 'Fokszámok', text: 'Minden fok páros. Belépés után mindig marad kijárat, amíg vissza nem érsz a részkör elejére.' },
    { at: first, name: 'Első részkör', text: `A szaggatott vonal a most bejárt ${used} élt jelöli. ${remaining ? 'Még ' + remaining + ' él kimaradt.' : 'Minden él belefért az első körbe.'}` },
    ...(remaining ? [{ at: first + 2, name: 'Új részkör', text: `A vastag folytonos vonal a beillesztett részt jelöli. A következő részkör első éle ${next.title}. A közös csúcsból még indult szabad él.` }] : []),
    { at: steps.length - 1, name: 'Kész körséta', text: `Bejárt élek száma: ${total}. A kiindulópont és a végpont azonos. A beszúrás önálló lépés, ilyenkor nem járunk be új élt.` },
  ]
}

export function EulerReading({ steps, index, following, onFollow, onSeek, pause, children }: {
  steps: Step[]
  index: number
  following: boolean
  onFollow: (follow: boolean) => void
  onSeek: (step: number) => void
  pause: (playing: false) => void
  children: ReactNode
}) {
  const cards = useMemo(() => checkpoints(steps), [steps])
  const list = useRef<HTMLDivElement>(null)
  const selected = cards.find(card => card.at === index)
  const guide = useRef<HTMLDivElement>(null)
  const wasFollowing = useRef(false)

  useLayoutEffect(() => {
    const active = document.activeElement
    // The tall narrative collapses when a learner takes over the trace.
    if (wasFollowing.current && !following && active instanceof HTMLElement && guide.current?.contains(active)) {
      active.scrollIntoView({ block: 'nearest', behavior: 'instant' })
    }
    wasFollowing.current = following
  }, [following])

  useEffect(() => {
    if (!following) return
    const root = list.current
    if (!root) return
    let frame = 0
    function sync() {
      frame = 0
      if (!root || !root.getClientRects().length) return
      if (getComputedStyle(root).flexDirection !== 'column') {
        onFollow(false)
        return
      }
      const positions = Array.from(root.children)
      const i = positions.findLastIndex(el => el.getBoundingClientRect().top <= innerHeight * .42)
      onSeek(cards[Math.max(i, 0)].at)
    }
    function request() {
      if (!frame) frame = requestAnimationFrame(sync)
    }
    request()
    window.addEventListener('scroll', request, { passive: true })
    window.addEventListener('resize', request)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', request)
      window.removeEventListener('resize', request)
    }
  }, [following, cards, onSeek, onFollow])

  if (!cards.length) return children
  return <div className={styles.guide} ref={guide}>
    <div className={styles.layout} data-follow={following}>
      <div className={styles.list} ref={list} role="group" aria-label="A körséta állomásai">
        {cards.map(card => <div key={card.at}>
          <button type="button" className="button" aria-current={card === selected ? 'step' : undefined}
            onClick={() => { pause(false); onFollow(false); onSeek(card.at) }}>
            {card.at}. {card.name}
          </button>
          {following && <p>{card.text}</p>}
        </div>)}
        {!following && <div className={styles.caption}>
          {cards.map(card => <p key={card.at} aria-hidden={selected !== card}>{card.text}</p>)}
          {!selected && <p>{steps[index].edges.includes('walking')
            ? 'A pont a most bejárt élen halad a kiemelt csúcs felé. A szaggatott élek a készülő részkörhöz tartoznak.'
            : 'A folytonos, vastag élek már az összefűzött sétához tartoznak. A beszúrás nem fogyaszt új élt.'}</p>}
        </div>}
      </div>
      <div className={styles.stage}>
        <button type="button" className={`button ${styles.follow}`} aria-pressed={following}
          onClick={() => { pause(false); onFollow(!following) }}>
          {following ? 'Görgetés követése bekapcsolva' : 'Követés görgetéssel'}
        </button>
        {children}
      </div>
    </div>
  </div>
}
