// Precedence (serialisation) graph of a locking schedule, after Gajdos (2019) 10.5.
// Simple model: Ti → Tj when Tj is the first to LOCK A after Ti's UNLOCK A.
// RLOCK/WLOCK model: (a) Ti RLOCK…UNLOCK A, Tj the next WLOCK A; (b) Ti WLOCK…UNLOCK A,
// Tj the next WLOCK A; (c) Ti WLOCK…UNLOCK A, Tj RLOCKs A before the next WLOCK A.

export type LockAction = 'LOCK' | 'UNLOCK' | 'RLOCK' | 'WLOCK'
export type LockOperation = { tx: string; action: LockAction; item: string }
export type LockModel = 'simple' | 'rw'
export type EdgeRule = 'simple' | 'read-write' | 'write-write' | 'write-read'
export type PrecedenceEdge = { from: string; to: string; item: string; rule: EdgeRule; unlockStep: number; lockStep: number }
// note explains a step that adds no edge; new edges carry their own rule.
export type PrecedenceFrame = { step: number; operation: LockOperation; newEdges: PrecedenceEdge[]; edges: PrecedenceEdge[]; note: string }

export const maxTransactions = 6
export const maxOperations = 40

export const schedulePresets = {
  gajdos: {
    label: 'Gajdos, 173. o.',
    text: 'T5 LOCK A\nT1 LOCK B\nT5 UNLOCK A\nT4 LOCK C\nT1 UNLOCK B\nT2 LOCK A\nT2 LOCK B\nT2 UNLOCK A\nT3 LOCK A\nT3 UNLOCK A\nT4 UNLOCK C\nT2 UNLOCK B\nT3 LOCK C\nT3 UNLOCK C',
  },
  exam: {
    label: 'Vizsgakérdés',
    text: 'T1 LOCK A\nT1 UNLOCK A\nT2 LOCK A\nT2 UNLOCK A\nT3 LOCK B\nT3 UNLOCK B\nT1 LOCK B\nT1 UNLOCK B\nT2 LOCK C\nT2 UNLOCK C\nT3 LOCK C\nT3 UNLOCK C',
  },
  nonTwoPhase: {
    label: 'Nem kétfázisú tranzakció (175. o.)',
    text: 'T1 LOCK A\nT1 UNLOCK A\nT2 LOCK A\nT2 LOCK B\nT2 UNLOCK A\nT2 UNLOCK B\nT1 LOCK B\nT1 UNLOCK B',
  },
  readWrite: {
    label: 'RLOCK/WLOCK modell',
    text: 'T2 WLOCK B\nT1 RLOCK A\nT1 UNLOCK A\nT2 RLOCK A\nT2 UNLOCK B\nT3 RLOCK B\nT2 UNLOCK A\nT3 WLOCK A\nT3 UNLOCK A\nT3 UNLOCK B',
  },
} as const

export type SchedulePreset = keyof typeof schedulePresets

const linePattern = /^(T\d{1,2})\s*:?\s+(LOCK|UNLOCK|RLOCK|WLOCK)\s+([A-Z][A-Z0-9]*)$/

function transactionNumber(tx: string) {
  return Number(tx.slice(1))
}

export function sortTransactions(transactions: Iterable<string>) {
  return [...new Set(transactions)].sort((a, b) => transactionNumber(a) - transactionNumber(b))
}

