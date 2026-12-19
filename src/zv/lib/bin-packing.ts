type PackingBin = { sizes: number[]; remaining: number }
type PackingStep = { size: number; bin: number; opened: boolean; bins: PackingBin[] }

export function firstFitTrace(sizes: readonly number[], capacity: number, decreasing = false): PackingStep[] {
  if (!Number.isSafeInteger(capacity) || capacity < 1 || sizes.some(size => !Number.isSafeInteger(size) || size < 1 || size > capacity)) {
    throw new RangeError('Expected positive integer sizes within the bin capacity')
  }

  const order = decreasing ? sizes.toSorted((a, b) => b - a) : sizes
  const bins: PackingBin[] = []
  return order.map(size => {
    const fit = bins.findIndex(current => current.remaining >= size)
    const opened = fit === -1
    const bin = opened ? bins.length : fit
    if (opened) bins.push({ sizes: [], remaining: capacity })
    bins[bin].sizes.push(size)
    bins[bin].remaining -= size
    return { size, bin, opened, bins: bins.map(current => ({ ...current, sizes: [...current.sizes] })) }
  })
}
