import { branch, exercise, frame } from './frames'

const pages = 4096, header = 96, record = 150, slot = 4, count = 50013
const usable = pages - header, width = record + slot, capacity = Math.floor(usable / width)
const size = exercise('Lapméretből állományméret', '4096 B-os lap, 96 B fejléc, 150 B rekord, 4 B slot. Összesen 50 013 rekord.', [
  branch('Lapok kiosztása',
    frame('Üres lap', 'Még a fejléc helyét is tartalmazza.', ['Teljes méret', pages + ' B']),
    frame('Fejléc levonása', 'A metaadatok helyét nem tölthetjük ki rekordokkal.', ['4096 − 96', usable + ' B']),
    frame('Slot hozzászámítása', 'Minden rekord saját slotot igényel.', ['150 + 4', width + ' B']),
    frame('Egész rekordok', 'A rekord nem nyúlik át a következő lapra.', ['⌊4000 / 154⌋', capacity + ' rekord/lap'], ['Maradék', (usable % width) + ' B']),
    frame('Utolsó lap', 'A maradék rekordokhoz még egy egész lap kell.', ['2000. lap', capacity + ' rekord'], ['2001. lap', count % capacity + ' rekord'], ['Összesen', Math.ceil(count / capacity) + ' lap'])),
], 'Elférne még egy rekord a teli lapon maradt 150 bájton?', 'A slottal együtt 154 B kell, így 4 B hiányzik.')

const bucket = [[9, 13], [17, 21]]
function hashSearch(key: number) {
  const frames = [frame('Hideg puffer', 'A kosár egyik lapja sincs memóriában.', ['Lánc', '[9,13] → [17,21]'], ['Olvasás', '0']),
    frame('Kosár kiszámítása', 'A hashfüggvény kiszámítása nem adatlapolvasás.', ['Kulcs mod 4', String(key % 4)], ['Olvasás', '0'])]
  for (const [i, values] of bucket.entries()) {
    const found = values.includes(key)
    frames.push(frame('L' + (i + 1) + ' olvasása', found ? 'A kulcs itt található.' : i === 0 ? 'Nincs találat, követjük a túlcsordulási mutatót.' : 'A lánc végén nincs további lap.',
      ['Puffer', bucket.slice(0, i + 1).map((_, j) => 'L' + (j + 1)).join(', ')], ['Lap', values.join(', ')], ['Kimenet', found ? 'Találat: ' + key : i === 1 ? 'Hiány' : 'Folytatás'], ['Olvasás / írás', (i + 1) + ' / 0']))
    if (found) break
  }
  return branch('Hash · ' + key, ...frames)
}
const heapPages = [[7,9],[13,1],[8,17],[21,11],[3,4]]
const heap = exercise('Heap és hash', 'Öt rendezetlen heaplap. A hash-kosár kétlapos lánc, h(k) = k mod 4. A keresések hideg pufferből indulnak.', [
  branch('Heap · 25 keresése', frame('Keresés indítása', 'Rendezettségi garancia nélkül bármelyik lapon lehet a kulcs.', ['Lapok', heapPages.map(p => '[' + p + ']').join(' → ')], ['Olvasás / írás', '0 / 0']),
    ...heapPages.map((p,i) => frame('P' + i + ' olvasása', i === 4 ? 'Minden lapot megvizsgáltunk, 25 hiányzik.' : '25 nincs a lapon, a következő lapot is ellenőrizni kell.', ['Vizsgált lap', String(p)], ['Olvasás / írás', (i+1) + ' / 0']))),
  ...[13,21,25].map(hashSearch),
  branch('Törlés, majd egyedi beszúrás', frame('Kezdő lánc', '13 az első lapon van.', ['L1 → L2', '[9,13] → [17,21]']),
    frame('13 törlése', 'Az első lapon megüresedik a slot. A következő művelet saját hideg pufferből indul.', ['Lánc', '[9,–] → [17,21]']),
    frame('25 keresése L1-en', 'Az üres helyet megjegyezzük, de az egyediséget még ellenőrizni kell.', ['Puffer', 'L1'], ['Beszúrás I/O', '1 / 0']),
    frame('25 keresése L2-n', 'A lánc végéig nincs azonos kulcs.', ['Puffer', 'L1, L2'], ['Beszúrás I/O', '2 / 0']),
    frame('L1 kiírása', 'A megjegyzett slot felhasználható.', ['Lánc', '[9,25] → [17,21]'], ['Beszúrás I/O', '2 / 1'])),
], 'Elég ez az egy lánc a [12,22] tartományhoz?', '14 mod 4 = 2, így a tartomány más kosarat is érint.')

