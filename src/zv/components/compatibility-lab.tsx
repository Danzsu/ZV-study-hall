'use client'

import { useId, useState, useSyncExternalStore } from 'react'
import { compatibilityTrace } from '../lib/compatibility-trace'
import { GraphTraceControls } from './graph-trace-controls'
import { LabStep } from './lab-step'
import styles from './compatibility-lab.module.css'

const subscribeToReadiness = () => () => {}
const clientIsReady = () => true
const serverIsReady = () => false

export function CompatibilityLab({ release, schema, previousSchema, smokeCheck }: {
  release: string
  schema: string
  previousSchema: string
  smokeCheck: string
}) {
  const id = useId()
  const ready = useSyncExternalStore(subscribeToReadiness, clientIsReady, serverIsReady)
  const [reads, setReads] = useState(true)
  const [writes, setWrites] = useState(true)
  const [index, setIndex] = useState(0)
  const steps = compatibilityTrace(reads, writes)
  const last = steps.length - 1
  const active = steps[index]
  const success = reads && writes
  const resolved = index > 2
  const status = (passes: boolean) => passes ? 'Sikeres' : 'Sikertelen'
  const branchStatus = (selected: boolean) => {
    if (!resolved) return 'A próbák eredményére vár'
    return selected ? 'Kiválasztott ág' : 'Kimaradt'
  }

  const stepsContent = {
    prepare: ['Próba előkészítése', `Futtasd a ${release} alkalmazást a ${schema} sémával elkülönített, szintetikus adatokon.`],
    read: ['Olvasási próba', `${status(reads)}. Ellenőrizd, hogy a korábbi és a kiadás óta létrejött rekordokat is helyesen olvassa-e az alkalmazás.`],
    write: ['Írási próba', `${status(writes)}. Ellenőrizd a létrehozást és a módosítást. A két próba eredménye együtt dönti el, hogy válthatunk-e alkalmazásverziót.`],
    approve: ['Jóváhagyás szükséges', `Mindkét próba sikeres. A ${release} alkalmazás visszaállítása jóváhagyható a ${schema} séma megtartásával.`],
    switch: ['Az alkalmazás visszaállítása', `Jóváhagyás után telepítsd a ${release} csomagot. A ${schema} séma és az új rekordok a helyükön maradnak.`],
    smoke: ['Füstteszt', `Gyors próbával ellenőrizd ${smokeCheck}. Csak sikeres füstteszt után zárd le a visszaállítást.`],
    block: ['Az alkalmazáscsere megáll', `Legalább az egyik próba sikertelen, ezért a ${release} csomag közvetlen telepítése a ${schema} sémával nem biztonságos.`],
    alternatives: ['Javító kiadás vagy sématerv', `Ha a hibát egy javító kiadás megoldja a ${schema} sémán, maradhat a séma. Vizsgáld meg a ${previousSchema} visszaállítását, ha a korábbi alkalmazásra vissza kell térni és a javító kiadás nem járható.`],
    'restore-check': ['A séma-visszaállítás feltétele', `A ${previousSchema} sémát csak jóváhagyás után állítsd vissza. Előbb próbáld ki az elkülönített visszaállítást, és igazold, hogy a kiadás óta létrejött rekordok megőrizhetők és visszatölthetők. Ha ez nincs igazolva, állj meg.`],
  }
  const [title, detail] = stepsContent[active]

  return <section className={`lab ${styles.lab}`} aria-labelledby={id}>
    <h3 id={id}>{release} és {schema} kompatibilitási próba</h3>
    <p>Állítsd be a két szimulált próba eredményét, majd lépj végig a visszaállítási döntésen.</p>
    <fieldset className={styles.controls} aria-label="A próba vezérlői" disabled={!ready}>
      <div className={styles.inputs}>
        <label><input type="checkbox" checked={reads} onChange={event => {
          setReads(event.target.checked)
          setIndex(0)
        }} /> Sikeres olvasási próba</label>
        <label><input type="checkbox" checked={writes} onChange={event => {
          setWrites(event.target.checked)
          setIndex(0)
        }} /> Sikeres írási próba</label>
      </div>
      <GraphTraceControls index={index} last={last} onMove={setIndex} allowSeek={false} />
    </fieldset>
    <LabStep progress={{ index, last }} title={title} label="A kompatibilitási próba menete" idle={index < last}
      visual={<div className={styles.flow}>
        <dl aria-label="Tesztállapot">
          <div><dt>Olvasás</dt><dd>{index >= 1 ? status(reads) : 'Próba előtt'}</dd></div>
          <div><dt>Írás</dt><dd>{index >= 2 ? status(writes) : 'Próba előtt'}</dd></div>
        </dl>
        <ul aria-label="Döntési ágak">
          <li aria-current={resolved && success ? 'step' : undefined}>
            <strong>Siker</strong> · {branchStatus(success)}
          </li>
          <li aria-current={resolved && !success ? 'step' : undefined}>
            <strong>Hiba</strong> · {branchStatus(!success)}
          </li>
        </ul>
      </div>}>
      <p>{detail}</p>
    </LabStep>
  </section>
}
