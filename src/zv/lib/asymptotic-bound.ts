export type BoundPower = 1 | 2

const cost = (n: number) => 4 * n + 18

export function boundWitness(power: BoundPower, constant: number, threshold: number) {
  if (!Number.isSafeInteger(constant) || constant < 1 || !Number.isSafeInteger(threshold) || threshold < 1) {
    throw new RangeError('The constant and threshold must be positive integers.')
  }
  const compare = (n: number) => ({ n, cost: cost(n), bound: constant * n ** power })
  const chosen = compare(threshold)
  let minimum: number | null
  if (power === 1) {
    minimum = constant > 4 ? Math.max(1, Math.ceil(18 / (constant - 4))) : null
  } else {
    // The positive ratio (4n+18)/n² decreases to zero. Find the first integer that satisfies the bound.
    minimum = 1
    while (constant * minimum ** 2 < cost(minimum)) minimum++
  }
  const points = [threshold > 1 ? threshold - 1 : null, threshold, threshold + 1]
    .filter(n => n !== null).map(compare)
  return { chosen, minimum, points, valid: chosen.cost <= chosen.bound }
}
