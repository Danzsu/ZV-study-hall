'use client'

import { useId, useMemo, useState } from 'react'
import { knapsackLimits, knapsackTrace, type KnapsackItem } from '@/lib/knapsack'
import { readInteger } from '@/lib/sequence-algorithms'
import { DpTraceView } from './dp-trace-view'
import base from './graph-algorithm-lab.module.css'
import styles from './sequence-labs.module.css'

const itemSample = '2 3\n3 4\n4 5'
const capacitySample = '5'

function readItems(input: string): { items: KnapsackItem[]; error?: string } {
  const items: KnapsackItem[] = []
  for (const [index, line] of input.split(/\r?\n/).entries()) {
    if (!line.trim()) continue
    const tokens = line.trim().split(/\s+/)
    const weight = readInteger(tokens[0])
    const value = tokens[1] === undefined ? null : readInteger(tokens[1])
    if (tokens.length !== 2 || weight === null || weight < 0 || weight > knapsackLimits.weight
      || value === null || Math.abs(value) > knapsackLimits.value) {
      return { items, error: `${index + 1}. sor: 0–99 közötti egész súlyt és −999 és 999 közötti egész értéket adj meg.` }
    }
    items.push({ weight, value })
  }
  if (items.length < 1 || items.length > knapsackLimits.items) return { items, error: 'Adj meg 1–8 tárgyat.' }
  return { items }
}

export function KnapsackLab() {
  const id = useId()
  const [itemInput, setItemInput] = useState(itemSample)
  const [capacityInput, setCapacityInput] = useState(capacitySample)
  const [index, setIndex] = useState(0)
  const { items, error } = useMemo(() => readItems(itemInput), [itemInput])
  const capacity = readInteger(capacityInput)
  const validCapacity = capacity !== null && capacity >= 0 && capacity <= knapsackLimits.capacity
  const steps = useMemo(() => !error && validCapacity ? knapsackTrace(items, capacity) : [], [items, capacity, error, validCapacity])
  const frame = steps[index]

  return <section className={`lab ${base.lab}`} aria-labelledby={`${id}-title`}>
    <h3 id={`${id}-title`}>0/1 hátizsáklabor</h3>
    <div className={base.editor}>
      <div>
        <label htmlFor={`${id}-items`}>Tárgyak</label>
        <textarea id={`${id}-items`} value={itemInput} rows={4} maxLength={180} spellCheck={false}
          aria-invalid={Boolean(error) || undefined}
          aria-describedby={`${id}-items-help${error ? ` ${id}-items-error` : ''}`}
          onChange={event => { setItemInput(event.target.value); setIndex(0) }} />
        <p id={`${id}-items-help`}>Egy sorban egy tárgy szerepeljen: súly, szóköz, érték. Legfeljebb 8 tárgy.</p>
        {error && <p id={`${id}-items-error`} role="alert">{error}</p>}
      </div>
      <div>
        <label htmlFor={`${id}-capacity`}>Kapacitás</label>
        <input id={`${id}-capacity`} type="number" min={0} max={knapsackLimits.capacity} step={1} value={capacityInput}
          aria-invalid={!validCapacity || undefined} aria-describedby={!validCapacity ? `${id}-capacity-error` : undefined}
          onChange={event => { setCapacityInput(event.target.value); setIndex(0) }} />
        {!validCapacity && <p id={`${id}-capacity-error`} role="alert">A kapacitás 0 és 15 közötti egész szám legyen.</p>}
      </div>
      <button className="button" type="button" onClick={() => {
        setItemInput(itemSample)
        setCapacityInput(capacitySample)
        setIndex(0)
      }}>Példa visszaállítása</button>
    </div>
    {frame && <DpTraceView steps={steps} index={index} onMove={setIndex}
      tableLabel="Hátizsák állapottáblája" regionLabel="Görgethető hátizsáktáblázat" corner="Tárgy / kapacitás"
      columns={frame.table[0].map((_, cap) => cap)}
      rows={['Nincs tárgy', ...items.map(({ weight, value }, i) => <span key={i}>
        {i + 1}. tárgy ({weight}, {value})
        {frame.picked.includes(i) && <small className={styles.arrayIndex}>bekerült</small>}
      </span>)]} />}
  </section>
}