// Parses one operation per line and checks that the schedule is legal under its lock model.
export function parseSchedule(text: string):
  { ok: true; operations: LockOperation[]; model: LockModel } | { ok: false; error: string } {
  const fail = (error: string) => ({ ok: false as const, error })
  // Error messages cite textarea line numbers, so blank lines still count.
  const lines = text.split('\n').map((line, index) => ({ line: line.trim(), number: index + 1 })).filter(({ line }) => line)
  if (!lines.length) return fail('Adj meg legalább egy műveletet.')
  if (lines.length > maxOperations) return fail(`Legfeljebb ${maxOperations} művelet lehet.`)
  const operations: LockOperation[] = []
  for (const { line, number } of lines) {
    const match = linePattern.exec(line.toUpperCase())
    if (!match) return fail(`${number}. sor: „${line}” nem értelmezhető. Minta: T1 LOCK A vagy T2 RLOCK B.`)
    operations.push({ tx: match[1], action: match[2] as LockAction, item: match[3] })
  }
  const usesSimple = operations.some(({ action }) => action === 'LOCK')
  const usesReadWrite = operations.some(({ action }) => action === 'RLOCK' || action === 'WLOCK')
  if (usesSimple && usesReadWrite) return fail('Egy ütemezésben ne keverd a LOCK és az RLOCK/WLOCK műveleteket.')
  if (sortTransactions(operations.map(({ tx }) => tx)).length > maxTransactions) {
    return fail(`Legfeljebb ${maxTransactions} tranzakció lehet.`)
  }
  const error = legalityError(operations, lines.map(({ number }) => number))
  if (error) return fail(error)
  return { ok: true, operations, model: usesReadWrite ? 'rw' : 'simple' }
}

function legalityError(operations: LockOperation[], lineNumbers: number[]) {
  const held = new Map<string, Map<string, LockAction>>()
  for (const [index, { tx, action, item }] of operations.entries()) {
    const line = `${lineNumbers[index]}. sor: `
    const holders = held.get(item) ?? new Map<string, LockAction>()
    held.set(item, holders)
    const own = holders.get(tx)
    if (action === 'UNLOCK') {
      if (!own) return `${line}${tx} nem tart zárat ${item} adategységen, nem oldhatja fel.`
      holders.delete(tx)
      continue
    }
    if (own) return `${line}${tx} már zárolja ${item} adategységet.`
    const others = [...holders.entries()]
    const blocker = action === 'RLOCK' ? others.find(([, kind]) => kind === 'WLOCK') : others[0]
    if (blocker) return `${line}${item} adategységen ${blocker[0]} ${blocker[1]} zára van, ezért ${tx} ${action} kérése nem teljesülhet. Az ütemezés nem legális.`
    holders.set(tx, action)
  }
  for (const [item, holders] of held) {
    const [tx] = holders.keys()
    if (tx) return `${tx} a végén is zárolja ${item} adategységet. Legális ütemezésben minden zárat feloldunk.`
  }
  return undefined
}

