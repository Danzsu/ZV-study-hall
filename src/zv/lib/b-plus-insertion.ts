export const bPlusInsertKeys = [7, 15, 25] as const

type Frame = {
  title: string
  message: string
  root: number[]
  leaves: number[][]
  activeLeaves: number[]
  children?: { separators: number[], leafCount: number }[]
}

export function bPlusInsertionTrace(key: typeof bPlusInsertKeys[number]): Frame[] {
  const leaves = [[2, 6, 9], [12, 16, 19], [24, 28]]
  const root = leaves.slice(1).map(leaf => leaf[0])
  const target = root.filter(separator => key >= separator).length
  const steps: Frame[] = [{
    title: 'A levél megkeresése',
    message: `A gyökér elválasztói a ${target + 1}. levélhez irányítják a ${key} kulcsot. Egyenlőségnél a jobb oldali ágat választjuk.`,
    root, leaves, activeLeaves: [target],
  }]

  const inserted = [...leaves[target], key].sort((a, b) => a - b)
  const filledLeaves = leaves.map((leaf, index) => index === target ? inserted : leaf)
  const overflow = inserted.length > 3
  steps.push({
    title: 'Beszúrás a levélbe',
    message: overflow
      ? 'A levélben négy kulcs lett, de három fér el. A lapot két levélre kell bontani.'
      : 'A három kulcs elfér a levélben. A gyökér elválasztói és a fa magassága változatlan.',
    root, leaves: filledLeaves, activeLeaves: [target],
  })
  if (!overflow) return steps

  const right = inserted.slice(2)
  const splitLeaves = [...leaves.slice(0, target), inserted.slice(0, 2), right, ...leaves.slice(target + 1)]
  const activeLeaves = [target, target + 1]
  steps.push({
    title: 'Levélhasítás',
    message: `A két új levélben két-két kulcs van. A jobb levél első kulcsa ${right[0]}, ezt másoljuk majd a szülőbe. A levéllánc már az új sorrendet mutatja.`,
    root, leaves: splitLeaves, activeLeaves,
  })

  const expandedRoot = splitLeaves.slice(1).map(leaf => leaf[0])
  steps.push({
    title: 'Az elválasztó másolása',
    message: `A ${right[0]} kulcs a levélben is megmarad. A gyökérnek négy gyerekmutatója lett, de legfeljebb hármat tárolhat.`,
    root: expandedRoot, leaves: splitLeaves, activeLeaves,
  })
  steps.push({
    title: 'Új gyökér',
    message: `A ${expandedRoot[1]} elválasztó felkerül az új gyökérbe. A régi gyökér két lapra válik szét, mindkettő két levélre mutat. A fa egy szinttel magasabb.`,
    root: [expandedRoot[1]], leaves: splitLeaves, activeLeaves,
    children: [{ separators: expandedRoot.slice(0, 1), leafCount: 2 }, { separators: expandedRoot.slice(2), leafCount: 2 }],
  })
  return steps
}
