type Slot = number | 'deleted' | null
type Operation = 'search' | 'insert'
type Result = 'found' | 'missing' | 'inserted' | 'full'

export type ProbeStep = {
  slots: readonly Slot[]
  address?: number
  firstDeleted?: number
  result?: Result
  title: string
  detail: string
}

export function hashProbeTrace(key: number, operation: Operation, preserveMarker: boolean): ProbeStep[] {
  const slots: Slot[] = Array.from({ length: 11 }, () => null)
  slots[8] = 8
  slots[9] = preserveMarker ? 'deleted' : null
  slots[10] = 30

  const start = ((key % slots.length) + slots.length) % slots.length
  const steps: ProbeStep[] = [{ slots: [...slots], title: 'Kezdőállapot', detail: `A(z) ${key} kezdőcíme ${start}.` }]
  let firstDeleted: number | undefined
  for (let offset = 0; offset < slots.length; offset++) {
    const address = (start + offset) % slots.length
    const slot = slots[address]
    if (slot === key) {
      return [...steps, { slots: [...slots], address, firstDeleted, result: 'found',
        title: 'Találat', detail: `A(z) ${key} kulcs címe ${address}.` }]
    }
    if (slot === null) {
      steps.push({ slots: [...slots], address, firstDeleted, title: 'Üres cella',
        detail: 'A próbasor itt véget ér. Ezen a címen túl már nem keressük a kulcsot.' })
      if (operation === 'search') {
        return [...steps, { slots: [...slots], address, firstDeleted, result: 'missing',
          title: 'Nincs találat', detail: 'A keresés üres cellánál megállt.' }]
      }
      return insertAt(firstDeleted ?? address)
    }
    if (slot === 'deleted') {
      firstDeleted ??= address
      steps.push({ slots: [...slots], address, firstDeleted, title: 'Törölt cella',
        detail: 'Itt még nem állhatunk meg. A kulcs későbbi címen lehet, ezért továbblépünk.' })
    } else {
      steps.push({ slots: [...slots], address, firstDeleted, title: 'Eltérő kulcs',
        detail: `A cellában ${slot} áll. A következő címet próbáljuk.` })
    }
  }
  if (operation === 'insert' && firstDeleted !== undefined) return insertAt(firstDeleted)
  return [...steps, { slots: [...slots], result: operation === 'insert' ? 'full' : 'missing',
    title: 'A próbasor elfogyott', detail: 'Minden címet megvizsgáltunk.' }]

  function insertAt(address: number) {
    slots[address] = key
    return [...steps, { slots: [...slots], address, firstDeleted, result: 'inserted' as const,
      title: 'Beszúrva', detail: firstDeleted === undefined
        ? `A(z) ${key} az üres ${address}. helyre került.`
        : `A(z) ${key} az első törölt helyre, a(z) ${address}. címre került.` }]
  }
}
