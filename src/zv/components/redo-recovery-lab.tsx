'use client'

import { useId, useState, type ReactNode } from 'react'
import { GraphTraceControls } from './graph-trace-controls'
import { LabStep } from './lab-step'
import { diskAtCrash, formatRecord, initialDisk, redoLog, redoRecoveryTrace, suggestedCrashes, type Disk, type RedoFrame } from './redo-recovery-lab.trace'
import { withSubscripts as sub } from './transaction-label'
import controlStyles from './sequence-labs.module.css'
import styles from './transaction-lab.module.css'

const items = Object.keys(initialDisk)
const defaultCrash = 13

function showDisk(disk: Disk) {
  return items.map(item => `${item} = ${disk[item]}`).join(', ')
}

function listTransactions(transactions: string[]) {
  return sub([...transactions].sort().join(', '))
}

function frameTitle(frame: RedoFrame) {
  switch (frame.phase) {
    case 'crash': return 'Rendszerhiba'
    case 'locks': return '(1) Zárak felszabadítása'
    case 'scan': return '(2) Napló visszafelé: ' + sub(formatRecord(redoLog[frame.position - 1]))
    case 'consistent': return '(3) Konzisztens állapot: ' + (frame.position ? 'ellenőrzési pont' : 'a napló eleje')
    case 'redo': return '(4) Új érték: ' + sub(formatRecord(redoLog[frame.position - 1]))
    case 'done': return 'Helyreállítás kész'
  }
}

