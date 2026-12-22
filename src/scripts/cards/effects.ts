// The arcade rewards around an answer: sparks, flying coins, the landing on the pile, the streak banner.
import { sprite } from '../../lib/pixel-sprites'
import { reducedMotion, type Side } from './motion'

export const SPARK_COLORS = {
  known: ['--green', '--green-light', '--gold'],
  unknown: ['--red', '--red-light'],
  finish: ['--green', '--gold', '--accent', '--red'],
}

/** Removes the element when its animation ends, also when the animation is cancelled. */
function playOnce(element: Element, animation: Animation, onEnd?: () => void) {
  animation.finished.then(() => { element.remove(); onEnd?.() }, () => element.remove())
}

export function sparks(root: HTMLElement, origin: Element, colors: string[], count = 18) {
  if (reducedMotion()) return
  const box = origin.getBoundingClientRect()
  for (let i = 0; i < count; i++) {
    const spark = document.createElement('i')
    const size = [6, 8, 12][i % 3]
    const angle = i / count * 2 * Math.PI
    const x = Math.cos(angle) * (60 + Math.random() * 90)
    const y = Math.sin(angle) * 70 - 50
    spark.className = 'spark'
    spark.style.cssText = `left:${box.left + box.width / 2}px;top:${box.top + box.height / 2}px;width:${size}px;height:${size}px;background:var(${colors[i % colors.length]});box-shadow:0 0 0 2px var(--outline)`
    root.append(spark)
    playOnce(spark, spark.animate([
      { transform: `translate(${x * .45}px, ${y * .45}px)` },
      { transform: `translate(${x}px, ${y}px)`, offset: .35, easing: 'cubic-bezier(.5, 0, .9, .6)' },
      { transform: `translate(${x * 1.25}px, ${y + 210}px)`, opacity: 0 },
    ], { duration: 620 + Math.random() * 260, easing: 'ease-out' }))
  }
}

/** Coins jump off `from` and arc into the counter one by one. */
export function flyCoins(root: HTMLElement, from: Element, counter: Element, count: number, onCoin: () => void) {
  const start = from.getBoundingClientRect()
  const end = counter.getBoundingClientRect()
  const dx = end.left - start.left - start.width / 2 + 16
  const dy = end.top - start.top
  for (let i = 0; i < count; i++) {
    const coin = document.createElement('span')
    coin.className = 'spark'
    coin.innerHTML = sprite('coin', 40)
    coin.style.cssText = `left:${start.left + start.width / 2 - 20}px;top:${start.top}px`
    root.append(coin)
    coin.firstElementChild!.animate([{ transform: 'scaleX(1)' }, { transform: 'scaleX(.1)' }, { transform: 'scaleX(1)' }], { duration: 240, iterations: 4, easing: 'steps(6)' })
    const spread = (i - (count - 1) / 2) * 30
    const frames = Array.from({ length: 25 }, (_, step) => {
      const t = step / 24
      const u = t ** 1.7
      const jump = Math.sin(Math.PI * Math.min(1, t * 1.15)) * 74
      return { transform: `translate(${dx * u + spread * Math.sin(Math.PI * t)}px, ${dy * u - jump}px) scale(${1 - .2 * u})` }
    })
    playOnce(coin, coin.animate(frames, { duration: 620, delay: i * 80, fill: 'backwards' }), onCoin)
  }
}

export function landOnPile(pile: HTMLElement, side: Side) {
  const landed = pile.lastElementChild
  if (reducedMotion() || !landed) return
  const turn = getComputedStyle(landed).getPropertyValue('--pile-turn')
  landed.animate([
    { scale: 1.2, rotate: `calc(${side === 'known' ? 3 : -3}deg - ${turn})` }, { scale: .93, rotate: '0deg', offset: .45 }, { scale: 1, rotate: '0deg' },
  ], { duration: 260, easing: 'ease-out' })
  if (side === 'unknown') pile.animate(['0 0', '-7px 0', '6px 0', '-3px 0', '0 0'].map(translate => ({ translate })), { duration: 260, delay: 60 })
  pile.nextElementSibling!.animate([{ scale: 1.45 }, { scale: 1 }], { duration: 300, easing: 'cubic-bezier(.23, 1, .32, 1)' })
}

export function streakBanner(table: HTMLElement, text: string) {
  if (reducedMotion()) return
  const banner = document.createElement('div')
  banner.className = 'streak-banner'
  banner.textContent = text
  table.append(banner)
  playOnce(banner, banner.animate([
    { transform: 'scale(.7) rotate(-6deg)', opacity: 0 }, { transform: 'scale(1.2) rotate(3deg)', opacity: 1, offset: .2 },
    { transform: 'scale(1) rotate(-2deg)', offset: .32 }, { transform: 'scale(1) rotate(-2deg)', opacity: 1, offset: .75 },
    { transform: 'translateY(-34px)', opacity: 0 },
  ], { duration: 1100 }))
}

/** Every button answers with its own gesture: the check pops, the cross shakes. The arrow turns in game.ts. */
export function moveAnswerIcon(button: HTMLElement, side: Side) {
  if (reducedMotion()) return
  const frames = side === 'known'
    ? [{ scale: 1, rotate: '0deg' }, { scale: 1.35, rotate: '-10deg', offset: .35 }, { scale: 1, rotate: '0deg' }]
    : [0, -14, 12, -8, 0].map(angle => ({ rotate: `${angle}deg` }))
  button.querySelector('svg')!.animate(frames, { duration: 320, easing: 'ease-out' })
}
