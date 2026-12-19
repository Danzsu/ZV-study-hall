export type BTreePage = { id: number, records: readonly number[] } | { id: number, children: readonly BTreePage[] }

type Frame = {
  tree: BTreePage
  active: readonly number[]
  title: string
  detail: string
}

export const bTreeSample = [4, 8, 7, 1] as const
export const bTreeDeletionSample = [8, 7, 6, 4, 1, 2] as const

function maximum(page: BTreePage): number | undefined {
  if ('records' in page) return page.records.at(-1)
  for (let index = page.children.length - 1; index >= 0; index--) {
    const key = maximum(page.children[index])
    if (key !== undefined) return key
  }
}

export function bTreeSeparators(page: BTreePage) {
  return 'records' in page ? [] : page.children.slice(0, -1).map(maximum)
}

function atPath(page: BTreePage, path: readonly number[]): BTreePage {
  return path.reduce((current, index) => {
    if ('records' in current) throw new Error('Leaf has no child pages')
    return current.children[index]
  }, page)
}

function replaceChildren(page: BTreePage, path: readonly number[], replacements: readonly BTreePage[]): BTreePage[] {
  if (!path.length) return [...replacements]
  if ('records' in page) throw new Error('Leaf has no child pages')
  const [index, ...rest] = path
  return [{ ...page, children: [
    ...page.children.slice(0, index),
    ...replaceChildren(page.children[index], rest, replacements),
    ...page.children.slice(index + 1),
  ] }]
}

function childIndex(page: BTreePage, key: number) {
  const separators = bTreeSeparators(page)
  const found = separators.findIndex(separator => separator !== undefined && key <= separator)
  return found < 0 ? separators.length : found
}

export function bTreeTrace(keys: readonly number[]): Frame[] {
  let tree: BTreePage = { id: 1, records: [2, 6] }
  let nextId = 2
  const frames: Frame[] = []
  function record(title: string, detail: string, active: readonly number[]) {
    frames.push({ tree, active, title, detail })
  }
  record('Kezdőállapot', 'A gyökér egyben levél, két rekorddal.', [tree.id])
  for (const key of keys) {
    let page = atPath(tree, [])
    let path: number[] = []
    while ('children' in page) {
      const separators = bTreeSeparators(page)
      const index = childIndex(page, key)
      record(`${key} útja a levél felé`, `A(z) ${page.id}. lap [${separators.join(', ')}] útjelzői a(z) ${page.children[index].id}. lapra irányítanak.`, [page.id, page.children[index].id])
      path.push(index)
      page = page.children[index]
    }

    const records = [...page.records, key].sort((a, b) => a - b)
    tree = replaceChildren(tree, path, [{ ...page, records }])[0]
    record(`${key} beszúrása`, records.length > 2
      ? 'Három rekord került a levélbe. A lapot ketté kell választani.'
      : 'A rekord elfér a levélben. A belső útjelzők a gyerekek kulcsai szerint frissülnek.', [page.id])

    for (;;) {
      const overflow = atPath(tree, path)
      const leaf = 'records' in overflow
      if (leaf ? overflow.records.length <= 2 : overflow.children.length <= 3) break
      const rightId = nextId++
      const [left, right]: [BTreePage, BTreePage] = leaf
        ? [{ ...overflow, records: overflow.records.slice(0, 2) }, { id: rightId, records: overflow.records.slice(2) }]
        : [{ ...overflow, children: overflow.children.slice(0, 2) }, { id: rightId, children: overflow.children.slice(2) }]
      const separator = maximum(left)
      const splitName = leaf ? 'Levél szétvágása' : 'Belső lap szétvágása'
      if (!path.length) {
        tree = { id: nextId++, children: [left, right] }
        record('Új gyökér', `${splitName}. Az új gyökér elválasztója ${separator}, a bal részfa legnagyobb kulcsa.`, [tree.id, left.id, right.id])
        break
      }

      tree = replaceChildren(tree, path, [left, right])[0]
      path = path.slice(0, -1)
      const parent = atPath(tree, path)
      const overflowsParent = 'children' in parent && parent.children.length > 3
      record(splitName, `Az új elválasztó ${separator}. ${overflowsParent
        ? 'A szülőnek négy gyermeke lett, ezért a szülőt is ketté kell választani.'
        : 'A két lap elfér a szülő mutatói között.'}`, [left.id, right.id, parent.id])
    }
  }
  return frames
}

function occupancy(page: BTreePage) {
  return 'records' in page ? page.records.length - 1 : page.children.length - 2
}

