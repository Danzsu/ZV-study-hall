'use client'

import { useId, useMemo, useState } from 'react'
import { editDistanceTrace, fibonacciLimit, fibonacciTrace, floydWarshallDemoTrace, floydWarshallVertices, floydWarshallWeightLimit, lcsTrace, lisLimit, lisTrace, pascalLimit, pascalTrace, textDpLimit, type EditDistanceFrame, type EditOperation } from '@/lib/dp-traces'
import { readArray, readInteger } from '@/lib/sequence-algorithms'
import { DpTraceView } from './dp-trace-view'
import { useTracePlayback } from './graph-trace-controls'
import { LabPrediction } from './lab-challenge'
import base from './graph-algorithm-lab.module.css'
import styles from './sequence-labs.module.css'

const fibonacciSample = '6'
const fibonacciCode = ['F[0] ← 0, ha n ≥ 1 akkor F[1] ← 1', 'i = 2…n esetén F[i] ← F[i−1] + F[i−2]', 'add vissza F[n] értékét']
const floydWarshallSample = '4'
const floydCode = [
  'D ← közvetlen élsúlyok, a főátlón 0, hiányzó élnél ∞',
  'Minden k fázisában az előző mátrixból (P) vizsgáld az i → k → j utakat.',
  'Ha rövidebb, D[i,j] ← P[i,k] + P[k,j].',
  'Ha valamelyik D[i,i] < 0, van negatív kör.',
]
const lisSample = '5, 1, 4, 2, 2, 6, 3, 7'

export function LisLab() {
  const id = useId()
  const [input, setInput] = useState(lisSample)
  const [index, setIndex] = useState(0)
  const values = useMemo(() => readArray(input, lisLimit), [input])
  const steps = useMemo(() => values ? lisTrace(values) : [], [values])
  const frame = steps[index]

  function edit(value: string) {
    setInput(value)
    setIndex(0)
  }

  return <section className={`lab ${base.lab}`} aria-labelledby={`${id}-title`}>
    <h3 id={`${id}-title`}>Leghosszabb növekvő részsorozat (LIS)</h3>
    <div className={`${base.editor} ${styles.singleInput}`}>
      <div>
        <label htmlFor={`${id}-array`}>Saját tömb</label>
        <input id={`${id}-array`} value={input} maxLength={240} spellCheck={false}
          aria-invalid={!values || undefined} aria-describedby={`${id}-hint`}
          onChange={event => edit(event.target.value)} />
        <p id={`${id}-hint`} role={values ? undefined : 'alert'}>Adj meg 1–{lisLimit} egész számot vesszővel vagy szóközzel elválasztva.</p>
      </div>
      <button className="button" type="button" onClick={() => edit(lisSample)}>Példa visszaállítása</button>
    </div>
    {values && frame && <>
      <div>
        <button className="button" type="button" aria-disabled={Boolean(frame.backtrackStart)} onClick={() => {
          if (!frame.backtrackStart) setIndex(steps.findIndex(step => step.backtrackStart))
        }}>Ugrás a visszafejtéshez</button>
      </div>
      <DpTraceView steps={steps} index={index} onMove={setIndex}
        tableLabel="A növekvő részsorozat állapottáblája" corner="Pozíció · érték"
        columns={values.map((value, i) => <span key={i}>{i + 1} · {value}</span>)}
        rows={['Hossz', 'Elődpozíció']}>
        {frame.selected && <p className={styles.editText}>
          <strong>Kiválasztott elemek </strong>
          {frame.selected.map(i => `${values[i]} (${i + 1}. hely)`).join(' → ')}
        </p>}
      </DpTraceView>
    </>}
  </section>
}

