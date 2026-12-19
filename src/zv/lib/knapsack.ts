import type { DpCell, DpFrame } from './dp-traces'

export type KnapsackItem = { weight: number; value: number }
type KnapsackFrame = DpFrame & { picked: number[] }

export const knapsackLimits = { items: 8, capacity: 15, weight: 99, value: 999 }

export function knapsackTrace(items: readonly KnapsackItem[], capacity: number): KnapsackFrame[] {
  const table = Array.from({ length: items.length + 1 }, (_, row) => Array<number | null>(capacity + 1).fill(row === 0 ? 0 : null))
  const frames: KnapsackFrame[] = []
  const picked: number[] = []

  function record(message: string, active?: DpCell, sources: DpCell[] = []) {
    frames.push({ table: table.map(row => [...row]), message, active, sources, picked: [...picked] })
  }

  record('Tárgyak nélkül minden kapacitásnál 0 az összérték.')
  items.forEach(({ weight, value }, i) => {
    const row = i + 1
    for (let cap = 0; cap <= capacity; cap++) {
      const skip = table[i][cap]!
      const cell: DpCell = [row, cap]
      const above: DpCell = [i, cap]
      const name = `${row}. tárgy`
      if (weight > cap) {
        table[row][cap] = skip
        record(`A(z) ${name} nem fér bele a(z) ${cap} kapacitásba. A fölötte lévő cella ${skip} értékét vesszük át.`, cell, [above])
      } else {
        const remaining = cap - weight
        const take = table[i][remaining]! + value
        table[row][cap] = Math.max(skip, take)
        const reason = take > skip ? 'A felvétel értékesebb.' : take === skip ? 'Az értékek egyenlők, a visszafejtésben a kihagyást választjuk.' : 'A kihagyás értékesebb.'
        record(`A(z) ${name} kihagyása ${skip}, felvétele ${table[i][remaining]} + (${value}) = ${take}. ${reason}`, cell, [above, [i, remaining]])
      }
    }
  })

  let left = capacity
  for (let row = items.length; row > 0; row--) {
    const active: DpCell = [row, left]
    if (table[row][left] === table[row - 1][left]) {
      record(`Visszafejtés: a(z) ${row}. tárgy kimarad, mert nélküle is elérhető ugyanez az érték.`, active, [[row - 1, left]])
    } else {
      picked.unshift(row - 1)
      left -= items[row - 1].weight
      record(`Visszafejtés: a(z) ${row}. tárgy bekerül. A maradék kapacitás ${left}.`, active, [[row - 1, left]])
    }
  }
  record(`A legnagyobb összérték ${table[items.length][capacity]}. ${picked.length
    ? `Bekerült tárgyak: ${picked.map(i => i + 1).join(', ')}.` : 'Egy tárgy sem került be.'}`, [items.length, capacity])
  return frames
}
