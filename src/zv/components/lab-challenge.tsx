'use client'

import { useId, useState, type ReactNode } from 'react'
import styles from './lab-challenge.module.css'

export function LabNumber({ label, presets, limit, value, onChange }: {
  label: string
  presets: readonly number[]
  limit: number
  value: string
  onChange: (value: string) => void
}) {
  const id = useId()
  const valid = validLabNumber(value, limit)
  return <div className={styles.inputs}>
    <label>{label}
      <select value={presets.includes(Number(value)) && valid ? Number(value) : ''}
        onChange={event => onChange(event.target.value)}>
        {(!valid || !presets.includes(Number(value))) && <option value="" disabled>Saját érték</option>}
        {presets.map(n => <option key={n} value={n}>{n.toLocaleString('hu-HU')}</option>)}
      </select>
    </label>
    <label>Saját érték
      <input type="text" inputMode="numeric" value={value} aria-invalid={!valid}
        aria-describedby={id} onChange={event => onChange(event.target.value)} />
    </label>
    <small id={id} role={valid ? undefined : 'alert'}>{valid ? 'Tartomány' : 'Adj meg egész számot'} · 1–{limit.toLocaleString('hu-HU')}</small>
  </div>
}

export function validLabNumber(value: string, limit: number) {
  return /^\d+$/.test(value) && Number(value) >= 1 && Number(value) <= limit
}

export function LabPrediction({ question, options, answer, revealed, check, hint }: {
  question: string
  options: readonly string[]
  answer: string
  revealed: boolean
  hint?: ReactNode
  check?: { onCheck: () => void; explanation: ReactNode }
}) {
  const name = useId()
  const [guess, choose] = useState('')
  const canCheck = Boolean(guess) && !revealed
  const feedback = <div aria-live="polite">{hint}{revealed && <>
    <p>
      {guess && (guess === answer ? 'Helyes tipp. ' : check ? 'A tipped eltér a megoldástól. ' : 'Lépj vissza, és próbáld újra. ')}
      Megoldás · <strong>{answer}</strong>
    </p>
    {check?.explanation}
  </>}</div>
  return <>
    <fieldset className={styles.prediction} disabled={revealed}>
      <legend>{question}</legend>
      {options.map(option => <label key={option}>
        <input type="radio" name={name} value={option} checked={guess === option} onChange={() => choose(option)} />
        {option}
      </label>)}
      {!check && feedback}
    </fieldset>
    {check && <>
      <button className="button" type="button" aria-disabled={!canCheck} onClick={({ currentTarget }) => {
        if (!canCheck) return
        check.onCheck()
        if (window.innerHeight - currentTarget.getBoundingClientRect().bottom < 180) {
          currentTarget.scrollIntoView({ block: 'center', behavior: 'instant' })
        }
      }}>Tipp ellenőrzése</button>
      {feedback}
    </>}
  </>
}
