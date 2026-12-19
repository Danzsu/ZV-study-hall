export const sparseIndexPage = {
  bytes: 4096,
  headerBytes: 96,
  recordBytes: 96,
  slotBytes: 4,
  indexEntryBytes: 20,
}

export function sparseIndexCost(records: number) {
  if (!Number.isSafeInteger(records) || records < 1) throw new RangeError('Expected a positive record count')

  const { bytes, headerBytes, recordBytes, slotBytes, indexEntryBytes } = sparseIndexPage
  const usableBytes = bytes - headerBytes
  const recordsPerPage = Math.floor(usableBytes / (recordBytes + slotBytes))
  const entriesPerPage = Math.floor(usableBytes / indexEntryBytes)
  const dataPages = Math.ceil(records / recordsPerPage)
  const levels = []
  let entries = dataPages
  do {
    const pages = Math.ceil(entries / entriesPerPage)
    levels.push({ entries, pages })
    entries = pages
  } while (entries > 1)

  return { usableBytes, recordsPerPage, entriesPerPage, dataPages, levels,
    coldReads: levels.length + 1, cachedRootReads: levels.length }
}
