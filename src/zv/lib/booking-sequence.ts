type Outcome = 'confirmed' | 'rule-rejected' | 'storage-conflict'
type BookingMessage = { from: string; to: string; kind: 'Hívás' | 'Válasz'; event: string; guard: string | null }

export function bookingSequence(outcome: Outcome) {
  const ruleRejected = outcome === 'rule-rejected'
  const confirmed = outcome === 'confirmed'
  const ruleGuard = ruleRejected ? '[szabályhiba]' : '[szabály rendben]'
  const storageGuard = confirmed ? '[mentés sikerült]' : '[ütközés]'
  const reply = ruleRejected ? 'Elutasítás: szabályhiba'
    : confirmed ? 'Visszaigazolás: F82' : 'Elutasítás: foglalási ütközés'
  const messages: BookingMessage[] = [
    { from: 'Kliens', to: 'Szolgáltatás', kind: 'Hívás', event: 'Foglalás kérése', guard: null },
    { from: 'Szolgáltatás', to: 'Szabályellenőrző', kind: 'Hívás', event: 'Szabályok ellenőrzése', guard: null },
    { from: 'Szabályellenőrző', to: 'Szolgáltatás', kind: 'Válasz', event: ruleRejected ? 'Szabályhiba' : 'Engedélyezve', guard: null },
  ]
  if (!ruleRejected) {
    messages.push(
      { from: 'Szolgáltatás', to: 'Tároló', kind: 'Hívás', event: 'Atomi mentés kérése', guard: ruleGuard },
      { from: 'Tároló', to: 'Szolgáltatás', kind: 'Válasz', event: confirmed ? 'Foglalásazonosító: F82' : 'Ütközés', guard: null },
    )
  }
  messages.push({ from: 'Szolgáltatás', to: 'Kliens', kind: 'Válasz', event: reply, guard: ruleRejected ? ruleGuard : storageGuard })
  return messages
}
