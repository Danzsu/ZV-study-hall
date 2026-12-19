'use client'

import { useId, useState } from 'react'
import { bookingSequence } from '@/lib/booking-sequence'
import { GraphTraceControls } from './graph-trace-controls'
import { LabStep } from './lab-step'
import styles from './software-trace.module.css'
import { LessonHorizontalScroll } from './lesson-horizontal-scroll'
import table from './trace-table.module.css'

export function BookingSequenceLab({ headingLevel }: { headingLevel?: '3' | '4' } = {}) {
  const Heading = headingLevel === '4' ? 'h4' : 'h3'
  const id = useId()
  const [outcome, setOutcome] = useState<Parameters<typeof bookingSequence>[0]>('confirmed')
  const [index, setIndex] = useState(0)
  const messages = bookingSequence(outcome)
  const message = messages[index - 1]

  return <section className="lab" aria-labelledby={id}>
    <Heading id={id}>A foglalás üzenetsorrendje</Heading>
    <p>Válassz kimenetet, majd kövesd a hívásokat és a válaszokat. Az alt ág feltétele a hozzá tartozó első üzenet mellett jelenik meg.</p>
    <label htmlFor={id + '-outcome'}>A foglalás kimenete</label>{' '}
    <select className={styles.select} id={id + '-outcome'} value={outcome} onChange={event => {
      const { value } = event.target
      setOutcome(value === 'rule-rejected' || value === 'storage-conflict' ? value : 'confirmed')
      setIndex(0)
    }}>
      <option value="confirmed">Sikeres mentés</option>
      <option value="rule-rejected">Szabályhiba</option>
      <option value="storage-conflict">Foglalási ütközés</option>
    </select>
    <GraphTraceControls index={index} last={messages.length} onMove={setIndex} />
    <LabStep progress={{ index, last: messages.length }} title={message?.event ?? 'Kezdőállapot'}
      next={messages[index]?.event} visual={<figure className={styles.figure}>
        <figcaption>{message ? 'Az aktuális üzenet útja' : 'A foglalás résztvevői'}</figcaption>
        {message ? <><b className={styles.participant}><small>Küldő</small>{message.from}</b><span className={styles.arrow}>↓ {message.kind} · {message.event}</span>
          <b className={styles.participant}><small>Fogadó</small>{message.to}</b></> : <p>Kliens · Szolgáltatás · Szabályellenőrző · Tároló</p>}
      </figure>}>
      <p>{!message ? 'A kliens még nem küldött üzenetet.' : message.guard ? `Ezen az ágon a feltétel teljesült: ${message.guard}.`
        : message.from === 'Kliens' ? 'A kliens kérésére a szolgáltatás elindítja a foglalást.'
        : message.to === 'Szabályellenőrző' ? 'A mentés előtt el kell dönteni, hogy a kérés megfelel-e a szabályoknak.'
        : message.from === 'Tároló' ? 'A tároló az atomi mentési kísérlet eredményét küldi vissza.'
        : 'A szabályellenőrző válasza dönti el, hogy a szolgáltatás megkísérelheti-e a mentést.'}</p>
    </LabStep>
    {index > 0 && <LessonHorizontalScroll kind="table" label="Az üzenetek eddigi sorrendje" className={table.table} focusOnlyWhenOverflowing>
      <table className={table.messages}>
        <caption>Elküldött üzenetek</caption>
        <thead><tr><th scope="col">Lépés</th><th scope="col">Üzenet</th><th scope="col">Irány</th></tr></thead>
        <tbody>{messages.slice(0, index).map(({ event, from, to, kind, guard }, step) =>
          <tr role="row" key={step} aria-current={step === index - 1 ? 'step' : undefined}>
            <th scope="row">{step + 1}</th><td>{kind}: {event}{guard && <><br /><code>{guard}</code></>}</td><td>{from} → {to}</td>
          </tr>)}</tbody>
      </table>
    </LessonHorizontalScroll>}
  </section>
}
