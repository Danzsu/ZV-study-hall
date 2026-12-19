export const bookingRooms = [
  { id: 10, name: 'Duna' },
  { id: 20, name: 'Tisza' },
  { id: 30, name: 'Rába' },
] as const

export const bookingRows = [
  { id: 101, day: '2026-12-03', room: 10, status: 'aktiv', rating: 5 },
  { id: 102, day: '2026-12-06', room: 10, status: 'torolt', rating: null },
  { id: 103, day: '2026-12-09', room: 20, status: 'aktiv', rating: 4 },
  { id: 104, day: '2026-12-12', room: 20, status: 'aktiv', rating: null },
] as const

type Room = typeof bookingRooms[number]
type Booking = typeof bookingRows[number]
type JoinedRow = { room: Room; booking: Booking | null }

export function bookingJoinTrace(filter: 'on' | 'where') {
  const qualifies = (row: Booking) => row.status === 'aktiv' && row.day >= '2026-12-01' && row.day < '2027-01-01'
  const joined = bookingRooms.flatMap((room): JoinedRow[] => {
    const matches = bookingRows.filter(row => row.room === room.id && (filter === 'where' || qualifies(row)))
    return matches.length ? matches.map(booking => ({ room, booking })) : [{ room, booking: null }]
  })
  const filtered = filter === 'on' ? joined : joined.filter(({ booking }) => booking && qualifies(booking))
  const grouped = bookingRooms.flatMap(room => {
    const rows = filtered.filter(row => row.room.id === room.id)
    return rows.length ? [{
      name: room.name,
      bookings: rows.filter(({ booking }) => booking !== null).length,
      rated: rows.filter(({ booking }) => booking?.rating != null).length,
      rows: rows.length,
    }] : []
  })
  return { joined, filtered, grouped }
}
