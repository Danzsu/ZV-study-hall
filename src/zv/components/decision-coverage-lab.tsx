'use client'

import { useId, useState } from 'react'
import { bookingCases, bookingPath, decisionCoverageTrace } from '../lib/decision-coverage'
import { LabStep } from './lab-step'
import { LabPrediction } from './lab-challenge'
import { GraphTraceControls } from './graph-trace-controls'
import base from './graph-degree-lab.module.css'
import styles from './graph-algorithm-lab.module.css'
import coverage from './decision-coverage-lab.module.css'

const decisions = [
  { id: 'threshold', label: 'pont ≥ 50' },
  { id: 'late', label: 'késett' },
] as const
const outcomes = [false, true] as const

function outcomeLabel(value: boolean) {
  return value ? 'igaz' : 'hamis'
}

function bookingLabel({ score, late }: { score: number; late: boolean }) {
  return `${score} pont, ${late ? 'késett' : 'nem késett'}`
}

export function DecisionCoverageLab() {
  const heading = useId()
  const [selected, setSelected] = useState([true, true, false, false])
  const [index, setIndex] = useState(0)
  const steps = decisionCoverageTrace(bookingCases.filter((_, caseIndex) => selected[caseIndex]))
  const { current, covered, paths, visitedPaths } = steps[index]
  const decisionLabel = current && decisions.find(({ id }) => id === current.decision)!.label
  const last = steps.length - 1
  const final = steps[last]
  const missingCases = bookingCases.filter(booking => !final.visitedPaths.has(bookingPath(booking)))
  const currentPath = current?.decision === 'late' ? bookingPath(current.booking) : undefined
  const next = steps[index + 1]?.current
  const nextTitle = next && `${bookingLabel(next.booking)} · ${next.decision === 'threshold' ? 'pont ≥ 50' : 'késett'}`

  return <section className={`lab ${base.lab} ${styles.lab}`} aria-labelledby={heading}>
    <h3 id={heading}>Döntési kimenetek lefedettsége</h3>
    <p>Egy foglalásnál két feltételt vizsgálunk egymás után. A második ellenőrzés az első eredményétől függetlenül mindig lefut.</p>
    <fieldset>
      <legend>Tesztesetek</legend>
      {bookingCases.map((booking, caseIndex) => <label className={styles.flowToggle} key={caseIndex}>
        <input type="checkbox" checked={selected[caseIndex]} onChange={event => {
          const checked = event.target.checked
          setSelected(cases => cases.map((chosen, i) => i === caseIndex ? checked : chosen))
          setIndex(0)
        }} />
        {bookingLabel(booking)}
      </label>)}
    </fieldset>
    {last > 0 && <LabPrediction key={selected.join()} question="Hány különböző döntési kimenetet fednek le a kijelölt esetek?"
      options={['2 / 4','3 / 4','4 / 4']} answer={final.covered.size + ' / 4'} revealed={index === last}
      check={{ onCheck: () => setIndex(last), explanation: <div className={coverage.explanation} data-path-summary>
        <p>A kijelölt tesztek {final.covered.size} döntési kimenetet és {final.paths} teljes végrehajtási utat fednek le a négyből.</p>
        {missingCases.length > 0 && <p>A hiányzó utakhoz próbáld ki ezeket az eseteket: {missingCases.map(bookingLabel).join(' · ')}.</p>}
      </div> }} />}
    <GraphTraceControls index={index} last={last} onMove={setIndex} />
    <LabStep visual={<><dl className={coverage.branches}>
      {decisions.map(({ id, label }) => <div key={id}>
        <dt><code>{label}</code>{current?.decision === id && ' · Most vizsgált döntés'}</dt>
        {outcomes.map(value => <dd key={String(value)} data-covered={covered.has(`${id}:${value}`) || undefined}
          data-current={current?.decision === id && current.value === value || undefined}>
          {outcomeLabel(value)}<small>{current?.decision === id && current.value === value
            ? current.isNew ? '✓ Most először' : '↻ Ismét bejárt ág'
            : covered.has(`${id}:${value}`) ? '✓ lefedve' : '○ hiányzik'}</small>
        </dd>)}
      </div>)}
    </dl>
      <table className={coverage.paths}>
        <caption>Teljes végrehajtási utak</caption>
        <thead><tr><th scope="col">Pont</th><th scope="col">Nem késett</th><th scope="col">Késett</th></tr></thead>
        <tbody>{outcomes.map(threshold => <tr key={String(threshold)}>
          <th scope="row">{threshold ? '≥ 50' : '< 50'}</th>
          {outcomes.map(late => {
            const path = `${threshold}:${late}` as const
            const visited = visitedPaths.has(path)
            return <td key={String(late)} data-visited={visited || undefined} data-current={currentPath === path || undefined}>
              {currentPath === path ? 'Most bejárva' : visited ? 'Bejárva' : 'Hiányzik'}
            </td>
          })}
        </tr>)}</tbody>
      </table>
    </>} next={nextTitle} idle={last === 0} progress={{ index, last }}
      title={current ? bookingLabel(current.booking) : 'Kezdőállapot'}>
      <p>{current
        ? `${decisionLabel} → ${outcomeLabel(current.value)}. ${current.isNew ? 'Új kimenetet fedtünk le.' : 'Ezt a kimenetet már lefedtük.'}`
        : last === 0 ? 'Jelölj ki legalább egy tesztesetet.' : 'Még egyik döntési kimenetet sem vizsgáltuk.'}</p>
      <p>Döntési kimenetek: {covered.size}/4 ({covered.size * 25}%). Teljes utak: {paths}/4.</p>
    </LabStep>
    <details className="recap">
      <summary>Szöveges megoldás</summary>
      <ol className={coverage.solution}>
        <li>40 pont és nincs késés. A két döntés eredménye hamis, hamis. Ez két új kimenet, tehát 2/4, azaz 50%.</li>
        <li>60 pont és nincs késés. Az eredmény igaz, hamis. Csak az első döntés igaz kimenete új, így 3/4, azaz 75%.</li>
        <li>50 pont és késés. Az eredmény igaz, igaz. Az 50 pontos határérték teljesíti az első feltételt, a késés igaz kimenete pedig 4/4-re, azaz 100%-ra emeli a döntési lefedettséget.</li>
      </ol>
      <p>Három teljes végrehajtási utat próbáltunk ki a négyből. A hamis, igaz párhoz válaszd még a 40 pontos, késve érkező esetet. A döntési lefedettség már 100%, a teljes utak száma ekkor nő 3-ról 4-re.</p>
    </details>
  </section>
}
