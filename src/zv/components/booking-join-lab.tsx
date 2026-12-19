'use client'

import { type ReactNode, useId, useState } from 'react'
import { bookingJoinTrace, bookingRooms, bookingRows } from '@/lib/booking-join'
import { GraphTraceControls, GraphTraceStatus } from './graph-trace-controls'
import { LessonHorizontalScroll } from './lesson-horizontal-scroll'
import tableStyles from './database-lab-table.module.css'

const titles = ['Forrástáblák', 'LEFT JOIN', 'WHERE', 'GROUP BY és COUNT', 'HAVING']

function BookingColumn({ label, mobile, accessibleLabel = label }: { label: string; mobile: ReactNode; accessibleLabel?: string }) {
  return <th scope="col" aria-label={accessibleLabel}>
    <span className={tableStyles.wideLabel}>{label}</span>
    <span className={tableStyles.mobileLabel}>{mobile}</span>
  </th>
}

export function BookingJoinLab() {
  const id = useId()
  const [filter, setFilter] = useState<'on' | 'where'>('on')
  const [index, setIndex] = useState(0)
  const { joined, filtered, grouped } = bookingJoinTrace(filter)
  const having = grouped.filter(r => r.rated < r.bookings)
  const rows = index === 1 ? joined : filtered
  const descriptions = [
    `A termek: ${bookingRooms.map(room => room.name).join(', ')}. A foglalások között van törölt és értékelés nélküli is.`,
    filter === 'on'
      ? 'Csak az aktív foglalás illeszkedik. A Rába megmarad, a jobb oldala NULL.'
      : 'Minden foglalás illeszkedik, a törölt is. A Rába megmarad, a jobb oldala NULL.',
    filter === 'on'
      ? 'Az aktív feltétel az ON részben már lefutott. A Rába sora megmarad.'
      : 'A törölt foglalás és a Rába NULL-lal kiegészített sora kiesik. A WHERE csak az igaz sorokat tartja meg.',
    'A terem szerint csoportosítunk. A COUNT(oszlop) kihagyja az oszlop NULL értékeit, a COUNT(*) minden megmaradt sort számol.',
    'Azokat a termeket tartjuk meg, amelyekhez kevesebb értékelés tartozik, mint aktív foglalás.',
  ]

  return <section className="lab" aria-labelledby={id}>
    <h3 id={id}>LEFT JOIN és csoportosítás lépésenként</h3>
    <p>A decemberi foglalások tartománya [2026-12-01, 2027-01-01). A cél az értékelésre váró foglalással rendelkező termek megkeresése.</p>
    <label htmlFor={`${id}-filter`}>Hová kerüljön az aktív foglalás feltétele?</label>{' '}
    <select id={`${id}-filter`} value={filter} onChange={event => {
      setFilter(event.target.value === 'where' ? 'where' : 'on')
      setIndex(0)
    }}>
      <option value="on">ON</option>
      <option value="where">WHERE</option>
    </select>
    <GraphTraceControls index={index} last={titles.length - 1} onMove={setIndex} onReset={() => { setFilter('on'); setIndex(0) }} />
    <GraphTraceStatus title={titles[index]} progress={{ index, last: titles.length - 1 }}>
      <p>{descriptions[index]}</p>
    </GraphTraceStatus>
    <LessonHorizontalScroll kind="table" className={tableStyles.compact} focusOnlyWhenOverflowing label="A lépés táblázata">
      {index === 0 ? <table className={tableStyles.bookingSources}>
        <caption>Foglalások</caption>
        <thead><tr><BookingColumn label="Foglalás" mobile="Azon." accessibleLabel="Foglalás azonosítója" />
          <th scope="col">Terem ID</th>
          <th scope="col">Nap</th><th scope="col">Állapot</th><BookingColumn label="Értékelés" mobile="Pont" /></tr></thead>
        <tbody>{bookingRows.map(row => <tr key={row.id} role="row">
          <td data-label="Foglalás">{row.id}</td><td data-label="Terem ID">{row.room}</td>
          <td data-label="Nap"><time dateTime={row.day}>{row.day}</time></td>
          <td data-label="Állapot">{row.status}</td><td data-label="Értékelés">{row.rating ?? 'NULL'}</td>
        </tr>)}</tbody>
      </table> : index < 3 ? <table>
        <caption>{titles[index]} eredménye</caption>
        <thead><tr><th scope="col">Terem</th><th scope="col">Foglalás</th><th scope="col">Állapot</th>
          <BookingColumn label="Értékelés" mobile="Pont" /></tr></thead>
        <tbody>{rows.map(({ room, booking }) => <tr key={`${room.id}-${booking?.id ?? 'unmatched'}`} role="row">
          <td data-label="Terem">{room.name}</td><td data-label="Foglalás">{booking?.id ?? 'NULL'}</td>
          <td data-label="Állapot">{booking?.status ?? 'NULL'}</td><td data-label="Értékelés">{booking?.rating ?? 'NULL'}</td>
        </tr>)}</tbody>
      </table> : <table>
        <caption>{index === 4 ? 'HAVING COUNT(ertekeles) < COUNT(foglalas_id)' : 'Terem szerinti darabszámok'}</caption>
        <thead><tr>{index === 4 && <th scope="col">Terem ID</th>}<th scope="col">Terem</th>
          <BookingColumn label="Aktív foglalások" mobile="Aktív" /><BookingColumn label="Értékelt foglalások" mobile="Értékelt" />
          {index < 4 && <th scope="col">COUNT(*)</th>}</tr></thead>
        <tbody>{(index === 4 ? having : grouped).map(row => <tr key={row.name} role="row">
          {index === 4 && <td data-label="Terem ID">{bookingRooms.find(room => room.name === row.name)!.id}</td>}
          <td data-label="Terem">{row.name}</td><td data-label="Aktív foglalások">{row.bookings}</td>
          <td data-label="Értékelt foglalások">{row.rated}</td>{index < 4 && <td data-label="COUNT(*)">{row.rows}</td>}
        </tr>)}</tbody>
      </table>}
    </LessonHorizontalScroll>
    {index === 4 && <details className="recap"><summary>Ellenpróba · Mi történik, ha az aktív foglalást COUNT(*) számolja?</summary>
      <p>{filter === 'on' ? 'Rába tévesen bekerülne: egy NULL-lal kiegészített sor, nulla értékelés.' : 'A WHERE már eltávolította Rábát. Az ON változatban a COUNT(*) tévesen beszámítaná.'}</p></details>}
    <details className="recap"><summary>Teljes levezetés léptetés nélkül</summary>
      <p>Termek: {bookingRooms.map(r => r.id + ' ' + r.name).join(', ')}. Foglalások: {bookingRows.map(r => [r.id, r.day, r.room, r.status, r.rating ?? 'NULL'].join('/')).join(' · ')}.</p>
      {(['on','where'] as const).map(mode => {
        const run = bookingJoinTrace(mode)
        const list = (rs: typeof run.joined) => rs.map(r => r.room.name + '/' + (r.booking?.id ?? 'NULL')).join(', ')
        return <div key={mode}><strong>{mode.toUpperCase()}</strong><ol>
          <li>LEFT JOIN: {list(run.joined)}</li><li>WHERE után: {list(run.filtered)}</li>
          <li>GROUP BY, aktív és értékelt: {run.grouped.map(r => r.name + ' (' + r.bookings + ', ' + r.rated + ')').join(' · ')}</li>
          <li>HAVING: {run.grouped.filter(r => r.rated < r.bookings).map(r => [bookingRooms.find(room => room.name === r.name)!.id, r.name, r.bookings, r.rated].join(', ')).join(' · ')}</li>
        </ol></div>
      })}
    </details>
  </section>
}
