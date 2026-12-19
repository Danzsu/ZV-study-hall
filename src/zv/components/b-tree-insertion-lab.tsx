'use client'

import { useId, useState, useSyncExternalStore } from 'react'
import { bTreeDeletionSample, bTreeDeletionTrace, bTreeSample, bTreeSeparators, bTreeTrace, type BTreePage } from '@/lib/leaf-oriented-b-tree'
import { readArray } from '@/lib/sequence-algorithms'
import { GraphTraceControls, LabHistory } from './graph-trace-controls'
import { LabStep } from './lab-step'
import styles from './b-tree-insertion-lab.module.css'

const subscribe = () => () => {}
const clientIsReady = () => true
const serverIsReady = () => false
const samples = { insert: bTreeSample.join(', '), delete: bTreeDeletionSample.join(', ') }

function PageBranch({ page, active, root = false }: { page: BTreePage, active: readonly number[], root?: boolean }) {
  const leaf = 'records' in page
  const kind = root ? (leaf ? 'Gyökérlevél' : 'Gyökér') : leaf ? 'Levél' : 'Belső lap'
  const contents = leaf ? page.records.join(', ') || 'üres'
    : bTreeSeparators(page).map(separator => separator ?? '–').join(', ') || 'nincs'
  return <li className={styles.branch}>
    <div className={styles.page} data-active={active.includes(page.id) || undefined}>
      <strong>{kind} · {page.id}. lap</strong>
      <span>{leaf ? 'Rekordok' : 'Elválasztók'}: {contents}</span>
      {active.includes(page.id) && <small>Érintett lap</small>}
    </div>
    {!leaf && <ul className={styles.children} role="list">
      {page.children.map(child => <PageBranch key={child.id} page={child} active={active} />)}
    </ul>}
  </li>
}

export function BTreeInsertionLab() {
  const id = useId()
  const ready = useSyncExternalStore(subscribe, clientIsReady, serverIsReady)
  const [mode, setMode] = useState<'insert' | 'delete'>('insert')
  const [drafts, setDrafts] = useState(samples)
  const [index, setIndex] = useState(0)
  const deleting = mode === 'delete'
  const keys = readArray(drafts[mode], 8)
  const valid = keys && new Set(keys).size === keys.length
    && keys.every(key => key >= 0 && key <= 99 && (deleting || (key !== 2 && key !== 6)))
  const frames = valid ? (deleting ? bTreeDeletionTrace(keys) : bTreeTrace(keys)) : []
  const frame = frames[index]

  function setInput(value: string) {
    setDrafts(previous => ({ ...previous, [mode]: value }))
    setIndex(0)
  }

  return <section className={`lab ${styles.lab}`} aria-labelledby={id}>
    <h3 id={id}>B-fa lapjai lépésenként</h3>
    <p>A leveleken legfeljebb két rekord fér el. A belső lapokon az elválasztó a balra álló gyermekrészfa legnagyobb kulcsa.</p>
    <fieldset className={styles.controls} disabled={!ready} aria-label="B-fa példa vezérlése">
      <div className={styles.mode}>
        <label htmlFor={`${id}-operation`}>Művelet</label>
        <select id={`${id}-operation`} value={mode} onChange={event => {
          setMode(event.currentTarget.value === 'delete' ? 'delete' : 'insert')
          setIndex(0)
        }}>
          <option value="insert">Beszúrás</option>
          <option value="delete">Törlés</option>
        </select>
      </div>
      {deleting && <p>A törlés a lecke befejezett beszúrási mintafájából indul.</p>}
      <label htmlFor={`${id}-keys`}>{deleting ? 'Törlendő kulcsok' : 'Beszúrandó kulcsok'}</label>
      <div className={styles.editor}>
        <input id={`${id}-keys`} value={drafts[mode]} maxLength={70} aria-invalid={!valid || undefined}
          aria-describedby={`${id}-rules`} onChange={event => setInput(event.currentTarget.value)} />
        <button type="button" className="button" onClick={() => setInput(samples[mode])}>Mintasor visszaállítása</button>
      </div>
      <p id={`${id}-rules`} role="status">{!valid && <strong>Érvénytelen kulcssor. </strong>}
        Adj meg 1–8 különböző egész kulcsot 0 és 99 között.{!deleting && ' A 2 és 6 már a fában van.'}
      </p>
      {frame && <GraphTraceControls index={index} last={frames.length - 1} onMove={setIndex} allowSeek={false} />}
    </fieldset>
    {frame && <>
      <LabStep title={frame.title} progress={{ index, last: frames.length - 1 }} idle label="A B-fa aktuális lépése"
        visual={<ul className={styles.tree} role="list" aria-label="A B-fa lapjai">
          <PageBranch page={frame.tree} active={frame.active} root />
        </ul>}>
        <p>{frame.detail}</p>
      </LabStep>
      <LabHistory index={index} onMove={setIndex} describe={i => frames[i].title} />
    </>}
    <noscript><p>A B-fa léptetéséhez JavaScript szükséges. A lecke kidolgozott példái szövegben is követhetők.</p></noscript>
  </section>
}
