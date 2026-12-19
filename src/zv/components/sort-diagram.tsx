import type { SortAlgorithm, SortFrame } from '@/lib/sequence-algorithms'
import styles from './sort-diagram.module.css'

export const sortingGuide = {
  bubble: { time: 'O(n²), csere nélküli első menetben O(n)', space: 'O(1)',
    lines: ['Járd be a még rendezetlen szomszédpárokat.', 'Ha a bal kulcs nagyobb, cseréld fel a párt.', 'Zárd le a jobb szélső helyet. Csere nélküli menet után állj meg.'] },
  insertion: { time: 'O(n²), rendezett tömbön O(n)', space: 'O(1)',
    lines: ['Tedd félre a következő kulcsot.', 'Amíg a bal szomszéd nagyobb, told jobbra.', 'Írd a félretett kulcsot az üres helyre.'] },
  merge: { time: 'Θ(n log n)', space: 'O(n)',
    lines: ['Felezd a tartományt és rendezd mindkét felét.', 'Másold a két felet a segédtömbbe.', 'Vedd a kisebb első kulcsot. Egyenlőségnél a bal félből válassz.'] },
  quick: { time: 'Átlagosan O(n log n) véletlen sorrendű különböző kulcsokon, legrosszabb esetben O(n²)', space: 'A hívási verem legfeljebb O(n)',
    lines: ['pivot ← a rész jobb szélső kulcsa, határ ← bal szél', 'A pivot előtti kulcsokra: ha kulcs ≤ pivot, cseréld a határra és növeld a határt.', 'Cseréld a pivotot a határra. Rendezd rekurzívan a két oldalt.'] },
  heap: { time: 'O(n log n), a kezdő kupacépítés O(n)', space: 'O(1) az iteratív süllyesztéssel',
    lines: ['Az utolsó szülőtől a gyökérig süllyessz.', 'Cseréld a gyökeret az aktív rész utolsó elemével és rövidítsd a kupacot.', 'Süllyesztés: amíg egy gyerek nagyobb, cserélj a nagyobb gyerekkel.'] },
} satisfies Record<SortAlgorithm, { time: string; space: string; lines: string[] }>

export function SortDiagram({ frame, previous, algorithm, finished, changed, domain }: {
  previous?: SortFrame
  frame: SortFrame; algorithm: SortAlgorithm; finished: boolean; changed: number[]; domain: number[]
}) {
  const values = frame.entries.map(item => item.value)
  const min = Math.min(0, ...domain)
  const max = Math.max(0, ...domain)
  const span = max - min || 1
  const baseline = 100 * -min / span
  const heapSize = frame.finalFrom ?? values.length
  const swapped = previous && changed.length === 2
    && previous.entries[changed[0]].originalIndex === frame.entries[changed[1]].originalIndex
    && previous.entries[changed[1]].originalIndex === frame.entries[changed[0]].originalIndex
  const showKeys = values.length <= 8 && values.every(value => String(value).length <= 2)
  const state = (i: number) => finished || i >= heapSize ? 'kész' : frame.pivot === i ? 'pivot'
    : changed.includes(i) ? 'írás' : frame.compared.includes(i) ? 'vizsgált' : undefined
  if (algorithm === 'heap' && heapSize > 0) {
    const width = Math.max(232, 48 * 2 ** Math.floor(Math.log2(heapSize)))
    // Both siblings and parent/child comparisons identify the same local subtree.
    const deepest = Math.max(0, ...frame.compared.filter(i => i < heapSize))
    const parentIndex = deepest ? Math.floor((deepest - 1) / 2) : 0
    const family = [parentIndex, parentIndex * 2 + 1, parentIndex * 2 + 2].filter(i => i < heapSize)
    const point = (i: number) => {
      const level = Math.floor(Math.log2(i + 1))
      return { x: width * (i + 1.5 - 2 ** level) / 2 ** level, y: 24 + 52 * level }
    }
    const height = point(heapSize - 1).y + 24
    return <figure className={styles.figure}>
      <figcaption>Aktív kupac · {heapSize} elem</figcaption>
      <div className={styles.tree} role="region" aria-label="Kupacfa" data-levels={Math.floor(Math.log2(heapSize))}>
        <div className={styles.family}>
          <strong>{parentIndex === 0 ? 'Gyökér' : 'Vizsgált részfa'} · {parentIndex}. index</strong>
          <div>{family.map(i => <span key={i} data-state={state(i)}>
            <small>{i === parentIndex ? 'Szülő' : i % 2 ? 'Bal' : 'Jobb'}</small>
            <b>{values[i]}</b>
          </span>)}</div>
        </div>
        <svg viewBox={`0 0 ${width} ${height}`} aria-hidden="true" style={{ maxWidth: width * 1.25 }}>
          {values.slice(1, heapSize).map((_, j) => {
            const parent = point(Math.floor(j / 2)), child = point(j + 1)
            return <line key={j} x1={parent.x} y1={parent.y} x2={child.x} y2={child.y} />
          })}
          {values.slice(0, heapSize).map((v, i) => <g key={i} data-state={state(i)}>
            <circle cx={point(i).x} cy={point(i).y} r={20} />
            <text x={point(i).x} y={point(i).y} style={{fontSize:String(v).length===4?13:16}}>{String(v).length > 4 ? '#' + i : v}</text></g>)}
        </svg>
      </div>
    </figure>
  }
  return <figure className={styles.figure}>
    <figcaption>Kulcsok a tömb sorrendjében</figcaption>
    <div className={styles.bars} aria-hidden="true">
      {values.map((v, i) => {
        const distance = swapped && changed.includes(i) ? changed[0] + changed[1] - 2 * i : 0
        return <div key={i} className={styles.track} data-state={state(i)}>
          <div key={frame.entries[i].originalIndex} className={styles.column}
            data-swap={distance !== 0 || undefined} style={{ '--offset': distance } as React.CSSProperties}>
            <i style={{ bottom: `${v < 0 ? baseline + 100 * v / span : baseline}%`, height: `${Math.abs(v) * 100 / span}%` }} />
            {showKeys && <b>{v}</b>}
          </div>
          <span>{frame.pivot === i ? 'P' : changed.includes(i) ? '↔' : frame.compared.includes(i) ? '◆' : finished ? '✓' : ''}</span>
        </div>
      })}
    </div>
    <small>◆ vizsgált kulcs · ↔ átírt hely{algorithm === 'quick' && ' · P pivot'}</small>
  </figure>
}