export function RedoRecoveryLab({ headingLevel }: { headingLevel?: '3' | '4' } = {}) {
  const Heading = headingLevel === '4' ? 'h4' : 'h3'
  const id = useId()
  const [crashAfter, setCrashAfter] = useState(defaultCrash)
  const [index, setIndex] = useState(0)
  const { frames, consistent } = redoRecoveryTrace(redoLog, crashAfter, initialDisk)
  const frame = frames[index]
  const last = frames.length - 1
  const previousDisk = frames[index - 1]?.disk ?? frame.disk
  const position = 'position' in frame ? frame.position : undefined
  const flushed = redoLog.slice(0, consistent).flatMap(record => record.kind === 'commit' ? [record.tx] : [])

  function crashAt(next: number) {
    setCrashAfter(next)
    setIndex(0)
  }

  let explanation: ReactNode
  switch (frame.phase) {
    case 'crash':
      explanation = <p>A stabil tárban {crashAfter} naplóbejegyzés van. A lemezen {consistent
        ? 'az utolsó ellenőrzési pont állapota van: akkor minden módosított blokk kikerült.'
        : 'a kiinduló értékek vannak, mert még nem volt ellenőrzési pont.'} A labor feltételezi, hogy {consistent
        ? 'az ellenőrzési pont után véglegesített' : 'a véglegesített'} írások még nem kerültek ki a lemezre.</p>
      break
    case 'locks':
      explanation = <p>Az összes zárat felszabadítjuk. A hiba előtt futó tranzakciók nem folytatódnak.</p>
      break
    case 'scan': {
      const record = redoLog[frame.position - 1]
      explanation = <p>{record.kind === 'commit'
        ? sub(`${record.tx} commit bejegyzését megtaláltuk, feljegyezzük.`)
        : 'Nem commit bejegyzés, tovább olvasunk visszafelé.'}</p>
      break
    }
    case 'consistent':
      explanation = <>
        <p>{frame.position
          ? 'Ellenőrzési pontnál az adatbázis konzisztens volt, korábbra nem kell visszamenni.'
          : 'Elértük a napló elejét, ez konzisztens állapot.'}
        {flushed.length > 0 && ` ${listTransactions(flushed)} az ellenőrzési pont előtt véglegesített, ezért nem kell újra végrehajtani.`}</p>
        <p>Feljegyzett tranzakciók: {frame.committed.length ? listTransactions(frame.committed) : 'nincs'}.
          {' '}Innen előre haladva írjuk be az új értékeket.</p>
      </>
      break
    case 'redo': {
      const record = redoLog[frame.position - 1]
      explanation = record.kind === 'update' && <p>{frame.applied
        ? sub(`${record.tx} feljegyzett, ezért ${record.item} := ${record.value} (előtte ${frame.previous}).`)
        : sub(`${record.tx} nem commitolt, a bejegyzését kihagyjuk.`)}</p>
      break
    }
    case 'done':
      explanation = <>
        <p><strong>Az adatbázis konzisztens: {showDisk(frame.disk)}.</strong>{' '}
          {frame.committed.length ? `Újra végrehajtva: ${listTransactions(frame.committed)}.` : 'Nem kellett semmit újra végrehajtani.'}
          {frame.lost.length > 0 && ` ${listTransactions(frame.lost)} hatása elveszett, mert nincs commit bejegyzése.`}</p>
        <p>A redo idempotens: ha a helyreállítás megszakad, egyszerűen megismételjük. Undo nem kell, mert a redo protokollban
          a tranzakció csak azután írja az adatbázist, hogy a (T, commit) bejegyzés a stabil tárba került.</p>
      </>
      break
  }

  return <section className="lab" aria-labelledby={id}>
    <Heading id={id}>Redo helyreállítás lépésenként</Heading>
    <p>Redo protokoll szerinti napló, kezdetben a lemezen {showDisk(initialDisk)}. Mozgasd a rendszerhiba helyét,
      és kövesd a helyreállítás négy lépését. Érdemes hibapontok: {suggestedCrashes.slice(0, -1).join('., ')}.
      és {suggestedCrashes.at(-1)}. bejegyzés után.</p>
    <div className="lab-controls">
      <label htmlFor={id + '-crash'}>Rendszerhiba helye</label>
      <select className={controlStyles.select} id={id + '-crash'} value={crashAfter} onChange={event => crashAt(Number(event.target.value))}>
        {redoLog.map((record, i) => <option key={i} value={i + 1}>{i + 1}. bejegyzés után · {sub(formatRecord(record))}</option>)}
      </select>
    </div>
    <GraphTraceControls index={index} last={last} onMove={setIndex} onReset={() => crashAt(defaultCrash)} />
    <LabStep title={frameTitle(frame)} progress={{ index, last }} next={frames[index + 1] && frameTitle(frames[index + 1])}
      visual={<figure className={styles.graph}>
        <figcaption>Napló a stabil tárban</figcaption>
        <ol className={styles.log} aria-label="Naplóbejegyzések">
          {redoLog.flatMap((record, i) => {
            const number = i + 1
            const lost = number > crashAfter
            const entry = 
              <li key={number} aria-current={number === position ? 'step' : undefined} data-lost={lost || undefined}>
                <span>{number}.</span><span>{sub(formatRecord(record))}</span>
                {!lost && record.kind === 'checkpoint' && <small>konzisztens állapot</small>}
              </li>
            return number === crashAfter ? [entry, <li key="crash" className={styles.crash}>Rendszerhiba itt{number < redoLog.length && ' · az alábbiak már nem kerültek a naplóba'}</li>] : [entry]
          })}
        </ol>
        <p><b>Értékek a lemezen</b></p>
        <dl className={styles.values} aria-label="Értékek a lemezen">
          {items.map(item => <div key={item} data-changed={frame.disk[item] !== previousDisk[item] || undefined}>
            <dt>{item}</dt><dd>{frame.disk[item]}</dd>
            {frame.disk[item] !== previousDisk[item] && <small>előtte {previousDisk[item]}</small>}
          </div>)}
        </dl>
      </figure>}>
      {explanation}
    </LabStep>
    <details className="recap">
      <summary>Teljes levezetés léptetés nélkül</summary>
      <p>A lemezen a hibakor: {showDisk(diskAtCrash(redoLog, crashAfter, initialDisk))}.</p>
      <ol>{frames.slice(1).map((step, i) => <li key={i}>{frameTitle(step)}</li>)}</ol>
      <p>Végeredmény: {showDisk(frames[last].disk)}.</p>
    </details>
  </section>
}