function redistribute(left: BTreePage, right: BTreePage, leftSize: number): [BTreePage, BTreePage] {
  if ('records' in left && 'records' in right) {
    const records = [...left.records, ...right.records]
    return [{ ...left, records: records.slice(0, leftSize) }, { ...right, records: records.slice(leftSize) }]
  }
  if ('children' in left && 'children' in right) {
    const children = [...left.children, ...right.children]
    return [{ ...left, children: children.slice(0, leftSize) }, { ...right, children: children.slice(leftSize) }]
  }
  throw new Error('Sibling pages must be at the same depth')
}

function pageSize(page: BTreePage) {
  return 'records' in page ? page.records.length : page.children.length
}

export function bTreeDeletionTrace(keys: readonly number[], initial = bTreeTrace(bTreeSample).at(-1)!.tree): Frame[] {
  let tree = initial
  const frames: Frame[] = []
  function record(title: string, detail: string, active: readonly number[]) {
    frames.push({ tree, active, title, detail })
  }
  record('A törlés kezdőállapota', 'A törlés a megjelenített fából indul.', [tree.id])
  for (const key of keys) {
    let page = atPath(tree, [])
    let path: number[] = []
    while ('children' in page) {
      const index = childIndex(page, key)
      const child = page.children[index]
      record(`${key} keresése`, `A(z) ${page.id}. lap útjelzői a(z) ${child.id}. lapra irányítanak.`, [page.id, child.id])
      path.push(index)
      page = child
    }

    if (!page.records.includes(key)) {
      record('A kulcs hiányzik', `${key} nincs a(z) ${page.id}. levélben. A fa változatlan.`, [page.id])
      continue
    }
    const records = page.records.filter(recordKey => recordKey !== key)
    tree = replaceChildren(tree, path, [{ ...page, records }])[0]
    record(`${key} törlése`, !path.length && !records.length ? 'A fa kiürült.'
      : records.length ? 'A levélben maradt rekord. Az útjelzők az új maximumok szerint frissülnek.'
      : 'A levél kiürült. A vele közös szülő alatti szomszédok közt keresünk átadható rekordot.', [page.id])

    while (path.length) {
      const target = atPath(tree, path)
      if (occupancy(target) >= 0) break
      const parentPath = path.slice(0, -1)
      const parent = atPath(tree, parentPath)
      if ('records' in parent) throw new Error('Leaf has no child pages')
      const index = path.at(-1)!
      const left = parent.children[index - 1]
      const right = parent.children[index + 1]
      const fromLeft = left && occupancy(left) > 0
      const fromRight = right && occupancy(right) > 0
      const start = index - (fromLeft || (!fromRight && left) ? 1 : 0)
      const siblings = parent.children.slice(start, start + 2)
      const [a, b] = siblings
      if (fromLeft || fromRight) {
        const [newLeft, newRight] = redistribute(a, b, pageSize(a) + (fromLeft ? -1 : 1))
        tree = replaceChildren(tree, parentPath, [{ ...parent,
          children: [...parent.children.slice(0, start), newLeft, newRight, ...parent.children.slice(start + 2)],
        }])[0]
        const donor = fromLeft ? a : b
        const transferred = 'records' in donor
          ? `a(z) ${fromLeft ? donor.records.at(-1) : donor.records[0]} rekordot`
          : `a(z) ${(fromLeft ? donor.children.at(-1) : donor.children[0])!.id}. lap mutatóját`
        record('Kölcsönzés a testvértől', `A(z) ${donor.id}. lap átadja ${transferred} a(z) ${target.id}. lapnak. A szülő útjelzője is frissül.`, [a.id, b.id, parent.id])
        break
      }

      const [merged] = redistribute(a, b, pageSize(a) + pageSize(b))
      const children = [...parent.children.slice(0, start), merged, ...parent.children.slice(start + 2)]
      tree = replaceChildren(tree, parentPath, [{ ...parent, children }])[0]
      record('Lapok összefésülése', `A(z) ${a.id}. és ${b.id}. lap tartalma egy lapra kerül. A szülőnek eggyel kevesebb gyereke marad.`, [merged.id, parent.id])
      if (parentPath.length === 0 && children.length === 1) {
        tree = merged
        record('A gyökér zsugorodik', 'Az egyetlen megmaradt gyermeklap lesz az új gyökér. A fa eggyel alacsonyabb.', [tree.id])
        break
      }
      path = parentPath
    }
  }
  return frames
}