const original = 'P0 [10,18,24] · P1 [30,39,47] · P2 [55,64,70] · P3 [81,90,98]'
const sparse = exercise('Egyszintű ritka index', original + '. Az indexlap minden adatlap első kulcsát tárolja.', [
  branch('42 keresése, beszúrása és törlése',
    frame('Kiinduló lapok', 'A bejegyzéseket a lapminimum szerint rendezzük.', ['Index', '10→P0 · 30→P1 · 55→P2 · 81→P3'], ['Olvasás', '0']),
    frame('Indexlap olvasása', '30 ≤ 42 < 55, ezért P1 a jelölt.', ['Cél', 'P1'], ['Olvasás', '1']),
    frame('Adatlap olvasása', 'A jelölt lapon nincs 42.', ['P1', '30, 39, 47'], ['Olvasás', '2']),
    frame('Beszúrás', 'A háromhelyes lap túlcsordul.', ['P1 ideiglenesen', '30, 39, 42, 47']),
    frame('Laphasítás', 'A jobb fél új lapra kerül.', ['P1', '30, 39'], ['P4', '42, 47']),
    frame('Indexbővítés', 'Az új lap minimuma saját bejegyzést kap.', ['Index', '10→P0 · 30→P1 · 42→P4 · 55→P2 · 81→P3']),
    frame('42 törlése', 'Egyelemű adatlap megengedett. A bejegyzés követi az új minimumot.', ['P4', '47'], ['Index', '10→P0 · 30→P1 · 47→P4 · 55→P2 · 81→P3'])),
], 'Hova jut 41 és 42 közvetlenül a beszúrás után?', '41 a P1-re, 42 a P4-re kerül.')

const treeBase = 'A [10,18,24] · B [30,39,47] · C [55,64,70]'
const tree = exercise('Többszintű ritka index', 'Legfeljebb három gyermek, levélenként három kulcs. Egyezéskor jobbra lépünk.', [
  branch('42 beszúrása', frame('Gyökér', 'A [30,55] elválasztók B-be irányítanak.', ['Levelek', treeBase]),
    frame('Túlcsorduló B', '42 rendezett helyre kerül.', ['B', '30,39,42,47']),
    frame('Levélhasítás', 'A második levél minimuma lesz az új elválasztó.', ['BL → BR', '[30,39] → [42,47]']),
    frame('Szülő frissítése', 'Négy gyermeket egy csomópont nem tárolhat.', ['Gyökér', '[30,42,55]'], ['Gyermekek', 'A, BL, BR, C']),
    frame('Új gyökér', 'A középső elválasztót felvisszük.', ['Gyökér [42]', 'I0, I1'], ['I0 [30]', 'A, BL'], ['I1 [55]', 'BR, C'])),
  ...[false,true].map(range => {
    const path = range ? ['gyökér [42]', 'I0 [30]', 'BL [30,39]', 'BR [42,47]', 'C [55,64,70]'] : ['gyökér [42]', 'I1 [55]', 'BR [42,47]']
    const result = range ? ['', '', '39', '39,42,47', '39,42,47,55'] : ['', '', '42']
    return branch(range ? '[38,60] tartomány' : '42 pontkeresése', frame('Hasítás utáni fa', 'Üres pufferből indulunk.', ['Gyökér', '[42] → I0 [30], I1 [55]'], ['Lánc', 'A → BL → BR → C'], ['Olvasás', '0']),
      ...path.map((p,i) => frame(p, i < 2 ? 'Az elválasztó alapján választjuk a gyereket.' : range ? i === 4 ? '55 még belefér, 64 már a felső határ felett van.' : 'A megfelelő kulcsok után a levélláncon folytatjuk.' : 'A kulcs a levélben megtalálható.',
        ['Útvonal', path.slice(0,i+1).join(' → ')], ['Találatok', result[i] || '—'], ['Olvasás', String(i+1)])))
  }),
], 'Miért nincs szükség egy újabb gyökérolvasásra a tartomány minden lapjánál?', 'A levelek közvetlenül követik egymást. A 64-es kulcsnál a bejárás megáll.')

