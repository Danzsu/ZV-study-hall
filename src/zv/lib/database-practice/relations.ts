import { branch, exercise, frame } from './frames'

export const levels = exercise('Foglalás útja és két egyidejű kérés', 'T1 és T2 ugyanarra a teremre és napra kér aktív foglalást. Egy aktív foglalás engedélyezett terem és nap páronként.', [
  branch('Két foglaló', frame('Kérés', 'T1 és T2 azonos üzleti kulcsot ad meg.', ['Terem / nap', '10 / december 12.']),
    frame('Külső nézet', 'A felhasználó a számára engedélyezett oszlopokat látja.', ['Oszlopok','Terem, nap, állapot']),
    frame('Logikai séma','A foglalás termazonosítója létező teremre hivatkozik.', ['FK','Foglalás.terem_id → Terem.id']),
    frame('Fizikai terv','Az index a foglalás adatlapjához vezet, a nézet mezői ugyanazok.', ['Útvonal','Indexlap → adatlap'], ['Nézet','Terem, nap, állapot']),
    frame('T1 és T2 olvas','Mindkét tranzakció az írások előtt olvas.', ['T1 / T2 eredménye','∅ / ∅']),
    frame('T1 véglegesít','A terem és nap pár most foglalt.', ['Végleges sor','T1 · 10 · december 12. · aktív']),
    frame('T2 beszúrása','Az egyediség-ellenőrzés megakadályozza a második aktív foglalást.', ['Végleges foglalások','1'], ['T2','Elutasítva']))
], 'Hiányzó terem és tiltott módosítás esetén is az egyediség jelez?', 'Hiányzó teremnél az idegen kulcs, tiltott műveletnél a jogosultság-ellenőrzés jelez.')

const cases = [
  ['Esemény gép nélkül','E1 → ∅','Esemény → gép (1,1)','Elutasítva'],
  ['Szerelő esemény nélkül','S7 → ∅','Szerelő → esemény (0,N)','Elfogadva'],
  ['Esemény szerelő nélkül','E1 → ∅','Esemény → szerelő (1,N)','Elutasítva'],
  ['Azonos sorszám két gépen','(A,1), (B,1), mindkettőn S7','Gép → esemény (0,N), esemény → gép (1,1)','Elfogadva'],
]
export const er = exercise('Számosság és részvétel', 'Gép → esemény (0,N), esemény → gép (1,1). Szerelő → esemény (0,N), esemény → szerelő (1,N). Az esemény kulcsa (gép, sorszám).', [
  ...cases.map(([name,instance,rule,result]) => branch(name,
    frame('Példányművelet', 'Az érintett példányok kapcsolatait számoljuk.', ['Példányok',instance]),
    frame('Megszorítás ellenőrzése', name===cases[3][0]?'A két összetett azonosító különböző.':'A részvételt a megadott minimum és maximum határozza meg.', ['Szabály',rule], ['Döntés',result]))),
  branch('Specializáció', frame('Teljes és diszjunkt', 'Minden szerelő pontosan egy altípushoz tartozik.', ['Altípusok','Mechanikus, villamos']),
    frame('Gyakornok altípus nélkül', 'A teljes lefedés miatt a nulla altípus szabálytalan.', ['Döntés','Elutasítva']),
    frame('Részleges és diszjunkt', 'A nulla altípus már megengedett. Két altípus továbbra sem engedélyezett.', ['Döntés','Elfogadva'])),
], 'Kötelező-e minden géphez karbantartást rögzíteni?', 'Nem. A gép oldalán a minimum nulla.')

