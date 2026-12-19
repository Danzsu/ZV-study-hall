'use client'

import { useId, useState } from 'react'
import { blockJoinCost } from '@/lib/block-join'
import { GraphTraceControls } from './graph-trace-controls'
import { LabStep } from './lab-step'
import { LessonHorizontalScroll } from './lesson-horizontal-scroll'
import tableStyles from './database-lab-table.module.css'

const memoryOptions = [12, 51, 242]
const lastStep = 3
const format = new Intl.NumberFormat('hu-HU')

export function BlockJoinLab() {
  const id = useId()
  const [memory, setMemory] = useState(memoryOptions[0])
  const [index, setIndex] = useState(0)
  const aFirst = blockJoinCost(50, 240, memory)
  const bFirst = blockJoinCost(240, 50, memory)
  const difference = Math.abs(aFirst.total - bFirst.total)
  const cheaper = aFirst.total < bFirst.total ? 'Az A' : 'A B'
  const titles = ['Pufferek kiosztása', 'A külső reláció adagjai', 'A belső reláció olvasásai', 'A tervek összehasonlítása']
  const descriptions = [
    'Egy memórialap a belső reláció olvasásáé, egy a kimeneté. A többi lap egy külső adagba fér.',
    'A külső reláció lapjainak számát oszd el a puffer kapacitásával, és kerekíts felfelé.',
    'Minden külső adaghoz egyszer végigolvassuk a teljes belső relációt.',
    difference ? cheaper + ' külső reláció esetén ' + format.format(difference) + ' lappal kevesebbet olvasunk.'
      : 'A két terv ugyanannyi lapot olvas.',
  ]

  return <section className="lab" aria-labelledby={id}>
    <h3 id={id}>A blokkos illesztés lapköltsége</h3>
    <p>Az A reláció 50, a B reláció 240 lapos. A költségbecslés a kimenet kiírása nélküli olvasásokat számolja.</p>
    <label htmlFor={id + '-memory'}>Memóriakeret lapokban</label>{' '}
    <select id={id + '-memory'} value={memory} onChange={event => {
      setMemory(Number(event.target.value))
      setIndex(0)
    }}>
      {memoryOptions.map(pages => <option key={pages} value={pages}>{pages} lap</option>)}
    </select>
    <GraphTraceControls index={index} last={lastStep} onMove={setIndex} />
    <LabStep title={titles[index]} progress={{ index, last: lastStep }} next={titles[index + 1]}
      visual={<figure><figcaption>{index === 0 ? 'Pufferkiosztás' : titles[index]}</figcaption>
        {index === 0 ? <p>{aFirst.capacity} külső lap + 1 belső lap + 1 kimeneti lap</p> :
          [aFirst, bFirst].map((cost,i) => {
            const metric = index === 1 ? 'batches' : index === 2 ? 'innerReads' : 'total'
            return <div key={i}><label>{i ? 'B' : 'A'} kívül · {format.format(cost[metric])} {index === 1 ? 'adag' : 'olvasás'}
              <progress style={{display:'block',maxWidth:'100%'}} value={cost[metric]} max={Math.max(aFirst[metric], bFirst[metric])} />
            </label></div>
          })}
      </figure>}>
      <p>{descriptions[index]}</p>
    </LabStep>
    {index === 0 ? <p>{memory} − 2 = <strong>{aFirst.capacity} lap</strong> jut egy külső adagra.</p> :
      <LessonHorizontalScroll kind="table" className={tableStyles.compact} focusOnlyWhenOverflowing
        label="Költségszámítás mindkét oldalsorrendben">
        <table>
          <caption>{titles[index]}</caption>
          <thead><tr><th scope="col">Külső reláció</th><th scope="col">Számítás</th><th scope="col">Eredmény</th></tr></thead>
          <tbody>{[{ name: 'A', cost: aFirst }, { name: 'B', cost: bFirst }].map(({ name, cost }) => {
            const calculation = index === 1 ? '⌈' + cost.outerPages + ' ÷ ' + cost.capacity + '⌉'
              : index === 2 ? cost.batches + ' × ' + cost.innerPages
                : format.format(cost.outerPages) + ' + ' + format.format(cost.innerReads)
            const result = index === 1 ? cost.batches + ' adag'
              : format.format(index === 2 ? cost.innerReads : cost.total) + ' lap'
            return <tr key={name} role="row">
              <th scope="row" data-label="Külső reláció">{name}</th>
              <td data-label="Számítás">{calculation}</td><td data-label="Eredmény">{result}</td>
            </tr>
          })}</tbody>
        </table>
      </LessonHorizontalScroll>}
  </section>
}