const left = [2,5,8,11], right = [1,5,8,12]
function intersect() {
  const found: number[] = []
  const frames = [frame('A listák eleje', 'Mindkét mutató az első elemre áll.', ['Bal', String(left)], ['Jobb', String(right)])]
  let i=0, j=0
  while (i<left.length && j<right.length) {
    const a=left[i], b=right[j]
    if (a===b) found.push(a)
    frames.push(frame(a + ' és ' + b, a===b ? 'Egyezés: mindkét mutató lép.' : 'A kisebb elem mutatója lép.', ['Pozíciók (0-tól)', i + ', ' + j], ['Metszet', found.join(', ') || '∅']))
    if (a<=b) i++
    if (b<=a) j++
  }
  return branch('Invertált listák metszete', ...frames, frame('Lista vége', 'A bal lista elfogyott.', ['Metszet', found.join(', ')]))
}
const dense = exercise('Sűrű és invertált index', 'P0=[41,12,77], P1=[35,18,41], P2=[53,24,66]. Az invertált listák rendezettek.', [
  branch('41 rekordmutatói', frame('Indexkulcs', 'A 41 két előfordulását keressük.', ['Adatlapolvasás', '0']),
    frame('Mutatólista', 'Az index mindkét rekordcímet megőrzi.', ['41', '(P0,0), (P1,2)']),
    frame('P0 olvasása', 'A 0. slot ad találatot.', ['Címek eddig', '(P0,0)'], ['Adatlapolvasás', '1']),
    frame('P1 olvasása', 'A második rekord külön lapon van.', ['Címek', '(P0,0), (P1,2)'], ['Adatlapolvasás', '2'])), intersect()
], 'Két mutató mindig két adatlapolvasást igényel?', 'Ha mindkettő ugyanarra a pufferben tartott lapra mutat, egy olvasás elég.')
// The diagram is a snapshot of the same search path shown in the textual alternative.
const oldTree = { levels: [['Gyökér'], ['A','B','C']], links: [['Gyökér','A'],['Gyökér','B'],['Gyökér','C']] }
const splitLeaves = { levels: [['Gyökér'], ['A','BL','BR','C']], links: [['Gyökér','A'],['Gyökér','BL'],['Gyökér','BR'],['Gyökér','C']] }
const newTree = { levels: [['Gyökér'],['I0','I1'],['A','BL','BR','C']],
  links: [['Gyökér','I0'],['Gyökér','I1'],['I0','A'],['I0','BL'],['I1','BR'],['I1','C']] }
for (const [b, run] of tree.branches.entries()) {
  const active = b === 0 ? ['Gyökér','B','BR','Gyökér','Gyökér'] : b === 1 ? [undefined,'Gyökér','I1','BR'] : [undefined,'Gyökér','I0','BL','BR','C']
  run.frames.forEach((f,i) => {
    const shape = b !== 0 || i === 4 ? newTree : i < 2 ? oldTree : splitLeaves
    // Before promotion the new right leaf has only its sibling link.
    const links = i === 2 && b === 0 ? [['Gyökér','A'],['Gyökér','BL'],['Gyökér','C'],['BL','BR']] : shape.links
    f.diagram = { levels: shape.levels, links: links.map(([a,c]) => [a,c]), active: active[i] }
  })
}
for (const run of heap.branches.slice(1)) {
  run.frames.forEach((f,i) => {
    const searched = run.name.startsWith('Hash')
    const active = searched ? i >= 2 ? 'L' + (i-1) : undefined : [undefined,'L1','L1','L2','L1'][i]
    f.diagram = { levels: [['Kosár 1','L1','L2']], links: [['Kosár 1','L1'],['L1','L2']], active, directed:true }
  })
}
export const storageExercises = [size, heap, sparse, tree, dense]
