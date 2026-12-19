export function rowLockTrace(outcome: 'commit' | 'rollback') {
  const starting = 100
  const firstWrite = starting + 30
  const committedByFirst = outcome === 'commit' ? firstWrite : starting
  const secondWrite = committedByFirst + 20

  return [
    { title: 'Kezdőállapot', committed: starting, pending: null, owner: null, waiting: false,
      action: 'A készlet commitolt értéke 100. Mindkét tranzakció Read Committed izolációban fut.' },
    { title: 'T₁ módosít', committed: starting, pending: firstWrite, owner: 'T₁', waiting: false,
      action: 'T₁ 30 egységgel növeli a készletet. A 130 még T₁ nem commitolt értéke.' },
    { title: 'T₂ várakozik', committed: starting, pending: firstWrite, owner: 'T₁', waiting: true,
      action: 'T₂ ugyanazt a sort kéri SELECT FOR UPDATE-tal. T₂ vár T₁-re, így még nem kapott értéket.' },
    { title: 'T₂ megkapja a sorzárat', committed: committedByFirst, pending: null, owner: 'T₂', waiting: false,
      action: 'T₁ ' + (outcome === 'commit' ? 'commitol' : 'visszagörget') +
        '. T₂ folytatódik, és a ' + committedByFirst + ' értékű sort olvassa és zárolja.' },
    { title: 'T₂ módosít', committed: committedByFirst, pending: secondWrite, owner: 'T₂', waiting: false,
      action: 'T₂ a beolvasott ' + committedByFirst + ' értékhez ad 20-at. Az eredmény ' + secondWrite + ', még commit nélkül.' },
    { title: 'T₂ commitol', committed: secondWrite, pending: null, owner: null, waiting: false,
      action: 'T₂ elengedi a sorzárat. A készlet commitolt végső értéke ' + secondWrite + '.' },
  ]
}
