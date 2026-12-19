'use client'

import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import styles from './lesson-horizontal-scroll.module.css'

const content = {
  table: { selector: 'table', regionClass: 'table-scroll', label: 'Görgethető táblázat', hint: 'A táblázat vízszintesen görgethető.' },
  formula: { selector: '.katex', regionClass: 'katex-display', label: 'Görgethető képlet', hint: 'A képlet vízszintesen görgethető.' },
}

export function LessonHorizontalScroll({ kind, label, className, focusOnlyWhenOverflowing = false, children }: {
  kind: keyof typeof content
  label?: string
  className?: string
  focusOnlyWhenOverflowing?: boolean
  children: ReactNode
}) {
  const region = useRef<HTMLElement>(null)
  const hintId = useId()
  const [edges, setEdges] = useState<{ start: boolean; end: boolean }>()
  const { selector, regionClass, label: defaultLabel, hint } = content[kind]

  useEffect(() => {
    const scroll = region.current
    const body = scroll?.querySelector(selector)
    if (!scroll || !body) return

    const measure = () => {
      const offset = Math.abs(scroll.scrollLeft)
      const remaining = scroll.scrollWidth - scroll.clientWidth - offset
      const start = offset > 1
      const end = remaining > 1
      setEdges(previous => previous?.start === start && previous.end === end ? previous : { start, end })
    }

    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(scroll)
    observer.observe(body)
    scroll.addEventListener('scroll', measure, { passive: true })
    return () => {
      observer.disconnect()
      scroll.removeEventListener('scroll', measure)
    }
  }, [selector])

  const overflowing = edges?.start || edges?.end
  const Block = kind === 'table' ? 'div' : 'span'
  const Hint = kind === 'table' ? 'p' : 'span'
  return <Block className={kind === 'table' ? styles.block : styles.formula}>
    <Block className={styles.viewport} data-overflow-start={edges?.start ?? false} data-overflow-end={edges?.end ?? false}>
      <Block ref={node => { region.current = node }} className={className ? `${regionClass} ${className}` : regionClass}
        tabIndex={!focusOnlyWhenOverflowing || !edges || overflowing ? 0 : undefined} role="region"
        aria-label={label ?? defaultLabel} aria-describedby={overflowing ? hintId : undefined}>{children}</Block>
    </Block>
    {overflowing && <Hint id={hintId} className={styles.hint}>{hint}</Hint>}
  </Block>
}
