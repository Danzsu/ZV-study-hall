import type { sparseIndexCost } from '../lib/sparse-index'

type Cost = ReturnType<typeof sparseIndexCost>

// Dense integer keys 1…n in packed pages. Page and entry numbers are one-based.
export function sparseSearchPath(cost: Cost, records: number, key: number) {
  if (!Number.isSafeInteger(key) || key < 1 || key > records) throw new RangeError('Invalid key')
  const { recordsPerPage, entriesPerPage, dataPages, levels } = cost
  const path = levels.map(({ pages, entries }, i) => {
    const stride = recordsPerPage * entriesPerPage ** i
    const child = Math.ceil(key / stride)
    const page = Math.ceil(child / entriesPerPage)
    const first = (child - 1) * stride + 1
    const lastChild = Math.min(page * entriesPerPage, entries)
    return {
      label: i === levels.length - 1 ? 'Gyökér' : 'Indexszint ' + (i + 1),
      pages, page, first, last: Math.min(child * stride, records),
      entry: child - (page - 1) * entriesPerPage,
      nextKey: child < lastChild ? first + stride : null,
      child,
    }
  }).reverse()
  const page = Math.ceil(key / recordsPerPage)
  const first = (page - 1) * recordsPerPage + 1
  return [...path, { label:'Adatszint', pages:dataPages, page, first,
    last: Math.min(page * recordsPerPage, records), entry:key - first + 1,
    child:null, nextKey:null }]
}
