export function comparePlans(n: number) {
  const costX = 540 * n
  const sortY = 9 * n * Math.log2(n)
  const pairsY = 2 * n ** 2
  const costY = sortY + pairsY
  const perRecordY = 9 * Math.log2(n) + 2 * n
  return { costX, costY, sortY, pairsY, perRecordY, ratio: costX / costY,
    cheaper: costX === costY ? 'equal' : costX < costY ? 'X' : 'Y' } as const
}

// 2n alone reaches 540 at 270, and 9 log₂(n) + 2n is strictly increasing.
export const planCrossing = Array.from({ length: 270 }, (_, index) => index + 1)
  .find(n => comparePlans(n).cheaper === 'X')!
