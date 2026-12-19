'use client'

import { useId, useState } from 'react'
import { sparseIndexCost, sparseIndexPage } from '@/lib/sparse-index'
import { GraphTraceControls, useStableControls } from './graph-trace-controls'
import { LabStep } from './lab-step'
import { LabNumber, LabPrediction, validLabNumber } from './lab-challenge'
import { sparseSearchPath } from './sparse-index-lab.trace'
import styles from './sparse-index-lab.module.css'

const recordOptions = [6_400, 96_000, 1_600_001]
const preparation = ['Lapkapacitás', 'Az adatlapok száma', 'Az indexszintek felépítése']
const fmt = new Intl.NumberFormat('hu-HU').format
const { bytes, headerBytes, recordBytes, slotBytes, indexEntryBytes } = sparseIndexPage

export function SparseIndexLab({ headingLevel }: { headingLevel?: '3' | '4' } = {}) {
  const Heading = headingLevel === '4' ? 'h4' : 'h3'
  const id = useId()
  const [value, setValue] = useState(String(recordOptions[1]))
  const [index, setIndex] = useState(0)
  const [attempt, setAttempt] = useState(0)
  const [checked, setChecked] = useState(false)
  const limit = 10_000_000
  const valid = validLabNumber(value, limit)
  const records = valid ? Number(value) : recordOptions[1]
  const cost = sparseIndexCost(records)
  const { usableBytes, recordsPerPage, entriesPerPage, dataPages, levels, coldReads, cachedRootReads } = cost
  const key = Math.min(42_017, records)
  const path = sparseSearchPath(cost, records, key)
  const steps = [...preparation, ...path.map(node => node.label + ' · ' + fmt(node.page) + '. lap')]
  const last = steps.length - 1
  const reads = Math.max(0, index - preparation.length + 1)
  const cached = Math.max(0, reads - 1)
  const active = path[reads - 1]
  // The prediction's explanation opens above the controls at the last step.
  const controls = useStableControls<HTMLDivElement>(String(index === last))
  const explanation = [
    'A fejlécet minden lapból levonjuk. Csak az adatrekordhoz számolunk külön slotot.',
    'A maradék rekordoknak is kell egy lap, ezért az osztás eredményét felfelé kerekítjük.',
    'Alsó laponként egy kezdőkulcsot és egy mutatót tárolunk. Akkor állunk meg, amikor a gyökér egyetlen lapra fér.',
    ...path.map(({child, entry, first, nextKey}) => child === null
      ? `A keresett kulcs a lap ${entry}. rekordjáé (${fmt(key)} − ${fmt(first)} + 1). Az adatlapot is be kell olvasni.`
      : `${entry}. bejegyzés · ${fmt(first)} ≤ ${fmt(key)}. ${nextKey === null
        ? 'Ez a lap utolsó bejegyzése.' : `A következő kulcs (${fmt(nextKey)}) már túl nagy.`} A mutató célja a következő szint ${fmt(child)}. lapja.`),
  ]
  function changeCount(next: string) {
    setValue(next)
    setIndex(0)
    setChecked(false)
    setAttempt(n => n + 1)
  }

  const capacities = <div className={styles.math}>
    <span>Hasznos hely · bájt</span>
    <strong>{fmt(bytes)} − {headerBytes} = {fmt(usableBytes)}</strong>
    <span>Rekord / adatlap</span>
    <strong>⌊{fmt(usableBytes)} ÷ ({recordBytes} + {slotBytes})⌋ = {recordsPerPage}</strong>
    <span>Bejegyzés / indexlap</span>
    <strong>⌊{fmt(usableBytes)} ÷ {indexEntryBytes}⌋ = {entriesPerPage}</strong>
  </div>
  const count = <>⌈{fmt(records)} ÷ {recordsPerPage}⌉ = <b>{fmt(dataPages)} adatlap</b></>
  const levelCounts = <ol className={styles.levels} aria-label="Az indexszintek számítása">
    {levels.map(({entries,pages},i) => <li key={i}>
      {pages === 1 ? 'Gyökér' : 'Indexszint ' + (i + 1)} · ⌈{fmt(entries)} ÷ {entriesPerPage}⌉ = <b>{fmt(pages)} lap</b>
    </li>)}
  </ol>
  const total = <p>Szintenként egy lapot olvasunk. {levels.length} indexlap + 1 adatlap = <b>{coldReads} lapolvasás</b>.
    Pufferelt gyökérrel {coldReads} − 1 = <b>{cachedRootReads} lapolvasás</b>.</p>
  const derivation = <div className={styles.derivation} data-index-derivation>
    {capacities}
    <div>{count}{levelCounts}{total}</div>
  </div>

  return <section className="lab" aria-labelledby={id}>
    <Heading id={id}>Többszintű ritka index számítása</Heading>
    <p>A rendezett állomány kulcsai 1-től indulnak, hézag nélkül. Az utolsó kivételével minden lap tele van a saját szintjén.</p>
    <LabNumber label="Rekordok száma" presets={recordOptions} limit={limit} value={value} onChange={changeCount} />
    {valid && <>
      <p className={styles.source}>Egy lap {fmt(bytes)} bájt, ebből {headerBytes} a fejléc. Rekord és slot együtt {recordBytes} + {slotBytes} bájt,
        egy indexbejegyzés {indexEntryBytes} bájt. A gyökér külön lapon van. A keresett kulcs {fmt(key)}.</p>
      <LabPrediction key={attempt} question="Hány lapot olvasunk hideg pufferrel?"
        options={['2 lapot','3 lapot','4 lapot']} answer={coldReads + ' lapot'} revealed={checked || index === last}
        check={{onCheck: () => setChecked(true), explanation: checked ? derivation : total}} />
      <div ref={controls}>
        <GraphTraceControls index={index} last={last} onMove={setIndex} onReset={() => changeCount(String(recordOptions[1]))} />
      </div>
      <LabStep title={steps[index]} progress={{ index, last }} next={steps[index + 1]}
        visual={<figure className={styles.map}>
          <figcaption>{reads ? 'Keresett kulcs · ' + fmt(key) : 'Állomány · ' + fmt(records) + ' rekord'}</figcaption>
          {index === 0 && capacities}
          {index === 1 && <div className={styles.math}>{count}
            <span>Az utolsó adatlap telítettsége</span>
            <strong>{records - (dataPages - 1) * recordsPerPage} / {recordsPerPage} rekord</strong>
          </div>}
          {index === 2 && <>{count}{levelCounts}</>}
          {reads > 0 && <>
            <div className={styles.reads} data-index-reads>
              <span>Hideg puffer <b>{reads}</b></span>
              <span>Pufferelt gyökér <b>{cached}</b></span>
            </div>
            <ol className={styles.path} aria-label="Érintett szintek">
              {path.map((node,i) => <li key={node.label} aria-current={node === active ? 'step' : undefined}
                data-visited={i < reads || undefined}>
                <span aria-hidden="true">{i < reads ? i + 1 : '·'}</span>
                <div><strong>{node.label}</strong> · {fmt(node.pages)} lap
                  {i < reads && <small>{node === active ? 'Most' : 'Beolvasva'} · {fmt(node.page)}. lap</small>}
                  {i < reads && <small>{node.child === null ? 'Kulcsok' : 'Kiválasztott ág'} · {fmt(node.first)}–{fmt(node.last)}</small>}
                </div>
              </li>)}
            </ol>
          </>}
        </figure>}>
        <p>{explanation[index]}</p>
        {active && <p>Hideg pufferrel {reads}, pufferelt gyökérrel {cached} lapolvasás. {reads === 1 && 'Ha a gyökér már a memóriában van, nem kell lemezről beolvasni.'}</p>}
      </LabStep>
      {index === last && <p>Próbáld ki az 1 600 000 és az 1 600 001 rekordos állományt. Az új adatlap miatt a 200 × 200 lapos határon új indexszint kell.</p>}
      <details className="recap"><summary>Teljes levezetés léptetés nélkül</summary>
        {!checked && derivation}
        <p>A keresett kulcs {fmt(key)}. Mindig a legnagyobb olyan kezdőkulcsot választjuk, amely nem nagyobb a keresettnél.</p>
        <ol>{path.map((node,i) => <li key={node.label}><b>{steps[i + preparation.length]}</b> · {explanation[i + preparation.length]}</li>)}</ol>
      </details>
    </>}
  </section>
}