export function FloydWarshallLab() {
  const id = useId()
  const [input, setInput] = useState(floydWarshallSample)
  const [index, setIndex] = useState(0)
  const weight = readInteger(input)
  const steps = useMemo(() => weight === null ? [] : floydWarshallDemoTrace(weight), [weight])
  const frame = steps[index]
  const { move, running, setPlaying, speedControl } = useTracePlayback(index, steps.length - 1, setIndex)

  function edit(value: string) {
    setInput(value)
    move(0)
  }

  return <section className={`lab ${base.lab}`} aria-labelledby={`${id}-title`}>
    <h3 id={`${id}-title`}>Floyd–Warshall-labor</h3>
    <div className={base.editor}>
      <div>
        <label htmlFor={`${id}-weight`}>A C → A él súlya</label>
        <input id={`${id}-weight`} type="number" min={-floydWarshallWeightLimit} max={floydWarshallWeightLimit} step={1} value={input}
          aria-invalid={steps.length === 0 || undefined} aria-describedby={`${id}-hint`}
          onChange={event => edit(event.target.value)} />
        <p id={`${id}-hint`} role={steps.length ? undefined : 'alert'}>Adj meg −{floydWarshallWeightLimit} és {floydWarshallWeightLimit} közötti egész súlyt.</p>
      </div>
      <button className="button" type="button" onClick={() => edit(floydWarshallSample)}>Példa visszaállítása</button>
    </div>
    {frame && <LabPrediction key={input} question="Milyen lesz a főátló az utolsó fázis után?"
      hint={<span className={styles.diagonalHint}>Figyeld az A → A, B → B és C → C cellákat. Hogyan változnak a fázisok végén?</span>}
      options={['Csupa nulla','Lesz negatív elem']}
      answer={steps[steps.length - 1].table.some((row,i) => (row[i] ?? 0) < 0) ? 'Lesz negatív elem' : 'Csupa nulla'}
      revealed={index === steps.length - 1} />}
    {frame && <DpTraceView steps={steps} index={index} onMove={move}
      program={{ lines: floydCode, active: index === 0 ? 0 : index === steps.length - 1 ? 3 : frame.active ? 2 : 1 }}
      playback={{ running, toggle: () => setPlaying(value => !value), speedControl }}
      tableLabel="Floyd–Warshall távolságmátrix" corner="Innen / ide" rows={floydWarshallVertices}
      columns={floydWarshallVertices} emptyValue="∞" />}
  </section>
}

export function FibonacciLab() {
  const id = useId()
  const [input, setInput] = useState(fibonacciSample)
  const [index, setIndex] = useState(0)
  const n = readInteger(input)
  const steps = useMemo(() => n !== null && n >= 0 && n <= fibonacciLimit ? fibonacciTrace(n) : [], [n])
  const program = { lines: fibonacciCode, active: index === 0 ? 0 : index === steps.length - 1 ? 2 : 1 }
  const frame = steps[index]

  function edit(value: string) {
    setInput(value)
    setIndex(0)
  }

  return <section className={`lab ${base.lab}`} aria-labelledby={`${id}-title`}>
    <h3 id={`${id}-title`}>Fibonacci-labor</h3>
    <div className={`${base.editor} ${styles.singleInput}`}>
      <div>
        <label htmlFor={`${id}-n`}>Keresett index (n)</label>
        <input id={`${id}-n`} type="number" min={0} max={fibonacciLimit} step={1} value={input}
          aria-invalid={steps.length === 0 || undefined} aria-describedby={`${id}-hint`}
          onChange={event => edit(event.target.value)} />
        <p id={`${id}-hint`} role={steps.length ? undefined : 'alert'}>Adj meg 0 és {fibonacciLimit} közötti egész indexet.</p>
      </div>
      <button className="button" type="button" onClick={() => edit(fibonacciSample)}>Példa visszaállítása</button>
    </div>
    {frame && <DpTraceView steps={steps} index={index} onMove={setIndex}
      tableLabel="Fibonacci állapottáblája" corner="Index" columns={frame.table[0].map((_, i) => i)} rows={['F(n)']} program={program} />}
    {frame && <p>Táblázatos kitöltés: O(n) idő és O(n) tár. Csak az utolsó két érték megtartásával a segédtár O(1).</p>}
  </section>
}

