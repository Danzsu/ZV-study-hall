type Worker = 'T₁' | 'T₂'
type Operation = 'read' | 'add' | 'write' | 'lock' | 'wait' | 'unlock'
type Step = readonly [Worker, Operation]

const unsafe: readonly Step[] = [
  ['T₁', 'read'], ['T₂', 'read'], ['T₁', 'add'], ['T₂', 'add'], ['T₁', 'write'], ['T₂', 'write'],
]

const locked: readonly Step[] = [
  ['T₁', 'lock'], ['T₁', 'read'], ['T₂', 'wait'], ['T₁', 'add'], ['T₁', 'write'], ['T₁', 'unlock'],
  ['T₂', 'lock'], ['T₂', 'read'], ['T₂', 'add'], ['T₂', 'write'], ['T₂', 'unlock'],
]

export function counterSchedule(useLock: boolean) {
  let shared = 0
  let owner: Worker | null = null
  let waiting: Worker | null = null
  const local: Record<Worker, number | null> = { 'T₁': null, 'T₂': null }
  const snapshot = (title: string, description: string) => ({ title, description, shared, owner, waiting, local: { ...local } })
  const frames = [snapshot('Kezdőállapot', 'A közös számláló 0. Mindkét szál egyet szeretne hozzáadni.')]
  for (const [worker, operation] of useLock ? locked : unsafe) {
    let title: string
    let description: string
    switch (operation) {
      case 'read':
        local[worker] = shared
        title = 'Olvasás'
        description = worker + ' beolvassa a közös értéket: ' + shared + '.'
        break
      case 'add':
        local[worker] = Number(local[worker]) + 1
        title = 'Összeadás'
        description = worker + ' a saját példányát növeli ' + local[worker] + '-re. A közös érték még nem változik.'
        break
      case 'write':
        shared = Number(local[worker])
        title = 'Visszaírás'
        description = worker + ' a helyi eredményt visszaírja a közös számlálóba: ' + shared + '.'
        break
      case 'lock':
        owner = worker
        waiting = null
        title = 'Zár megszerzése'
        description = worker + ' megszerzi a közös zárat. Egyedül léphet be a kritikus szakaszba.'
        break
      case 'wait':
        waiting = worker
        title = 'Várakozás'
        description = worker + ' a zárra vár. A kritikus szakasz olvasását még nem kezdheti el.'
        break
      case 'unlock':
        owner = null
        title = 'Zár feloldása'
        description = worker + ' elengedi a zárat. Egy várakozó szál most megszerezheti.'
        break
    }
    frames.push(snapshot(title, description))
  }
  return frames
}