const repairs = [[1,'A'],[2,'A'],[2,'B']] as const
const locations = [['A','Q'],['B','Q'],['C','I']] as const
const product = repairs.flatMap(([s,g])=>locations.map(([k,h])=>[s,g,k,h] as const))
const matched = product.filter(([,g,k])=>g===k)
const projected = matched.map(([s,,,h])=>'('+s+','+h+')')
export const algebra = exercise('Illesztés, vetítés és osztás', 'M(szerelő,gép)={(1,A),(2,A),(2,B)}. G(gép,hely)={(A,Q),(B,Q),(C,I)}.', [
  branch('Illesztés és vetítés', frame('Bemenet','A közös attribútum a gép.', ['M','(1,A), (2,A), (2,B)'], ['G','(A,Q), (B,Q), (C,I)']),
    frame('Descartes-szorzat','M minden sora G minden sorával párosul.', ['9 sor',product.map(row=>'('+row.join(',')+')').join(' · ')]),
    frame('Egyező gépkulcs','Csak az azonos gépet leíró párok maradnak.', ['3 sor',matched.map(row=>'('+row.join(',')+')').join(' · ')]),
    frame('Természetes illesztés','A közös géposzlopot egyszer tartjuk meg.', ['Szerelő, gép, hely',matched.map(([s,g,,h])=>'('+[s,g,h]+')').join(' · ')]),
    frame('Vetítés','A halmazszemantika kiszűri az ismétlődést.', ['Relációalgebra',[...new Set(projected)].join(' · ')], ['SQL DISTINCT nélkül',projected.join(' · ')])),
  branch('Bal külső illesztés', frame('G a bal oldal','Mindhárom gépet megőrizzük.', ['Gépek','A, B, C']),
    frame('Egyezések','A kétszer, B egyszer illeszkedik.', ['Gép, hely, szerelő','(A,Q,1), (A,Q,2), (B,Q,2)']),
    frame('NULL-kiegészítés','C-hez nincs szerelő, a bal sor mégis megmarad.', ['Négy sor','(A,Q,1), (A,Q,2), (B,Q,2), (C,I,NULL)'])),
  branch('Osztás', frame('Jelöltek és előírás','Minden jelöltet mindkét előírt géppel párosítunk.', ['Jelöltek','1, 2'], ['Kötelező','A, B']),
    frame('Elvárt párok','A négy kombinációnak keresünk tanút M-ben.', ['Elvárt','(1,A), (1,B), (2,A), (2,B)']),
    frame('Különbség','(1,B) hiányzik M-ből, ezért 1 nem felel meg.', ['Hiányzó','(1,B)']),
    frame('Osztás eredménye','A 2-es szerelőnek nincs hiányzó párja.', ['Szerelő','2']))
], 'Üres előírt géphalmaznál melyik jelölt felel meg?', 'Mindkettő, mert egyiküknél sincs hiányzó kötelező pár.')

export const mapping = exercise('Gyenge egyed és összetett FK', 'Esemeny(A,1), Esemeny(B,2), Szerelo(7). A Dolgozik utolsó mezője az óraszám.', [
  ...[2,1].map(n=>branch('Dolgozik(7,A,'+n+',3)',
    frame('Erős egyedek','Saját azonosítóval rendelkeznek.', ['Gep PK','gep_id'], ['Szerelo PK','szerelo_id']),
    frame('Gyenge egyed','Az eseménysorszám csak egy gépen belül egyedi.', ['Esemeny PK','(gep_id, sorszam)'], ['Sorok','(A,1), (B,2)']),
    frame('Kapcsolótábla','A kapcsolatot a szerelő és az esemény együtt azonosítja.', ['Dolgozik PK','(szerelo_id, gep_id, sorszam)'], ['FK-k','szerelo_id → Szerelo; (gep_id,sorszam) → Esemeny']),
    frame('Beszúrás ellenőrzése','A 7-es szerelő létezik. Az esemény két komponensének ugyanabban a sorban kell egyeznie.', ['Keresett pár','(A,'+n+')'], ['Döntés',n===1?'Elfogadva':'Elutasítva'])))
], 'Miért rossz külön vizsgálni az A gépet és a 2 sorszámot?', 'Mindkét részérték létezik, de az (A,2) esemény hiányzik.')

const fds = [['A','B'],['C','D'],['BD','E']]
function close(seed:string) {
  const known=new Set(seed)
  const frames=[frame('Kezdőhalmaz','Csak a kiválasztott attribútumok ismertek.', ['Lezárás',seed])]
  for (;;) {
    const fd=fds.find(([left,right])=>[...left].every(a=>known.has(a))&&!known.has(right))
    if (!fd) break
    known.add(fd[1])
    frames.push(frame(fd.join(' → '),'A bal oldal már ismert, így a jobb oldal hozzáadható.', ['Lezárás',[...known].sort().join('')]))
  }
  return branch(seed+' lezárása', ...frames)
}
export const normal = exercise('AC kulcs és BCNF-felbontás', 'R(A,B,C,D,E). F={A→B, C→D, BD→E}. A és C nincs jobb oldalon, minden kulcsnak tartalmaznia kell mindkettőt.', [
  close('AC'), close('A'), close('C'),
  branch('Veszteségmentes felbontás', frame('Kiindulás','AC az egyetlen jelölt kulcs. Atomi mezők mellett a részleges függések miatt csak 1NF teljesül.', ['Séma','ABCDE']),
    frame('BD → E','A BD metszet meghatározza a BDE részt.', ['Sémák','BDE, ABCD'], ['Metszet','BD']),
    frame('A → B','Az A metszet meghatározza AB-t.', ['Sémák','BDE, AB, ACD'], ['Metszet','A']),
    frame('C → D','A C metszet meghatározza CD-t. Mindhárom függés helyben ellenőrizhető.', ['BCNF részsémák','BDE, AB, CD, AC'], ['Metszet','C']))
], 'Mi történik BDE → BE, DE felbontásnál a (1,2,7), (4,5,7) sorokkal?', 'A közös E=7 miatt a visszaillesztés például az eredetileg hiányzó (1,5,7) sort is előállítja.')