export function PascalLab() {
  const id = useId()
  const [size, setSize] = useState('6')
  const [selection, setSelection] = useState('3')
  const [index, setIndex] = useState(0)
  const n = readInteger(size)
  const k = readInteger(selection)
  const validSize = n !== null && n >= 0 && n <= pascalLimit
  const validSelection = k !== null && k >= 0 && k <= pascalLimit
  const steps = useMemo(() => validSize && validSelection ? pascalTrace(n, k) : [], [n, k, validSize, validSelection])
  const frame = steps[index]

  return <section className={`lab ${base.lab}`} aria-labelledby={`${id}-title`}>
    <h3 id={`${id}-title`}>Pascal-tábla lépésenként</h3>
    <div className={`${base.editor} ${styles.inputPair}`}>
      {[
        { key: 'size', label: 'Összes elem (n)', value: size, update: setSize, valid: validSize },
        { key: 'selection', label: 'Kiválasztott elemek (k)', value: selection, update: setSelection, valid: validSelection },
      ].map(({ key, label, value, update, valid }) => <div key={key}>
        <label htmlFor={`${id}-${key}`}>{label}</label>
        <input id={`${id}-${key}`} type="number" min={0} max={pascalLimit} step={1} value={value}
          aria-invalid={!valid || undefined} aria-describedby={`${id}-hint`}
          onChange={event => { update(event.target.value); setIndex(0) }} />
      </div>)}
      <p id={`${id}-hint`} role={validSize && validSelection ? undefined : 'alert'}>Mindkét mezőbe 0 és {pascalLimit} közötti egész számot írj.</p>
      <button className="button" type="button" onClick={() => {
        setSize('6')
        setSelection('3')
        setIndex(0)
      }}>Példa visszaállítása</button>
    </div>
    {frame && n !== null && k !== null && <LabPrediction key={size + '/' + selection}
      question={`Hányféleképpen választhatsz ki ${k} elemet ${n} közül?`}
      options={['Sehogy','Egyféleképpen','Többféleképpen']}
      answer={k > n ? 'Sehogy' : k === 0 || k === n ? 'Egyféleképpen' : 'Többféleképpen'}
      revealed={index === steps.length - 1} />}
    {frame && <DpTraceView steps={steps} index={index} onMove={setIndex}
      tableLabel="Pascal állapottáblája" corner="Elem / kiválasztás"
      columns={frame.table[0].map((_, column) => column)} rows={frame.table.map((_, row) => row)} />}
  </section>
}

const segmenter = new Intl.Segmenter('hu', { granularity: 'grapheme' })
const segments = (text: string) => Array.from(segmenter.segment(text.normalize('NFC')), part => part.segment)
const character = (value: string) => value === ' ' ? <span aria-label="Szóköz">␠</span> : <bdi>{value}</bdi>

export function LcsLab() {
  return <TextDpLab mode="lcs" />
}

export function EditDistanceLab() {
  return <TextDpLab mode="edit-distance" />
}