export function precedenceTrace(operations: LockOperation[], model: LockModel) {
  const edges: PrecedenceEdge[] = []
  const frames: PrecedenceFrame[] = []
  const held = new Map<string, LockAction>()
  // Simple model: the last UNLOCK of each item that no LOCK has followed yet.
  const lastUnlock = new Map<string, { tx: string; step: number }>()
  // RLOCK/WLOCK model: the last finished writer, and the readers finished since the last WLOCK.
  const lastWriter = new Map<string, { tx: string; step: number } | undefined>()
  const readersSinceWrite = new Map<string, { tx: string; step: number }[]>()

  function addEdge(from: { tx: string; step: number }, to: string, item: string, rule: EdgeRule, lockStep: number, added: PrecedenceEdge[]) {
    if (from.tx === to) return
    if (edges.some(edge => edge.from === from.tx && edge.to === to && edge.item === item)) return
    const edge = { from: from.tx, to, item, rule, unlockStep: from.step, lockStep }
    edges.push(edge)
    added.push(edge)
  }

  for (const [index, operation] of operations.entries()) {
    const step = index + 1
    const { tx, action, item } = operation
    const added: PrecedenceEdge[] = []
    let note = ''
    if (action === 'UNLOCK') {
      const kind = held.get(tx + ' ' + item)
      held.delete(tx + ' ' + item)
      if (model === 'simple') {
        lastUnlock.set(item, { tx, step })
        note = `${tx} feloldja a zárat. Aki ezután elsőként LOCK ${item} műveletet kér, élt kap ${tx} csúcsából.`
      } else if (kind === 'WLOCK') {
        lastWriter.set(item, { tx, step })
        note = `${tx} feloldja a WLOCK-ot. Élt kap ${tx} csúcsából, aki a következő WLOCK ${item} előtt RLOCK ${item} műveletet kér (c), és a következő WLOCK ${item} tulajdonosa (b).`
      } else {
        readersSinceWrite.set(item, [...readersSinceWrite.get(item) ?? [], { tx, step }])
        note = `${tx} feloldja az RLOCK-ot. A következő WLOCK ${item} tulajdonosa élt kap ${tx} csúcsából (a). Egy későbbi RLOCK ${item} nem kap.`
      }
    } else {
      held.set(tx + ' ' + item, action)
      if (action === 'LOCK') {
        const previous = lastUnlock.get(item)
        if (previous) addEdge(previous, tx, item, 'simple', step, added)
        lastUnlock.delete(item)
        note = !previous ? `${tx} elsőként zárolja ${item} adategységet, ezért nincs új él.`
          : previous.tx === tx ? `A legutóbbi UNLOCK ${item} is ${tx} művelete volt. Saját magába nem húzunk élt.` : ''
      } else if (action === 'RLOCK') {
        const writer = lastWriter.get(item)
        if (writer) addEdge(writer, tx, item, 'write-read', step, added)
        note = !writer ? `${item} adategységet eddig senki sem írta (nem volt WLOCK ${item}). RLOCK…RLOCK sorrend nem ad élt.`
          : writer.tx === tx ? `${item} legutóbbi írója maga ${tx}, ezért nincs új él.` : ''
      } else {
        const readers = readersSinceWrite.get(item) ?? []
        for (const reader of readers) addEdge(reader, tx, item, 'read-write', step, added)
        const writer = lastWriter.get(item)
        if (writer) addEdge(writer, tx, item, 'write-write', step, added)
        readersSinceWrite.delete(item)
        lastWriter.delete(item)
        if (!added.length) note = !readers.length && !writer ? `${tx} elsőként zárolja ${item} adategységet, ezért nincs új él.`
          : `${item} korábbi zárjai ${tx} saját zárai voltak. Saját magába nem húzunk élt.`
      }
    }
    frames.push({ step, operation, newEdges: added, edges: [...edges], note })
  }
  return { frames, edges, transactions: sortTransactions(operations.map(({ tx }) => tx)) }
}

// All topological orders; each one is a serial equivalent of the schedule.
export function serialOrders(transactions: string[], edges: Pick<PrecedenceEdge, 'from' | 'to'>[]) {
  const orders: string[][] = []
  const placed: string[] = []
  function extend() {
    if (placed.length === transactions.length) {
      orders.push([...placed])
      return
    }
    for (const tx of transactions) {
      if (placed.includes(tx)) continue
      if (edges.some(edge => edge.to === tx && !placed.includes(edge.from))) continue
      placed.push(tx)
      extend()
      placed.pop()
    }
  }
  extend()
  return orders
}

// One directed cycle as a closed walk (first node repeated at the end), or undefined for a DAG.
export function findCycle(transactions: string[], edges: Pick<PrecedenceEdge, 'from' | 'to'>[]) {
  const state = new Map<string, 'open' | 'done'>()
  const path: string[] = []
  function visit(tx: string): string[] | undefined {
    state.set(tx, 'open')
    path.push(tx)
    for (const next of sortTransactions(edges.filter(edge => edge.from === tx).map(edge => edge.to))) {
      if (state.get(next) === 'open') return [...path.slice(path.indexOf(next)), next]
      if (!state.has(next)) {
        const cycle = visit(next)
        if (cycle) return cycle
      }
    }
    path.pop()
    state.set(tx, 'done')
    return undefined
  }
  for (const tx of transactions) {
    if (state.has(tx)) continue
    const cycle = visit(tx)
    if (cycle) return cycle
  }
  return undefined
}
