// The hills behind the memory cards, drawn once at build time. Colours come from cards.css.

const WIDTH = 640
const HEIGHT = 64
/** Columns between the planned trees; every tree is moved a little from its place. */
const TREE_GAP = 17

type Ridge = number[]

/** A repeatable pseudo-random number between 0 and 1, so that every build draws the same hills. */
const noise = (seed: number) => {
  const value = Math.sin(seed * 127.1 + 311.7) * 43758.5453
  return value - Math.floor(value)
}

/** Rounds to whole pixels and drops the notches that are a single column wide. */
const columns = (heightAt: (x: number) => number): Ridge => {
  const ridge = Array.from({ length: WIDTH }, (_, x) => Math.round(heightAt(x)))
  return ridge.map((height, x) => (ridge[x - 1] === ridge[x + 1] ? ridge[x - 1] : height))
}

const rolling = (base: number, size: number, length: number, shift: number) =>
  columns(x => base + size * Math.sin(x / length + shift) + size * .45 * Math.sin(x / (length * .37) + shift * 2.3))

/** Overlapping peaks with even slopes. */
const mountains = (): Ridge => {
  const peaks = Array.from({ length: 24 }, (_, i) => ({ x: i * 28 + noise(i) * 16, top: 34 + noise(i + 50) * 22 }))
  return columns(x => Math.max(22, ...peaks.map(peak => peak.top - Math.abs(x - peak.x) * .85)))
}

const treePlaces = (seed: number, density: number) =>
  Array.from({ length: Math.floor(WIDTH / TREE_GAP) }, (_, i) => ({ x: Math.round(i * TREE_GAP + noise(seed + i) * 12), size: noise(seed + i + 200) }))
    .filter((_, i) => noise(seed + i + 400) < density)

/** Raises the ridge with the outline of a stepped fir wood. */
const withWood = (ridge: Ridge, seed: number): Ridge => {
  const wood = [...ridge]
  for (let i = 0; i < WIDTH / 5; i++) {
    if (noise(seed + Math.floor(i / 9)) < .4) continue
    const [center, tall] = [Math.round(i * 5 + noise(seed + i) * 3), 5 + Math.round(noise(seed + i + 90) * 5)]
    for (let dx = -3; dx <= 3; dx++) {
      const x = center + dx
      if (x >= 0 && x < WIDTH) wood[x] = Math.max(wood[x], ridge[center] + tall - Math.abs(dx) * 3)
    }
  }
  return wood
}

/** The stripe between two ridges; without `lower` it reaches the bottom of the picture. */
const stripe = (upper: Ridge, lower?: Ridge) => {
  const edge = (ridge: Ridge) => ridge.map((height, x) => (x && height === ridge[x - 1] ? '' : `V${HEIGHT - height}`) + `H${x + 1}`).join('')
  const back = lower
    ? lower.map((_, i) => WIDTH - 1 - i).map(x => `V${HEIGHT - lower[x]}H${x}`).join('')
    : `V${HEIGHT}H0`
  return `M0 ${HEIGHT - upper[0]}${edge(upper)}${back}Z`
}

const lowered = (ridge: Ridge, by: number) => ridge.map(height => height - by)

/** The lower edge of the snow, jagged, along the top of the mountains. */
const snow = (ridge: Ridge) => ridge.map((height, x) => Math.min(height, 45 + Math.abs((x % 7) - 3)))

const fir = (x: number, ground: number, size: number) => {
  const tiers = 3 + Math.round(size * 2)
  const top = HEIGHT - ground - tiers * 4
  let [light, dark] = ['', '']
  for (let row = 0; row < tiers * 4 - 1; row++) {
    const half = 1 + Math.floor(row / 4) + (row % 4)
    light += `M${x - half} ${top + row}h${half}v1h-${half}z`
    dark += `M${x} ${top + row}h${half}v1h-${half}z`
  }
  return { light, dark, trunk: `M${x - 1} ${HEIGHT - ground - 1}h2v3h-2z` }
}

const layer = (name: string, paths: Record<string, string>) =>
  `<svg class="land ${name}" viewBox="0 0 ${WIDTH} ${HEIGHT}" shape-rendering="crispEdges" aria-hidden="true">${Object.entries(paths).map(([tone, d]) => `<path class="${tone}" d="${d}"/>`).join('')}</svg>`

export function landscape(): string {
  const far = mountains()
  const middle = rolling(20, 5, 34, 1)
  const wood = withWood(middle, 7)
  const near = rolling(9, 3, 41, 4)
  const firs = treePlaces(31, .5).map(tree => fir(tree.x, near[Math.min(tree.x, WIDTH - 1)], tree.size))
  return layer('far', { body: stripe(far), rim: stripe(far, snow(far)) })
    + layer('middle', { deep: stripe(wood), body: stripe(middle), rim: stripe(middle, lowered(middle, 1)) })
    + layer('near', {
      trunk: firs.map(tree => tree.trunk).join(''), leaf: firs.map(tree => tree.light).join(''), deep: firs.map(tree => tree.dark).join(''),
      body: stripe(near), rim: stripe(near, lowered(near, 2)),
    })
}