function TextDpLab({ mode }: { mode: 'lcs' | 'edit-distance' }) {
  const editDistance = mode === 'edit-distance'
  const [initialFirst, initialSecond] = editDistance ? ['kép', 'szép'] : ['ABCB', 'BACB']
  const id = useId()
  const [first, setFirst] = useState(initialFirst)
  const [second, setSecond] = useState(initialSecond)
  const [index, setIndex] = useState(0)
  const left = useMemo(() => segments(first), [first])
  const right = useMemo(() => segments(second), [second])
  const trace = editDistance ? editDistanceTrace : lcsTrace
  const steps = useMemo<(EditDistanceFrame & { subsequence?: string })[]>(() =>
    left.length <= textDpLimit && right.length <= textDpLimit ? trace(left, right) : [], [left, right, trace])
  const frame = steps[index]

  return <section className={`lab ${base.lab}`} aria-labelledby={`${id}-title`}>
    <h3 id={`${id}-title`}>{editDistance ? 'Szerkesztési távolság labor' : 'Leghosszabb közös részsorozat (LCS)'}</h3>
    <div className={`${base.editor} ${styles.inputPair}`}>
      {[
        { label: editDistance ? 'Kiinduló szöveg' : 'Első szöveg', key: 'first', value: first, length: left.length, setValue: setFirst },
        { label: editDistance ? 'Célszöveg' : 'Második szöveg', key: 'second', value: second, length: right.length, setValue: setSecond },
      ].map(({ label, key, value, length, setValue }) => <div key={key}>
        <label htmlFor={`${id}-${key}`}>{label}</label>
        <input id={`${id}-${key}`} value={value} maxLength={192} spellCheck={false}
          aria-invalid={length > textDpLimit || undefined}
          aria-describedby={`${id}-hint${length > textDpLimit ? ` ${id}-${key}-error` : ''}`}
          onChange={event => { setValue(event.target.value); setIndex(0) }} />
        {length > textDpLimit && <p id={`${id}-${key}-error`} role="alert">Ez a szöveg legfeljebb {textDpLimit} karakterből állhat.</p>}
      </div>)}
      <p id={`${id}-hint`}>Szövegenként legfeljebb {textDpLimit} karaktert adj meg. A kis- és nagybetűk különböznek. Egy mező üresen is maradhat.</p>
      <button className="button" type="button" onClick={() => {
        setFirst(initialFirst)
        setSecond(initialSecond)
        setIndex(0)
      }}>Példa visszaállítása</button>
    </div>
    {frame && editDistance && <div>
      <button className="button" type="button" aria-disabled={Boolean(frame.backtrackStart)} onClick={() => {
        if (!frame.backtrackStart) setIndex(steps.findIndex(step => step.backtrackStart))
      }}>Ugrás a visszafejtéshez</button>
    </div>}
    {frame && <DpTraceView steps={steps} index={index} onMove={setIndex}
      tableLabel={editDistance ? 'A szerkesztési távolság állapottáblája' : 'LCS állapottáblája'}
      corner={editDistance ? 'Kiinduló / cél előtag' : 'A / B előtag'}
      columns={prefixLabels(right, editDistance)} rows={prefixLabels(left, editDistance)}>
      {frame.subsequence && <p>Eddig visszafejtett részsorozat „<bdi>{frame.subsequence}</bdi>”.</p>}
      {frame.options && frame.active && <EditOptions options={frame.options}
        minimum={frame.table[frame.active[0]][frame.active[1]]!} />}
      {frame.edit && <p className={styles.editText}>
        <strong>A művelet hatása </strong><EditChange edit={frame.edit} />
      </p>}
      {Boolean(frame.edits?.length) && <ol className={styles.editText} aria-label="Műveletek végrehajtási sorrendben">
        {frame.edits?.map((edit, step) => <li key={step}>
          {edit.description} <EditChange edit={edit} />
        </li>)}
      </ol>}
    </DpTraceView>}
  </section>
}

function EditChange({ edit }: { edit: EditOperation }) {
  return <span>
    <bdi>{edit.before || '∅'}</bdi> <span aria-hidden="true">→</span><span className="sr-only"> ebből lesz </span>{' '}
    <bdi>{edit.after || '∅'}</bdi>
  </span>
}

function EditOptions({ options, minimum }: { options: NonNullable<EditDistanceFrame['options']>; minimum: number }) {
  return <ul aria-label="Műveletenkénti költségek">
    {options.map(({ name, direction, cell: [row, column], previous, cost, total }) => <li key={name}>
      <strong>{name[0].toUpperCase()}{name.slice(1)}</strong> {direction}, D[{row}, {column}] → {previous} + {cost} = {total}
      {total === minimum && <strong> ✓ minimum</strong>}
    </li>)}
  </ul>
}

function prefixLabels(values: readonly string[], indexed: boolean) {
  return [indexed ? '0 · ∅' : '∅', ...values.map((value, i) => <span key={i}>
    {indexed && `${i + 1} · `}{character(value)}
  </span>)]
}
