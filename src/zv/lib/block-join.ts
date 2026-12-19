export function blockJoinCost(outerPages: number, innerPages: number, memoryPages: number) {
  const capacity = memoryPages - 2
  const batches = Math.ceil(outerPages / capacity)
  const innerReads = batches * innerPages
  return { capacity, batches, outerPages, innerPages, innerReads, total: outerPages + innerReads }
}
