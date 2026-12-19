'use client'

import { useId, useState } from 'react'
import { bPlusInsertionTrace, bPlusInsertKeys } from '@/lib/b-plus-insertion'
import { GraphTraceControls } from './graph-trace-controls'
import { LabStep } from './lab-step'
import { DatabasePageDiagram } from './database-page-diagram'
import type { PageDiagram } from '@/lib/database-practice/frames'
import styles from './sequence-labs.module.css'

export function BPlusInsertLab() {
  const id = useId()
  const [key, setKey] = useState<typeof bPlusInsertKeys[number]>(7)
  const [index, setIndex] = useState(0)
  const frames = bPlusInsertionTrace(key)
  const frame = frames[index]
  const last = frames.length - 1
  const leaves = frame.leaves.map((_, i) => 'L' + (i + 1))
  const inner = frame.children?.map((_, i) => 'I' + (i + 1))
  const diagram: PageDiagram = {levels: [['Gyökér'], ...(inner ? [inner] : []), leaves], links: []}
  if (inner && frame.children) {
    let first = 0
    for (const [i, node] of frame.children.entries()) {
      diagram.links.push(['Gyökér', inner[i]])
      for (const leaf of leaves.slice(first, first + node.leafCount)) diagram.links.push([inner[i], leaf])
      first += node.leafCount
    }
  } else {
    for (const [i, leaf] of leaves.entries()) {
      const newSibling = frame.root.length + 1 < leaves.length && i === frame.activeLeaves[1]
      diagram.links.push([newSibling ? leaves[i-1] : 'Gyökér', leaf])
    }
  }
  diagram.active = frame.children ? 'Gyökér' : leaves[frame.activeLeaves.at(-1)!]

  return <section className="lab" aria-labelledby={id}>
    <h3 id={id}>B+ fa beszúrása lépésenként</h3>
    <p>Egy levél három kulcsot, egy belső lap három gyerekmutatót tárolhat.</p>
    <label htmlFor={`${id}-key`}>Beszúrandó kulcs</label>{' '}
    <select className={styles.select} id={`${id}-key`} value={key} onChange={event => {
      const selected = bPlusInsertKeys.find(option => String(option) === event.target.value)
      if (selected === undefined) return
      setKey(selected)
      setIndex(0)
    }}>
      {bPlusInsertKeys.map(option => <option key={option} value={option}>{option}</option>)}
    </select>
    <GraphTraceControls index={index} last={last} onMove={setIndex} />
    <LabStep title={frame.title} progress={{ index, last }} next={frames[index + 1]?.title}
      visual={<figure><figcaption>Gyökér [{frame.root.join(', ')}] · levelek balról jobbra</figcaption>
        <DatabasePageDiagram diagram={diagram} />
        <p>{frame.activeLeaves.map(i => leaves[i] + ' [' + frame.leaves[i].join(', ') + ']').join(' · ')}</p>
      </figure>}>
      <p>{frame.message}</p>
    </LabStep>
    <div className="table-scroll" tabIndex={0} role="region" aria-label="A B+ fa aktuális lapjai">
      <table>
        <caption>Elválasztók és levélkulcsok balról jobbra</caption>
        <thead><tr><th scope="col">Lap</th><th scope="col">Kulcsok</th></tr></thead>
        <tbody>
          <tr><th scope="row">Gyökér</th><td>{frame.root.join(', ')}</td></tr>
          {frame.children?.map(({ separators, leafCount }, page) => <tr key={page}>
            <th scope="row">{page + 1}. belső lap</th><td>{separators.join(', ')} ({leafCount} levél)</td>
          </tr>)}
          {frame.leaves.map((leaf, page) => <tr key={page}>
            <th scope="row">{page + 1}. levél</th>
            <td>{leaf.join(', ')}{frame.activeLeaves.includes(page) && <strong> (érintett)</strong>}</td>
          </tr>)}
        </tbody>
      </table>
    </div>
  </section>
}
