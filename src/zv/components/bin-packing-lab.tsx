'use client'

import { useId, useState } from 'react'
import { firstFitTrace } from '@/lib/bin-packing'
import { GraphTraceControls, GraphTraceStatus } from './graph-trace-controls'
import styles from './sequence-labs.module.css'
import { LessonHorizontalScroll } from './lesson-horizontal-scroll'
import table from './trace-table.module.css'

const capacity = 10
const sizes = [4, 4, 6, 6]
const original = firstFitTrace(sizes, capacity)
const decreasing = firstFitTrace(sizes, capacity, true)
const lowerBound = Math.ceil(sizes.reduce((total, size) => total + size, 0) / capacity)

export function BinPackingLab() {
  const id = useId()
  const [sort, setSort] = useState(false)
  const [index, setIndex] = useState(0)
  const trace = sort ? decreasing : original
  const step = trace[index - 1]

  return <section className="lab" aria-labelledby={id}>
    <h3 id={id}>Ládapakolás két sorrendben</h3>
    <p>A ládák kapacitása {capacity} egység. Minden tárgy az első olyan ládába kerül, amelyben van elég szabad hely.</p>
    <label htmlFor={`${id}-order`}>Tárgyak sorrendje</label>{' '}
    <select className={styles.select} id={`${id}-order`} value={sort ? 'decreasing' : 'original'} onChange={event => {
      setSort(event.target.value === 'decreasing')
      setIndex(0)
    }}>
      <option value="original">Eredeti sorrend</option>
      <option value="decreasing">Méret szerint csökkenő</option>
    </select>
    <p>A tárgyak sorrendben {trace.map(item => item.size).join(', ')} egység méretűek.</p>
    <GraphTraceControls index={index} last={trace.length} onMove={setIndex} />
    <GraphTraceStatus title={step ? `${step.size} egységnyi tárgy elhelyezése` : 'Kezdőállapot'} progress={{ index, last: trace.length }}>
      {step ? <p>{step.opened ? 'Új láda kell.' : 'Ez az első láda, amelybe a tárgy befér.'}{' '}
        A {step.bin + 1}. ládában {step.bins[step.bin].remaining} egység maradt szabadon.</p> : <p>A pakolás előtt minden láda üres.</p>}
    </GraphTraceStatus>
    {step && <LessonHorizontalScroll kind="table" label="A ládák állapota" className={table.table} focusOnlyWhenOverflowing>
      <table>
        <caption>Tárgyak és szabad hely ládánként</caption>
        <thead><tr><th scope="col">Láda</th><th scope="col" aria-label="Tárgyméretek"><span className={table.full}>Tárgyméretek</span><span className={table.short}>Méretek</span></th><th scope="col">Szabad hely</th></tr></thead>
        <tbody>{step.bins.map((bin, number) => <tr key={number} aria-current={step.bin === number ? 'step' : undefined}>
          <th scope="row">{number + 1}. láda{step.bin === number && <small className={styles.arrayIndex}><span className={table.full}>Utolsó elhelyezés</span><span className={table.short}>Most</span></small>}</th>
          <td>{bin.sizes.join(' + ')}</td><td>{bin.remaining} egység</td>
        </tr>)}</tbody>
      </table>
    </LessonHorizontalScroll>}
    {index === trace.length && <p>
      Az eredeti sorrend {original.at(-1)?.bins.length}, a csökkenő sorrend {decreasing.at(-1)?.bins.length} ládát használ.
      Az összméret miatt legalább {lowerBound} láda kell. A csökkenő sorrend ebben a példában eléri ezt a korlátot.
    </p>}
  </section>
}
