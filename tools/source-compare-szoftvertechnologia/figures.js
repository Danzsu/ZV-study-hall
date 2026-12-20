window.FIGURES = [
 {
  "key": "adatbazisok-blokkos-join-pufferek",
  "group": "Adatbázisok",
  "verdict": "fix",
  "note": "itt mindkettő kellene és az ábrát javítani + a pszeudó kódos ábrát is megadni itt a jelenlegi kép kevés és nem helyes",
  "instruction": "The current figure is too little and not correct. Fix it to match the source (Adatbazisok2019 fig. 6.4, p.94): one block of r and one block of s in memory, the outer loop over r's blocks and the inner loop over s's blocks, and the block pairs being joined, using the source's notation (lower-case r, s, b_r, b_s). If the page's multi-buffer variant (M buffers, outer batches) must stay, show it as a clearly labelled second part, not instead of the source's version. | NEW second figure: the block nested loop join pseudocode, as in fig. 6.4 (p.94), set as a code panel (monospace is fine for the code: 'Consolas, Courier New, monospace'), and next to it its cost: worst case b_r + b_r·b_s block reads, best case b_r + b_s (the smaller relation fits in memory), as also summarised in Blokkműveletek.pdf. Place it right after the adatbazisok-blokkos-join-pufferek Figure line; quote that line in `placement`.",
  "findings": "A forrás egyszerre csak egy r-blokkot tart a memóriában, ezért b_r + b_r·b_s a költsége. A mi ábránk a többpufferes változatot mutatja (M = 12, 10 lapos külső adag), ez a forrásban sem képletként, sem ábraként nem szerepel. A vizsgán a forrás képlete és jelölése (kisbetűs r, s, b_r, b_s) várható, ezért ezt a különbséget az ábrán vagy a szövegben jelezni kellene.",
  "decision": "",
  "old": "old/adatbazisok-blokkos-join-pufferek.png",
  "new": [
   {
    "assetId": "adatbazisok-blokkos-join-pufferek",
    "src": "public/media/adatbazisok-blokkos-join-pufferek.png",
    "caption": "11a. ábra. Blokkalapú egymásba ágyazott ciklikus illesztés. A forrás modelljében egy r- és egy s-blokk van a memóriában, a lap példájában 12 pufferlapból 10 a külső adag. Az Adatbázisok 2019-es jegyzete alapján.",
    "page": "src/content/adatbazisok/lekerdezesek.mdx",
    "fidelity": "részben",
    "notes": "A forrás a 6.4. ábrán csak pszeudokódot ad, az A) rész ennek a saját rajza a forrás jelölésével (r, s, b_r, b_s, t_r, t_s, θ). A B) rész a lap többpufferes M − 2 modellje (M = 12, R és S nagybetűvel, a lap példája szerint), a forrásban nincs ilyen ábra, ezért külön, felirattal jelölt részként szerepel.",
    "changed": true
   },
   {
    "assetId": "adatbazisok-blokkos-join-pszeudokod",
    "src": "public/media/adatbazisok-blokkos-join-pszeudokod.png",
    "caption": "11b. ábra. A block nested loop join pszeudokódja és blokkműveleteinek száma. Az Adatbázisok 2019-es jegyzete alapján.",
    "page": "src/content/adatbazisok/lekerdezesek.mdx",
    "fidelity": "hű",
    "notes": "A kód szövege és tagolása a 6.4. ábráé, de monospace betűvel szedve. A ciklusok melletti költségmegjegyzések és a két költségdoboz a 6.3.2.3. szakasz szövegéből és a Blokkműveletek lapból származnak.",
    "changed": true
   }
  ],
  "sources": [
   {
    "label": "Adatbazisok2019.pdf, PDF 94. oldal: A 6.4. ábra a block nested loop join pszeudokódját mutatja: a külső ciklus r blokkjain, a belső s blokkjain megy végig; a worst-case költség b_r + b_r·b_s, kedvező esetben b_r + b_s.",
    "capture": "docs/abra-forrasok/adatbazisok/adatbazisok2019-p94.png"
   },
   {
    "label": "Blokkműveletek.pdf, PDF 1. oldal: Kézzel írt összefoglaló a join-algoritmusok blokkművelet-számáról: nested loop, block nested loop (b_r + b_r·b_s, illetve b_r + b_s), indexed nested loop és merge join.",
    "capture": "docs/abra-forrasok/adatbazisok/blokkmuveletek-p1.png"
   },
   {
    "label": "Adatbazisok2019.pdf, PDF 95. oldal",
    "capture": "docs/abra-forrasok/adatbazisok/adatbazisok2019-p95.png"
   }
  ]
 },
 {
  "key": "adatbazisok-idobelyeg-verziok",
  "group": "Adatbázisok",
  "verdict": "fix",
  "note": "A javítottat is megtartani de megmutatni hogy hogyan kell kitölteni úgymond a forrás ábrát is ugyan abba a táblázatos részben fontos szerintem",
  "instruction": "Keep the fixed version (tools/source-compare/fixed/adatbazisok-idobelyeg-verziok.svg) as the main part, converted to our house style. Also show, in the same figure as a tabular part, how the source's table (p.197, 10.9.4) is filled in: for each version A_i its W(A_i) and R(A_i) timestamps, the transactions' t(T), the version each read picks (t(T) > W(A_i), latest), and the rejected write with the condition W(A_i) < t(T) < R(A_i) → abort, using the source's notation.",
  "findings": "A verzióválasztás és az elutasítás feltétele egyezik a forrással: W(X₂)=2 < t(T₄)=4 < R(X₂)=5, ezért a 4-es írást vissza kell utasítani. A forrás jelölése t(T), W(A_i) és R(A_i), a döntést pedig abortnak hívja. Az ábránk ezt csak alsó indexben és az „elutasítva” szóval jelzi, ezért a W/R jelölést és a feltételt érdemes lenne kiírni rajta.",
  "decision": "",
  "old": "old/adatbazisok-idobelyeg-verziok.png",
  "new": [
   {
    "assetId": "adatbazisok-idobelyeg-verziok",
    "src": "public/media/adatbazisok-idobelyeg-verziok.png",
    "caption": "12. ábra. Verzióválasztás és abort időbélyeggel: a lap példája és a forrás táblázatának kitöltése. Az Adatbázisok 2019-es jegyzete alapján.",
    "page": "src/content/adatbazisok/lekerdezesek.mdx",
    "fidelity": "részben",
    "notes": "A felső idővonal a lap saját példája (X₂, X₉, T₄, T₅, T₁₁) a forrás t(T), W(A_i), R(A_i) és abort jelölésével. Az alsó táblázat a forrás 10.9.4-es táblázatát adja vissza ugyanazokkal az értékekkel és csoportosítással. Új benne a műveletenkénti sor, a „kitöltés” oszlop és alul az (1)–(2) megjegyzés rövid összefoglalása.",
    "changed": true
   }
  ],
  "sources": [
   {
    "label": "Adatbazisok2019.pdf, PDF 197. oldal: A 10.9.4. pont szabálya és példatáblázata: T azt az A_i verziót olvassa, amelyre t(T) > W(A_i) és ez a legkésőbbi; írásnál abort, ha van olyan A_i, amelyre W(A_i) < t(T) < R(A_i); a táblázat két tranzakció R/W időbélyegeit követi verziónként.",
    "capture": "docs/abra-forrasok/adatbazisok/adatbazisok2019-p197.png"
   }
  ]
 },
 {
  "key": "adatbazisok-rekordlap-tomorites",
  "group": "Adatbázisok",
  "verdict": "fix",
  "note": "Kicsit a header részt javítani az ábrán de amúgy az ábra szerintme jó",
  "instruction": "Start from the fixed version (tools/source-compare/fixed/adatbazisok-rekordlap-tomorites.svg), in our house style, and tidy up the page-header part: name and draw it like the source's block header (fig. 3.1, p.23: header (fejrész) with pointers and used/free bits; fig. 3.2: the record header with the deleted bit). Use the source's words (blokk, header/fejrész, törölt bit, szemétgyűjtés) where the page's text allows. Keep the sequence of states (delete, move, insert) from the fixed version.",
  "findings": "A forrás fix hosszú rekordokkal dolgozik: a header után sorban következnek a rekordok, és a maradék hely a blokk végén van. A mi ábránk a rekordokat a lap végéről tölti, a szabad hely középen van, és bájt-offsetes tömörítést mutat; ilyen ábra a forrásban nincs. A „Meta”, „rekordlap” és „slot” helyett a forrás a „header (fejrész)”, „blokk” és „törölt bit” szavakat használja, a tömörítést pedig szemétgyűjtésnek hívja.",
  "decision": "",
  "old": "old/adatbazisok-rekordlap-tomorites.png",
  "new": [
   {
    "assetId": "adatbazisok-rekordlap-tomorites",
    "src": "public/media/adatbazisok-rekordlap-tomorites.png",
    "caption": "7. ábra. Egy blokk header-része, B törlése, tömörítés (szemétgyűjtés) és D beszúrása ugyanazon a bájtskálán. Az Adatbázisok 2019-es jegyzete alapján.",
    "page": "src/content/adatbazisok/modellek.mdx",
    "fidelity": "részben",
    "notes": "A header a forrás 3.1. ábrája szerint szerepel: pointerek, foglalt/szabad bitek, „header (fejrész)”. A rekordfejléc és a törölt bit a 3.2. ábrát követi. A rekordelrendezés és a bájtértékek viszont a lap slotos példáját követik: a rekordok a blokk végétől töltődnek, a szabad hely középen van. A forrás fix hosszú, a header után sorban következő rekordokat és a blokk végén maradó helyet rajzol, tömörítést ábrán nem mutat. A rekordfejléc sávja sematikus, 2 B széles, és a rekord hosszába beleszámít.",
    "changed": true
   }
  ],
  "sources": [
   {
    "label": "Adatbazisok2019.pdf, PDF 23. oldal: A 3.1. ábra a blokk szerkezetét mutatja: header (pointerek, foglalt/szabad bitek), utána egymás után rec 1…rec N, a blokk végén a maradék hely; a 3.2. ábra a rekord fejlécét (törölt bit) mutatja.",
    "capture": "docs/abra-forrasok/adatbazisok/adatbazisok2019-p23.png"
   },
   {
    "label": "Adatbazisok2019.pdf, PDF 25. oldal: Ábra nélküli magyarázat: törléskor a rekordfejlécben jelölik a felszabadult területet, a szétszóródott helyeket a szemétgyűjtő (garbage collector) egyesíti.",
    "capture": "docs/abra-forrasok/adatbazisok/adatbazisok2019-p25.png"
   },
   {
    "label": "Adatbazisok2019.pdf, PDF 24. oldal",
    "capture": "docs/abra-forrasok/adatbazisok/adatbazisok2019-p24.png"
   }
  ]
 },
 {
  "key": "adatbazisok-hash-kosarlanc",
  "group": "Adatbázisok",
  "verdict": "fix",
  "note": "kicsit az ábrát javítani a referencia alapján hogy a teljes szemlétetve legyen",
  "instruction": "Show the full bucket organisation as in fig. 3.3 (p.26): the bucket catalogue (vödörkatalógus) with B entries 0 … B−1, each pointing to the first block of its bucket, and the bucket's blocks chained through a pointer in the block header (overflow chain), with records in the blocks. Then mark the page's two searches (21 and 25 hashing to the same bucket: one hit, one absence proven at the end of the chain), as the modellek text says. Use the source's words: vödör, vödörkatalógus, blokk, túlcsordulási blokk.",
  "findings": "A keresés logikája, vagyis az első blokk, a túlcsordulási lánc és a lánc végén igazolt hiány, egyezik a forrással. Az ábránk viszont „Kosár” feliratot tesz a katalógus-bejegyzésre, holott a forrásban a vödör (bucket) maga a blokklánc, a mutató pedig a vödörkatalógusé. A forrás szóhasználata „vödör”, „vödörkatalógus”, „blokk” és „túlcsordulási blokk”, ezt kellene követni a „kosár”, „adatlap” és „túlcsordulási lap” helyett.",
  "decision": "",
  "old": "old/adatbazisok-hash-kosarlanc.png",
  "new": [
   {
    "assetId": "adatbazisok-hash-kosarlanc",
    "src": "public/media/adatbazisok-hash-kosarlanc.png",
    "caption": "8. ábra. Vödrös hash-szervezés: a vödörkatalógus mutatói a vödrök első blokkjára mutatnak. A 21 a túlcsordulási blokkban van, a 25 hiánya a lánc végén igazolódik. Az Adatbázisok 2019-es jegyzete alapján.",
    "page": "src/content/adatbazisok/modellek.mdx",
    "fidelity": "hű",
    "notes": "A forrás általános B-vel és kipontozott köztes bejegyzésekkel rajzol; itt B = 4 az oldal példája szerint. A többi vödör blokkjai üresek, mint a forrásban, láncaik hossza a forrás 3.3. ábráját követi (2, 1, 3 blokk). Az üres fejlécmutatót áthúzott cella jelöli. A két keresés leírása az oldal szövegéből származik.",
    "changed": true
   }
  ],
  "sources": [
   {
    "label": "Adatbazisok2019.pdf, PDF 26. oldal: A 3.3. ábra a vödrös hash-szervezést mutatja: a vödörkatalógus B bejegyzése egy-egy vödör első blokkjára mutat, a vödör B−1 blokkjai (b4→b5→b6) a blokkfejlécben tárolt mutatóval láncolódnak.",
    "capture": "docs/abra-forrasok/adatbazisok/adatbazisok2019-p26.png"
   },
   {
    "label": "Adatbazisok2019.pdf, PDF 27. oldal: A keresés lépései: h(K) kiszámítása, a katalógus h(K)-adik bejegyzése, a vödör első blokkja, majd a túlcsordulási blokkok; ha egyikben sincs, a rekord biztosan nincs az adatbázisban.",
    "capture": "docs/abra-forrasok/adatbazisok/adatbazisok2019-p27.png"
   }
  ]
 },
 {
  "key": "adatbazisok-ritka-index-hasitas",
  "group": "Adatbázisok",
  "verdict": "fix",
  "note": "a második ábrát is hozzá adni a ritka indexxel szerintem fontos így érdemes egy ritka index szervezés ábrát létrehozni képként még és kiírni ahol B*fa van az eredeti fán hogyha az B* fa",
  "instruction": "NEW figure: sparse index organisation as in fig. 3.5 (p.30): a sorted index file whose entries hold the smallest key of each data block and the block's address, pointing to the sorted data blocks. Add short labels (one entry per block, the key is the block's first or smallest key, search = binary search in the index, then within the block). Place it in modellek.mdx where sparse indexing is explained, before the adatbazisok-ritka-index-hasitas Figure; quote the line in `placement`. | Keep the split story (figs 3.7–3.8, p.33) but write 'B*-fa' on the tree, label nodes as blocks the way the source does (pointer–key–pointer), and keep the page's numbers (inserting 42).",
  "findings": "A hasítás menete egyezik a forrás 3.7–3.8. ábrájával: a jobb részfa legkisebb kulcsa lesz az elválasztó, a túlcsordult gyökér két indexblokkra válik, és az új gyökérbe egyetlen kulcs kerül. A forrás ezt B*-fának hívja, a csomópontokat blokknak (B1, B15), mutató–kulcs–mutató formában rajzolja. Érdemes lehet a „B*-fa” nevet is feltüntetni.",
  "decision": "",
  "old": "old/adatbazisok-ritka-index-hasitas.png",
  "new": [
   {
    "assetId": "adatbazisok-ritka-index-szervezes",
    "src": "public/media/adatbazisok-ritka-index-szervezes.png",
    "caption": "9a. ábra. Ritka index szervezés: adatblokkonként egy indexrekord a blokk legkisebb kulcsával és címével. Az Adatbázisok 2019-es jegyzete alapján.",
    "page": "src/content/adatbazisok/modellek.mdx",
    "fidelity": "hű",
    "notes": "A forrás 3.5. ábráját követi (indexblokk kulcs–mutató párokkal, jobbra a blokkok, a blokkok fizikai sorrendje eltér a kulcssorrendtől, keresztező mutatók), de az oldal P0–P3 példáját rajzolja. A forrás két indexblokkja helyett egy van, mert az oldal szerint a teljes index egy lapon fér el. A P1, P3, P0, P2 fizikai sorrend saját választás.",
    "changed": true
   },
   {
    "assetId": "adatbazisok-ritka-index-hasitas",
    "src": "public/media/adatbazisok-ritka-index-hasitas.png",
    "caption": "9b. ábra. A B*-fa a 42 beszúrása előtt és után: a B adatblokk hasadása miatt a gyökér is két indexblokkra válik. Az Adatbázisok 2019-es jegyzete alapján.",
    "page": "src/content/adatbazisok/modellek.mdx",
    "fidelity": "hű",
    "notes": "A forrás jelölését (mutató–kulcs–mutató blokkok, ■ üres mutató, – üres kulcshely, háromhelyes adatblokkok, két állapot egymás alatt) követi, de az oldal példáját rajzolja (42 beszúrása, A/B/C, I0/I1 nevek) a forrás 25/144-es, B1–B15 jelű fája helyett. Az átmeneti [30 | 42 | 55] gyökér csak a jelmagyarázatban szerepel, a keresési út és a kiemelés saját kiegészítés.",
    "changed": true
   }
  ],
  "sources": [
   {
    "label": "Adatbazisok2019.pdf, PDF 33. oldal: A 3.7. és a 3.8. ábra egy B*-fát mutat a 32-es kulcs beszúrása előtt és után: az adatblokk és az indexblokkok hasadnak, a 64 felkerül az új B15 gyökérbe, a fa egy szinttel magasabb lesz.",
    "capture": "docs/abra-forrasok/adatbazisok/adatbazisok2019-p33.png"
   },
   {
    "label": "Adatbazisok2019.pdf, PDF 30. oldal: A 3.5. ábra a ritka index szervezést mutatja: minden indexbejegyzés egy adatblokk legkisebb kulcsát és a blokk címét tartalmazza.",
    "capture": "docs/abra-forrasok/adatbazisok/adatbazisok2019-p30.png"
   },
   {
    "label": "Adatbazisok2019.pdf, PDF 31. oldal",
    "capture": "docs/abra-forrasok/adatbazisok/adatbazisok2019-p31.png"
   }
  ]
 },
 {
  "key": "adatbazisok-suru-index-mutatoi",
  "group": "Adatbázisok",
  "verdict": "",
  "note": "Javítania az ábrán a forrás alapján hogy joban hasonlítson rá",
  "instruction": "Make it closer to the source: fig. 3.9 (p.34): hash or sparse index → dense index → data file, and fig. 3.4 (p.29): a sorted index file whose key–pointer pairs point, with crossing arrows, into an unsorted data (main) file. Use the source's words (indexállomány, adat (fő) állomány, blokk). Keep the page's example (two index entries for key 41 pointing to records in different blocks).",
  "findings": "Egyezik a forrással: minden adatrekordhoz tartozik indexrekord, az adatállomány rendezetlen lehet, és a mutató a forrás szerint „néha közvetlenül az adatrekordot” azonosítja, mint a mi (lap, slot) párunk. Eltér a szóhasználat: a forrás „indexállományt”, „adat (fő) állományt” és „blokkot” mond „adatlap” helyett. Az ismétlődő kulcs esetét a forrás nem rajzolja.",
  "decision": "",
  "old": "old/adatbazisok-suru-index-mutatoi.png",
  "new": [
   {
    "assetId": "adatbazisok-suru-index-mutatoi",
    "src": "public/media/adatbazisok-suru-index-mutatoi.png",
    "caption": "10. ábra. Sűrű index: minden adatrekordhoz tartozik indexrekord, a két 41-es bejegyzés két külön blokk rekordjára mutat. Az Adatbázisok 2019-es jegyzete alapján.",
    "page": "src/content/adatbazisok/modellek.mdx",
    "fidelity": "hű",
    "notes": "A forrás 3.9. és 3.4. ábráját egyesíti. Az adatállomány itt az oldal példája szerint három háromrekordos blokk slotszámmal, a forrás tagolatlan, kipontozott állománya helyett. A forrás alul nyíllal jelölt „kulcsértékek” és „mutatók” feliratai oszlopfejlécként, felül szerepelnek. Az ismétlődő kulcsot a forrás nem rajzolja, az az oldal példája.",
    "changed": true
   }
  ],
  "sources": [
   {
    "label": "Adatbazisok2019.pdf, PDF 29. oldal: A 3.4. ábra az indexelt szervezést mutatja: a rendezett indexállomány kulcsérték–mutató párjai keresztező nyilakkal mutatnak a rendezetlen adat (fő) állomány rekordjaira.",
    "capture": "docs/abra-forrasok/adatbazisok/adatbazisok2019-p29.png"
   },
   {
    "label": "Adatbazisok2019.pdf, PDF 34. oldal: A 3.9. ábra a sűrű index tipikus alkalmazását mutatja: hash vagy ritka index → sűrű index → adatállomány.",
    "capture": "docs/abra-forrasok/adatbazisok/adatbazisok2019-p34.png"
   }
  ]
 },
 {
  "key": "szoftvertechnologia-atlasz-08-eszkozkolcsonzo",
  "group": "Feladatbank (atlasz)",
  "verdict": "ok",
  "note": "",
  "instruction": "",
  "findings": "Generált esettanulmány-illusztráció, a helyi forrásokban nincs hozzá hasonló kép. Szakmai jelölést nem hordoz, ezért nincs mit egyeztetni.",
  "decision": "",
  "old": "old/szoftvertechnologia-atlasz-08-eszkozkolcsonzo.png",
  "new": [
   {
    "assetId": "szoftvertechnologia-atlasz-08-eszkozkolcsonzo",
    "src": "public/media/szoftvertechnologia-atlasz-08-eszkozkolcsonzo.png",
    "caption": "8. ábra. A szintetikus eszközkölcsönző környezete. Saját, generált esettanulmány-illusztráció.",
    "page": "src/content/szoftvertechnologia/feladatbank.mdx",
    "fidelity": "",
    "notes": "",
    "changed": false
   }
  ],
  "sources": []
 },
 {
  "key": "szoftvertechnologia-atlasz-09-vmodell",
  "group": "Feladatbank (atlasz)",
  "verdict": "fix",
  "note": "sokkal alaposabban kell pontosan azt rekreálni vagy a konkrét V modellt jobban beletenni hiszen nagyon eltér így újra kell alakítani a jelenlegi ábrát",
  "instruction": "Rebuild it as the actual V-model of Szoftech_2024 p.676, with all its levels (including module design / module verification) and both verification directions: down arrows on the left leg, up arrows on the right leg, the test-design boxes in the middle (System / Integration / Module test design) with the dashed horizontal links running through them, level names exactly as on the slide. The user rejected the previous versions for being too different. folyamatmodellek-06 is already a faithful drawing of the same slide; start from it and check it box by box against p.676. Add the exercise-specific annotation only if the feladatbank text around the figure needs it.",
  "findings": "A forrásban a bal ág szintjeit lefelé, a jobb ág szintjeit felfelé mutató nyilak kötik össze, ez adja a V alakot; nálunk csak az Interfészterv → Megvalósítás → Komponensintegráció szakasz van összekötve, a felső két szint lebeg. Hiányzik a modultervezés–modulellenőrzés szint, és a vízszintes szaggatott kapcsolat a forrásban a tesztterv-dobozokon (System/Integration/Module test design) halad át. A szintnevek is mások: a dia a Követelmények elemzése / Specifikáció / Architektúra tervezés ↔ Rendszerszintű jóváhagyás / ellenőrzés / Rendszerintegráció párokat használja.",
  "decision": "",
  "old": "old/szoftvertechnologia-atlasz-09-vmodell.png",
  "new": [
   {
    "assetId": "szoftvertechnologia-atlasz-09-vmodell",
    "src": "public/media/szoftvertechnologia-atlasz-09-vmodell.png",
    "caption": "9. ábra. A V-modell lépései: a bal ágon lefelé a tervezési szintek, középen a teszttervek, a jobb ágon felfelé az ellenőrzési és integrációs szintek. A tárgy előadásdiája alapján.",
    "page": "src/content/szoftvertechnologia/feladatbank.mdx",
    "fidelity": "hű",
    "notes": "Dobozról dobozra a p.676 diát követi (azonos a folyamatmodellek-06 ábrával). Az egyetlen többlet a középső oszlop fölötti „teszttervek” magyarázó felirat. Feladatspecifikus jelölés nem került rá, mert a feladatbank szövege maga nevezi meg a szinteket (elfogadás, rendszerteszt, komponensintegráció).",
    "changed": true
   }
  ],
  "sources": [
   {
    "label": "Szoftech_2024_merged.pdf, PDF 676. oldal: A V-modell lépései: a bal ágon a követelményelemzéstől a modultervezésig, a jobb ágon a modulellenőrzéstől a rendszerszintű jóváhagyásig, középen a tesztterv-dobozokkal.",
    "capture": "docs/abra-forrasok/szoftvertechnologia/sz2024-p676.png"
   }
  ]
 },
 {
  "key": "szoftvertechnologia-atlasz-10-rup",
  "group": "Feladatbank (atlasz)",
  "verdict": "fix",
  "note": "De gondold még egyszer át ha esetleg nincs a RUP benne akkor lehet hogy régi és elavult tehát nincs rá szükség viszont ha mégis kell akkor az angol nevüket is írjuk rá az ábrára és ne a magyart angolul legyen rajta és magyarul pedig csak *al alul",
  "instruction": "Keep the figure (RUP is asked repeatedly in the exam question lists and folyamatmodellek has a RUP section). Put the phase names on the figure in English as the main label: Inception, Elaboration, Construction, Transition. Put the Hungarian name in small text underneath (Indítás/Előkészítés, Kidolgozás, Építés/Megvalósítás, Átadás; use the terms the page uses). Keep the iterations and milestones the feladatbank exercise needs; read the text.",
  "findings": "A helyi diákban és a UML-jegyzetben nincs RUP-fázisábra, csak a vizsgakérdés-gyűjtemény kérdez rá a fázisok nevére és sorrendjére. A sorrendünk ezzel egyezik, de a vizsga angol neveket használ, ezért érdemes az ábrán az Indítás/Kidolgozás/Építés/Átadás mellé zárójelben kiírni az inception/elaboration/construction/transition nevet.",
  "decision": "Megtartva. A RUP egyik 2024-es diasorban sincs benne (a p.731 találat az Agile Inception Deck), de a vizsgakérdés-gyűjtemények több helyen rákérdeznek a fázisokra és a sorrendjükre, és a folyamatmodellek oldal is tárgyalja. Ezért az angol fázisnevek kerültek előre, a magyar alájuk.",
  "old": "old/szoftvertechnologia-atlasz-10-rup.png",
  "new": [
   {
    "assetId": "szoftvertechnologia-atlasz-10-rup",
    "src": "public/media/szoftvertechnologia-atlasz-10-rup.png",
    "caption": "10. ábra. A RUP négy fázisa angol és magyar névvel, a fázisokon belüli iterációk és a fázisokat lezáró mérföldkövek. Saját ábra.",
    "page": "src/content/szoftvertechnologia/feladatbank.mdx",
    "fidelity": "saját példa",
    "notes": "A forrásokban nincs RUP-fázisábra: a p.731 az Agile Inception Deck, nem a RUP, a vizsgakérdés-gyűjtemény pedig csak a fázisok nevét és sorrendjét kérdezi. A fő felirat ezért a vizsga angol neve, a kisebb magyar név a feladatbank szóhasználata (Indítás, Kidolgozás, Építés, Átadás). Az iterációk és a mérföldkövek a folyamatmodellek-13 púpdiagramot és a folyamatmodellek RUP-táblázatát követik. Eltérés: a folyamatmodellek oldal a Kezdés és Megvalósítás nevet használja.",
    "changed": true
   }
  ],
  "sources": [
   {
    "label": "Záróvizsga - Szoftvertechnológia.pdf, PDF 9. oldal: Vizsgakérdések a RUP fázisairól és sorrendjéről (inception, elaboration, construction, transition), ábra nélkül.",
    "capture": "docs/abra-forrasok/szoftvertechnologia/zv-kerdesek-p9.png"
   },
   {
    "label": "Szoftech_2024_merged.pdf, PDF 731. oldal",
    "capture": "docs/abra-forrasok/szoftvertechnologia/sz2024-p731.png"
   }
  ]
 },
 {
  "key": "szoftvertechnologia-atlasz-11-nyomkovetes",
  "group": "Feladatbank (atlasz)",
  "verdict": "fix",
  "note": "itt szerintem érdemes átgondolni hogy kell-e",
  "instruction": "Keep it: the exercise asks how the changed test traces back to the business need, and this figure is that answer. Align it with the source notation (Szoftech_2024 p.119 and the slide capture of kovetelmenyek-14): forward traceability dashed, backward dash-dot, with the legend as on the slide. Keep the R08 → design element (Ütemező) → T08 chain from the exercise.",
  "findings": "Az előre- és hátrafelé irányú követés fogalma egyezik, nálunk a tervezési elem (Ütemező) külön láncszem, ami a forrással összhangban van. A forrás jelmagyarázata szerint az előrefelé követés szaggatott, a hátrafelé pont-vonalas; nálunk az előre lánc folytonos, a visszakeresés szaggatott, ez felirattal egyértelmű, de nem a dia jelölése.",
  "decision": "Megtartva. A feladat azt kéri, hogyan kereshető vissza a módosított tesztből az üzleti igény, és erre ez az ábra a válasz; a jelölés most a dia jelmagyarázatát követi.",
  "old": "old/szoftvertechnologia-atlasz-11-nyomkovetes.png",
  "new": [
   {
    "assetId": "szoftvertechnologia-atlasz-11-nyomkovetes",
    "src": "public/media/szoftvertechnologia-atlasz-11-nyomkovetes.png",
    "caption": "11. ábra. Az R08 és a T08 közötti kétirányú nyomkövetés: előrefelé szaggatott, hátrafelé pont-vonalas nyilakkal. A tárgy előadásdiája alapján.",
    "page": "src/content/szoftvertechnologia/feladatbank.mdx",
    "fidelity": "részben",
    "notes": "A dia jelölését követi: szaggatott vonal előrefelé, pont-vonalas hátrafelé, jelmagyarázat jobbra fent, sávos elrendezés, kódrészlet kiemelt sorral. A tartalom viszont a feladat R08 → Ütemező → dispatchDue → T08 lánca, ehhez a dia három sávja (Követelmény, Megvalósítás, Tesztek) mellé bekerült egy Terv sáv. Kimaradt a dia második követelménye (R3.2) és a követelmény nélküli kódág („??”), mert a feladat nem szól róluk. A dispatchDue pszeudokódja saját szemléltetés.",
    "changed": true
   }
  ],
  "sources": [
   {
    "label": "Szoftech_2024_merged.pdf, PDF 119. oldal: Követhetőség (traceability): a Követelmény, Megvalósítás és Tesztek rétegek között előrefelé szaggatott, hátrafelé pont-vonalas nyíl.",
    "capture": "docs/abra-forrasok/szoftvertechnologia/sz2024-p119.png"
   }
  ]
 },
 {
  "key": "szoftvertechnologia-atlasz-12-komponens",
  "group": "Feladatbank (atlasz)",
  "verdict": "fix",
  "note": "Teljesen más az ábra így azt újra kell csinűálni és érdemes a magyarázatokat is rajta hagyni",
  "instruction": "Redraw it like the source: components with the component icon, lollipop (provided) and socket (required) interfaces, the assembly connector where they meet, and an «interface» classifier with its operations, as the Order / Person example on p.378 and textbook figs 10.8–10.9 (p.80). Use the component and interface names from the feladatbank exercise in that notation. Keep explanatory callouts on the figure (nyújtott interfész = nyalóka, igényelt = foglalat, «use» dependency).",
  "findings": "Mindkét forrás a nyújtott interfészt nyalókával, az igényelt interfészt foglalattal jelöli; mi az ezzel egyenértékű, de a tananyagban nem bemutatott «interface» doboz + megvalósítás + függőség formát használjuk. A használatot jelző szaggatott nyitott nyílról hiányzik a «use» kulcsszó, így az általános függőségnek olvasható. Vizsgára érdemes legalább a biztosított/elvárt interfész (nyalóka/foglalat) megfelelést odaírni.",
  "decision": "",
  "old": "old/szoftvertechnologia-atlasz-12-komponens.png",
  "new": [
   {
    "assetId": "szoftvertechnologia-atlasz-12-komponens",
    "src": "public/media/szoftvertechnologia-atlasz-12-komponens.png",
    "caption": "12. ábra. Komponensek interfészekkel: a nyalóka a nyújtott, a foglalat az igényelt interfész, illeszkedésük a montázsösszekötő. Alul az Értesítés interfész osztályozóként, «use» függőséggel és megvalósítással. A tárgy előadásdiája alapján.",
    "page": "src/content/szoftvertechnologia/feladatbank.mdx",
    "fidelity": "hű",
    "notes": "A p.378 jelölése és magyarázó buborékai (komponens, nyalóka, foglalat, interfész-szerződés, műveletek, újrahasznosíthatóság) a feladatbank példájával. A tankönyv 10.8–10.9 portjait és «call»/«delegate» összekötőit nem rajzoltam, mert a feladat nem kér belső szerkezetet. A FoglalásAPI műveleteit az oldal nem adja meg, ezért csak nyalókaként szerepel; az Értesítés művelete az MDX szerződéséből (enqueue) jön. A «use» + megvalósítás kifejtett forma a forrásban nincs, az utasítás kérte a «use» magyarázatát.",
    "changed": true
   }
  ],
  "sources": [
   {
    "label": "Szoftech_2024_merged.pdf, PDF 378. oldal: Komponens definiálása interfészekkel: az Order komponens nyalóka (biztosított) és foglalat (elvárt) interfészekkel, mellette egy «interface» Person osztályozó műveletekkel.",
    "capture": "docs/abra-forrasok/szoftvertechnologia/sz2024-p378.png"
   },
   {
    "label": "Szofttech_uml_diagramok_tananyagfejlesztes.pdf, PDF 80. oldal: A tankönyv 10.8–10.9. ábrája: komponensek montázs- és delegáló összekötője gömbcsukló (nyalóka–foglalat) jelöléssel.",
    "capture": "docs/abra-forrasok/szoftvertechnologia/tarczali-p80.png"
   }
  ]
 },
 {
  "key": "szoftvertechnologia-atlasz-13-osztaly",
  "group": "Feladatbank (atlasz)",
  "verdict": "fix",
  "note": "érdemes szerintem kicsit javítani az UML-en hogy valósághűbb legyen mint az ábrán és a nyilakat is megfelelően jelölni és hogy mi mit jelent alatta kicsivel",
  "instruction": "More realistic UML class diagram: classes with name / attribute / operation compartments (typed attributes where the exercise gives them), correct arrowheads and diamonds (composition filled diamond on the whole, generalisation hollow triangle to the superclass), multiplicities at the right ends, and the R2 rule as a {constraint} or a note attached to the association. Under the figure, add a short legend saying what each symbol means (filled diamond, hollow triangle, multiplicity, {constraint} / note).",
  "findings": "A teli rombusz az egész (Eszköz) oldalán, az üres háromszög az ős (Eszköz) felé mutat, a multiplicitások a forrás szerinti helyen állnak. Az R2 megszorítás nálunk szabadon álló doboz; UML-ben ez a társításhoz kötött megjegyzés (behajtott sarkú) vagy {kapcsos} megszorítás lenne.",
  "decision": "",
  "old": "old/szoftvertechnologia-atlasz-13-osztaly.png",
  "new": [
   {
    "assetId": "szoftvertechnologia-atlasz-13-osztaly",
    "src": "public/media/szoftvertechnologia-atlasz-13-osztaly.png",
    "caption": "13. ábra. Specializáció, kompozíció, történeti multiplicitás és az asszociációhoz kötött R2 megszorítás, alatta jelmagyarázat. A tárgy előadásdiája alapján.",
    "page": "src/content/szoftvertechnologia/feladatbank.mdx",
    "fidelity": "hű",
    "notes": "Az attribútumtípusok (id : String, állapot : FoglalásÁllapot) és a tulajdonos/eszköz szerepnevek saját kiegészítések a valósághűséghez; a FoglalásÁllapot típusnév nem szerepel az MDX-ben. A műveletrekeszek üresek, mert a feladat nem ad műveletet (a p.394-es dia is üres rekeszt mutat).",
    "changed": true
   }
  ],
  "sources": [
   {
    "label": "Szofttech_uml_diagramok_tananyagfejlesztes.pdf, PDF 41. oldal: A tankönyv 6.5. ábrája: kompozíciós kapcsolat, a teli rombusz a Néző (egész) oldalán, 0..1 multiplicitással.",
    "capture": "docs/abra-forrasok/szoftvertechnologia/tarczali-p41.png"
   },
   {
    "label": "Szoftech_2024_merged.pdf, PDF 394. oldal: Általánosítás: üres háromszögű nyíl a VIP Customer alosztálytól a Customer ősosztály felé.",
    "capture": "docs/abra-forrasok/szoftvertechnologia/sz2024-p394.png"
   },
   {
    "label": "Szoftech_2024_merged.pdf, PDF 395. oldal",
    "capture": "docs/abra-forrasok/szoftvertechnologia/sz2024-p395.png"
   }
  ]
 },
 {
  "key": "szoftvertechnologia-atlasz-14-peldany",
  "group": "Feladatbank (atlasz)",
  "verdict": "fix",
  "note": "",
  "instruction": "Object diagram exactly in the notation of textbook fig. 7.1 (p.50): underlined `name : Class` headers, `attribute = value` rows, links (with role or association names where the source shows them). Check every element against the source and the feladatbank exercise.",
  "findings": "A forrás jelölésével és fogalmaival egyezik.",
  "decision": "",
  "old": "old/szoftvertechnologia-atlasz-14-peldany.png",
  "new": [
   {
    "assetId": "szoftvertechnologia-atlasz-14-peldany",
    "src": "public/media/szoftvertechnologia-atlasz-14-peldany.png",
    "caption": "14. ábra. Egy megengedett pillanatkép: az e19-hez f81 és f82 kapcsolódik, közülük csak f82 aktív. Tarczali Tünde UML-jegyzete alapján.",
    "page": "src/content/szoftvertechnologia/feladatbank.mdx",
    "fidelity": "hű",
    "notes": "A 7.1. ábra jelölése (aláhúzott név : Osztály, attribútum = érték, kompozíciós link teli rombusszal). A forrás linkjein asszociációnév és navigációs nyíl van; nálunk szerepnevek, nyíl nélkül, mert a 13. ábra osztálydiagramján sincs navigálhatóság. A névtelen NyilvántartásiCímke objektum és az R2 megjegyzés saját kiegészítés (a Megoldás szövegére épül). A forrás három rendszerállapotot mutat, az oldal egy pillanatképet kér.",
    "changed": true
   }
  ],
  "sources": [
   {
    "label": "Szofttech_uml_diagramok_tananyagfejlesztes.pdf, PDF 50. oldal: A tankönyv 7.1. ábrája: objektumdiagram aláhúzott név :Osztály fejléccel, attribútum = érték sorokkal és linkekkel.",
    "capture": "docs/abra-forrasok/szoftvertechnologia/tarczali-p50.png"
   }
  ]
 },
 {
  "key": "szoftvertechnologia-atlasz-15-hasznalati",
  "group": "Feladatbank (atlasz)",
  "verdict": "fix",
  "note": "",
  "instruction": "Use-case diagram as in textbook fig. 4.5 (p.25) and slide p.361: the extended use case gets an 'extension points:' compartment with that header and the named point; the condition goes in a note attached to the «extend» arrow (Condition: {…}, extension point: …). Arrow directions: «include» base → included, «extend» extending → base. System boundary with its name top-left, actors outside.",
  "findings": "Az «include» és «extend» nyílirány helyes. A tankönyv a kiterjesztési pontot „extension points:” fejlécű rekeszben, a feltételt pedig az «extend» nyílhoz kötött megjegyzésben adja meg (Condition + Extension point); nálunk a rekesznek nincs fejléce, a „[a hallgató kéri]” feltétel pedig lebegő szöveg a rendszerhatár alján, nincs a nyílhoz kötve.",
  "decision": "",
  "old": "old/szoftvertechnologia-atlasz-15-hasznalati.png",
  "new": [
   {
    "assetId": "szoftvertechnologia-atlasz-15-hasznalati",
    "src": "public/media/szoftvertechnologia-atlasz-15-hasznalati.png",
    "caption": "15. ábra. Kötelezően beillesztett ellenőrzés és a visszaigazolás kiterjesztési pontjához kötött, feltételes bizonylatnyomtatás. A tárgy előadásdiája alapján.",
    "page": "src/content/szoftvertechnologia/feladatbank.mdx",
    "fidelity": "hű",
    "notes": "A kiterjesztési pont a 4.5. ábra „név: leírás” formájában áll (visszaigazolás: sikeres foglalás után); a leírás az MDX Megoldás szövegéből jön. Rövid zöld magyarázatok kerültek a nyilakhoz (alap → beillesztett, kiterjesztő → alap), a szereplőhöz és a rendszerhatárhoz.",
    "changed": true
   }
  ],
  "sources": [
   {
    "label": "Szofttech_uml_diagramok_tananyagfejlesztes.pdf, PDF 25. oldal: A tankönyv 4.5. ábrája: «extend» a kiegészítő használati esettől a bővítettig, a bővített esetben „extension points” rekesz, a feltétel és a kiterjesztési pont a nyílhoz kötött megjegyzésben.",
    "capture": "docs/abra-forrasok/szoftvertechnologia/tarczali-p25.png"
   },
   {
    "label": "Szoftech_2024_merged.pdf, PDF 361. oldal: Használati eset kapcsolatok: «include» a bővítendőtől a beillesztett felé, «extend» a kiegészítőtől a bővített felé, a nyílirányra külön figyelmeztetéssel.",
    "capture": "docs/abra-forrasok/szoftvertechnologia/sz2024-p361.png"
   },
   {
    "label": "Szoftech_2024_merged.pdf, PDF 363. oldal",
    "capture": "docs/abra-forrasok/szoftvertechnologia/sz2024-p363.png"
   }
  ]
 },
 {
  "key": "szoftvertechnologia-atlasz-16-allapot",
  "group": "Feladatbank (atlasz)",
  "verdict": "fix",
  "note": "kicsit átkell gondolni és pontosan úgy jelölni ",
  "instruction": "Notation exactly as in the source (slide p.505, textbook fig. 8.4 p.57): initial pseudostate, final state, rounded states, transitions labelled `trigger [guard] / effect`, open arrowheads if the slide uses them, time events as at(…) / after(…). The free-text deadline goes into a note attached to the relevant state. Check every transition against the feladatbank text.",
  "findings": "Az átmenetfeliratok a trigger [őr] formát követik, az at(végidő) érvényes UML időesemény. A „Határidő: ajánlat ideje + 15 perc” szabad szöveg; a tananyag stílusában ez megjegyzés lenne az Ajánlat él állapothoz kötve.",
  "decision": "",
  "old": "old/szoftvertechnologia-atlasz-16-allapot.png",
  "new": [
   {
    "assetId": "szoftvertechnologia-atlasz-16-allapot",
    "src": "public/media/szoftvertechnologia-atlasz-16-allapot.png",
    "caption": "16. ábra. Várólistás ajánlat állapotgépe. Az elfogadási őr és az at(végidő) időesemény dönti el, melyik oldalra esik a határidő. Saját ábra.",
    "page": "src/content/szoftvertechnologia/feladatbank.mdx",
    "fidelity": "saját példa",
    "notes": "A feladatbank példája a dia (p.505) és a tankönyv 8.4. ábrájának jelölésével: állapotgép-keret névfüllel, kezdő pszeudoállapot, lekerekített állapotok, nyitott nyílhegyű átmenetek trigger [őr] / effekt címkével, végállapot, a határidő megjegyzésben. Az „/ ajánlat küldése” effekt a feladat „ajánlatot kap” mondatából jön. A Foglalva és a Lejárt utáni végállapotba vezető, címke nélküli befejezési átmenetek a feladatszövegben nem szerepelnek kifejezetten; a kérés életciklusának lezárását jelölik, mint a tankönyvi ábra Utómunka → végállapot átmenete.",
    "changed": true
   }
  ],
  "sources": [
   {
    "label": "Szoftech_2024_merged.pdf, PDF 505. oldal: Állapot és átmenet: kezdőállapot, lekerekített állapotok és a trigger [őrfeltétel] / effekt átmenetfelirat.",
    "capture": "docs/abra-forrasok/szoftvertechnologia/sz2024-p505.png"
   },
   {
    "label": "Szofttech_uml_diagramok_tananyagfejlesztes.pdf, PDF 57. oldal: A tankönyv 8.4. ábrája: a koncert lebonyolításának állapotgépe, időfeltétel őrként egy átmeneten.",
    "capture": "docs/abra-forrasok/szoftvertechnologia/tarczali-p57.png"
   }
  ]
 },
 {
  "key": "szoftvertechnologia-atlasz-17-szekvencia",
  "group": "Feladatbank (atlasz)",
  "verdict": "fix",
  "note": "kell rá az ember  és a belépési pont hogy nézio vagy ilyenek valószínűleg",
  "instruction": "Add the actor (stick figure with its lifeline) and the entry point: the initiating message from the actor or a UI lifeline, or a found message. Add activation bars on every lifeline that executes, an sd frame with its name, and keep the alt fragment with guards. Follow textbook fig. 11.1 / 11.8 (p.85, p.92) and slide p.551.",
  "findings": "Az alt keret, az operandusok őrfeltételei, a szinkron hívás teli és a válasz szaggatott nyila a forrással egyezik. A forrásokban az életvonalakon aktivációs sáv és sd keret is van, ezek nálunk hiányoznak, de nem kötelezők.",
  "decision": "",
  "old": "old/szoftvertechnologia-atlasz-17-szekvencia.png",
  "new": [
   {
    "assetId": "szoftvertechnologia-atlasz-17-szekvencia",
    "src": "public/media/szoftvertechnologia-atlasz-17-szekvencia.png",
    "caption": "17. ábra. A felvételi kérés szekvenciadiagramja aktorral, belépési ponttal és két alternatív válaszággal. Saját ábra.",
    "page": "src/content/szoftvertechnologia/feladatbank.mdx",
    "fidelity": "saját példa",
    "notes": "Az oldal példája (k : Kioszk, s : Szolgáltatás, t : Tár, [mentve]/[ütközés]) a tankönyv 11.8. ábrájának jelölésével. Az aktor neve (Hallgató, a melyito szövegéből) és a hallgató felé menő üzenetek (felvétel kérése, visszaigazolás, hibaüzenet) kiegészítések, a feladat szövege nem említi őket. A tankönyv aktor-életvonalán lévő kis aktivációs négyzeteket elhagytam.",
    "changed": true
   }
  ],
  "sources": [
   {
    "label": "Szoftech_2024_merged.pdf, PDF 551. oldal: Combined Fragments: alt operátor két operandussal, [operation pending] és [else] őrfeltétellel, szaggatott elválasztóval.",
    "capture": "docs/abra-forrasok/szoftvertechnologia/sz2024-p551.png"
   },
   {
    "label": "Szofttech_uml_diagramok_tananyagfejlesztes.pdf, PDF 92. oldal: A tankönyv 11.8. ábrája: alt operátor két ágon [Hitelkártya] és [Bónuszkártya] őrrel, aktivációs sávokkal, sd kerettel.",
    "capture": "docs/abra-forrasok/szoftvertechnologia/tarczali-p92.png"
   },
   {
    "label": "Szofttech_uml_diagramok_tananyagfejlesztes.pdf, PDF 85. oldal",
    "capture": "docs/abra-forrasok/szoftvertechnologia/tarczali-p85.png"
   }
  ]
 },
 {
  "key": "szoftvertechnologia-atlasz-18-kommunikacio",
  "group": "Feladatbank (atlasz)",
  "verdict": "fix",
  "note": "nézd meg még egyszer szerintem szintén magyarázatosabb kommunikációs diagramm kell",
  "instruction": "More explanatory and closer to the source: lifelines as rectangles (`name : Class`), links as plain lines, and numbered messages (1, 1.1, 1.2, 2 …) written along the links with a small arrow showing direction, as at the bottom of textbook fig. 11.1 (p.85) and on slide p.625 / p.565. Add short callouts explaining the numbering (nesting = call inside call) and the link.",
  "findings": "A forrás jelölésével és fogalmaival egyezik.",
  "decision": "",
  "old": "old/szoftvertechnologia-atlasz-18-kommunikacio.png",
  "new": [
   {
    "assetId": "szoftvertechnologia-atlasz-18-kommunikacio",
    "src": "public/media/szoftvertechnologia-atlasz-18-kommunikacio.png",
    "caption": "18. ábra. A 17. ábra két előrehívása kommunikációs diagramon, magyarázó címkékkel. Saját ábra.",
    "page": "src/content/szoftvertechnologia/feladatbank.mdx",
    "fidelity": "saját példa",
    "notes": "A forrásdiák a válaszokat is feltüntetik (szaggatott nyíl, saját sorszám). Az oldal szövege szerint itt csak a két előrehívás szerepel, ezért válasz és aktor nincs az ábrán, az 1-es sorszám a Kioszk → Szolgáltatás hívásé marad.",
    "changed": true
   }
  ],
  "sources": [
   {
    "label": "Szoftech_2024_merged.pdf, PDF 625. oldal: Kommunikációs diagram: szerepek linkekkel, a linkek mentén 1, 1.1, 1.2, 2 sorszámú üzenetek nyíllal.",
    "capture": "docs/abra-forrasok/szoftvertechnologia/sz2024-p625.png"
   },
   {
    "label": "Szoftech_2024_merged.pdf, PDF 565. oldal",
    "capture": "docs/abra-forrasok/szoftvertechnologia/sz2024-p565.png"
   },
   {
    "label": "Szofttech_uml_diagramok_tananyagfejlesztes.pdf, PDF 85. oldal",
    "capture": "docs/abra-forrasok/szoftvertechnologia/tarczali-p85.png"
   }
  ]
 },
 {
  "key": "szoftvertechnologia-atlasz-19-aktivitas",
  "group": "Feladatbank (atlasz)",
  "verdict": "fix",
  "note": "Ha aktivitási partíciók akkor is javítani kell rajta kicsit jobban nézd meg a képeket ábrákat javítani kell rajta hogy jobban matcheljen",
  "instruction": "Match the source more closely: activity partitions (swimlanes) with their headers as on p.467, a fork/join as thick bars as on p.454, initial and final nodes, decisions with [guards]. Put every action into the partition responsible for it, as the feladatbank text says.",
  "findings": "A forrás jelölésével és fogalmaival egyezik.",
  "decision": "",
  "old": "old/szoftvertechnologia-atlasz-19-aktivitas.png",
  "new": [
   {
    "assetId": "szoftvertechnologia-atlasz-19-aktivitas",
    "src": "public/media/szoftvertechnologia-atlasz-19-aktivitas.png",
    "caption": "19. ábra. Párhuzamos ágak elágazással és egyesítéssel két aktivitáspartícióban: a Kölcsönzési szolgáltatás menti a tartozékállapotot és értesít, a Dokumentumkezelő készíti a bizonylatot. Saját ábra.",
    "page": "src/content/szoftvertechnologia/feladatbank.mdx",
    "fidelity": "saját példa",
    "notes": "A feladatbank példája a p.467 partíciós jelölésével (fejléccellás sávok, folytonos elválasztó), a p.454 vastag fork/join vonalaival és nyitott nyílhegyű vezérlési folyamaival, a p.458 csomópont-feliratainak mintájára. Döntési csomópont [őrfeltételekkel] nincs rajta: a feladat lefolyásában nincs elágazási döntés, a megoldás a hibautat csak feltételesen említi, ezért nem találtam ki egyet. A p.467 szaggatott nyilai helyett folytonos vezérlési folyamat szerepel, mint a p.454-en.",
    "changed": true
   }
  ],
  "sources": [
   {
    "label": "Szoftech_2024_merged.pdf, PDF 454. oldal: Párhuzamos elágazás és egyesítés: vastag fork és join vonal két párhuzamos ággal.",
    "capture": "docs/abra-forrasok/szoftvertechnologia/sz2024-p454.png"
   },
   {
    "label": "Szoftech_2024_merged.pdf, PDF 467. oldal: Aktivitás partíciók (swimlane): a csomópontok felelősökhöz rendelt sávokban, fork vonallal.",
    "capture": "docs/abra-forrasok/szoftvertechnologia/sz2024-p467.png"
   },
   {
    "label": "Szoftech_2024_merged.pdf, PDF 458. oldal",
    "capture": "docs/abra-forrasok/szoftvertechnologia/sz2024-p458.png"
   }
  ]
 },
 {
  "key": "szoftvertechnologia-atlasz-20-hatar",
  "group": "Feladatbank (atlasz)",
  "verdict": "fix",
  "note": "nagyrész jó de kell javítani rajta ",
  "instruction": "Mostly good. Fix the circle convention: as on slide p.302, a filled circle means the endpoint belongs to the range, a hollow circle that it is excluded. Show the pass/reject result some other way (label or colour of the test point marker), not by fill. Keep the three tests per boundary (p.307).",
  "findings": "A három tesztpont (11:59:59, 12:00:00, 12:00:01) a dia „egy határérték három teszt” szabályát követi. A kör kitöltése viszont nálunk az eredményt jelzi (engedélyezett/elutasított), míg a forrásban a teli kör azt jelenti, hogy a végpont a tartományhoz tartozik; így a 12:00:00 üres köre éppen azt sugallja, hogy a határpillanat nem tartozik a Lejárt tartományba, ami ellentmond a t ≥ 12:00:00 feliratnak.",
  "decision": "",
  "old": "old/szoftvertechnologia-atlasz-20-hatar.png",
  "new": [
   {
    "assetId": "szoftvertechnologia-atlasz-20-hatar",
    "src": "public/media/szoftvertechnologia-atlasz-20-hatar.png",
    "caption": "20. ábra. Az oktatási jogosultság időhatára: a teli kör a tartományhoz tartozó, az üres kör a kizárt végpontot jelöli, alatta a határ három tesztpontja és eredménye. Saját ábra.",
    "page": "src/content/szoftvertechnologia/feladatbank.mdx",
    "fidelity": "saját példa",
    "notes": "A végpontjelölés (teli = benne van, üres = kizárva) a p.302, a határértékenkénti három teszt a p.307 szerint. Az eredményt a tesztnyíl színe és felirata jelzi, nem a kör kitöltése. A tartományvonalak a forrással ellentétben a tengely fölött futnak, hogy a tesztnyilak alul elférjenek.",
    "changed": true
   }
  ],
  "sources": [
   {
    "label": "Szoftech_2024_merged.pdf, PDF 302. oldal: Ekvivalenciaosztályok számegyenesen: teli kör a tartományhoz tartozó, üres kör a ki nem zárt végpontot jelöli.",
    "capture": "docs/abra-forrasok/szoftvertechnologia/sz2024-p302.png"
   },
   {
    "label": "Szoftech_2024_merged.pdf, PDF 307. oldal: Tipikus tesztadatok határértékeknél: egy határértékhez három teszt (alatta, rajta, felette).",
    "capture": "docs/abra-forrasok/szoftvertechnologia/sz2024-p307.png"
   }
  ]
 },
 {
  "key": "szoftvertechnologia-atlasz-22-kiadas",
  "group": "Feladatbank (atlasz)",
  "verdict": "fix",
  "note": "Érdemes a kód és build és terv és ztesztek végtelen jelent is megcsinálni",
  "instruction": "Add the DevOps infinity loop exactly as on source p.38: plan, code, build, test, release, deploy, operate, monitor, in a figure-eight, with RELEASE highlighted (#FFF3D9). Next to it keep the release content from p.39: the build/binaries, the configuration files, the database (currently missing) and the unique version identifier, which together make up a release of a configuration item. Use the slide's words: kiadás, konfigurációs elem.",
  "findings": "A kód/build, a konfiguráció és az egyedi azonosító (K4) együttes rögzítése egyezik a forrás kiadásfogalmával. A forrás külön felsorolja az adatbázist is, ez az ábránkról hiányzik (csak a szöveg említi a sémát); a „baseline” szót a dia nem használja, ott „kiadás” és „konfigurációs elem” szerepel.",
  "decision": "",
  "old": "old/szoftvertechnologia-atlasz-22-kiadas.png",
  "new": [
   {
    "assetId": "szoftvertechnologia-atlasz-22-kiadas",
    "src": "public/media/szoftvertechnologia-atlasz-22-kiadas.png",
    "caption": "22. ábra. A DevOps-hurok kiemelt RELEASE lépése és a K4 kiadás tartalma: egy konfigurációs elem meghatározott verziója. A tárgy előadásdiája alapján.",
    "page": "src/content/szoftvertechnologia/feladatbank.mdx",
    "fidelity": "hű",
    "notes": "A hurok a p.38 sorrendjét és feliratait követi (MEASURE, nem monitor). A RELEASE-t a dia piros kerete helyett kiemelő kitöltés és akcentszínű keret jelöli. A doboz a p.39 definícióját és állománylistáját adja (bináris, konfig fájl, adatbázis, egyedi verzió). A K4-részletek (commit + csomaglenyomat, konfiguráció revíziója, adatséma) és a Tesztbizonyíték sor a feladatbank szövegéből származik, a dián nincsenek. A jelenlegi oldalfelirat nem említi a hurkot és az adatbázist, ezért cserélni kell.",
    "changed": true
   }
  ],
  "sources": [
   {
    "label": "Szoftech_2024_merged.pdf, PDF 39. oldal: Kiadás készítése: a kiadás egy konfigurációs elem meghatározott verziója, minden szükséges állománnyal (bináris, konfig fájl, adatbázis) és egyedi verzióazonosítóval.",
    "capture": "docs/abra-forrasok/szoftvertechnologia/sz2024-p39.png"
   },
   {
    "label": "Szoftech_2024_merged.pdf, PDF 38. oldal: A DevOps-hurok, kiemelve a RELEASE lépés a TEST és a DEPLOY között.",
    "capture": "docs/abra-forrasok/szoftvertechnologia/sz2024-p38.png"
   }
  ]
 },
 {
  "key": "szoftvertechnologia-atlasz-23-utemezes",
  "group": "Feladatbank (atlasz)",
  "verdict": "fix",
  "note": "teljesen más átkell gondolni",
  "instruction": "Rethink it completely, following source pp.758–759. Draw (1) a Gantt chart with the critical path highlighted and slack shown as hatched or outlined bars after the non-critical tasks, as on p.758; and (2) a PERT network in the course's notation: event nodes (circles numbered 10, 20, 30 …), activities on the edges labelled `letter, t=…`, critical path highlighted, dummy activity dashed if needed, as on p.759. Use the exercise's tasks and durations from the feladatbank text.",
  "findings": "A kritikus út és a teljes tartalék számítása egyezik a forrás fogalmaival. A tananyag PERT-ábrája azonban tevékenység-az-élen formájú (a csomópont esemény, az élen a tevékenység betűje és ideje), mi csomóponton ábrázoljuk a tevékenységeket ES–EF értékkel; vizsgán a PERT-gráf csomópontját eseményként kell olvasni.",
  "decision": "",
  "old": "old/szoftvertechnologia-atlasz-23-utemezes.png",
  "new": [
   {
    "assetId": "szoftvertechnologia-atlasz-23-utemezes",
    "src": "public/media/szoftvertechnologia-atlasz-23-utemezes.png",
    "caption": "23. ábra. A K4 kiadás ütemezése Gantt-diagramon és PERT-hálón, kiemelt kritikus úttal és B egynapos tartalékával. Saját ábra.",
    "page": "src/content/szoftvertechnologia/feladatbank.mdx",
    "fidelity": "saját példa",
    "notes": "A forrás jelölése a feladatbank példájával: a Gantt-táblázat fejléce angol, mint a p.758 MS Project-ábráján. A kritikus sávot a forrás pirosa helyett kiemelő kitöltés és sötétzöld keret jelzi. A csomópontok alatti legkorábbi/legkésőbbi időpont a forrásban nincs; a megoldás számait mutatja.",
    "changed": true
   }
  ],
  "sources": [
   {
    "label": "Szoftech_2024_merged.pdf, PDF 758. oldal: Kritikus út és tartalék (slack) Gantt-diagramon: a kritikus út késése a projektet késlelteti, a tartalék a megengedett csúszás.",
    "capture": "docs/abra-forrasok/szoftvertechnologia/sz2024-p758.png"
   },
   {
    "label": "Szoftech_2024_merged.pdf, PDF 759. oldal: PERT-háló: a csomópontok események (10, 20, 30, 40, 50), az élek a tevékenységek t= időtartammal.",
    "capture": "docs/abra-forrasok/szoftvertechnologia/sz2024-p759.png"
   }
  ]
 },
 {
  "key": "szoftvertechnologia-melyito-25-modellvalasztas",
  "group": "Mélyítő",
  "verdict": "fix",
  "note": "Itt azokat az egyes ábrákat módszertanokat szerintem 1:1 be átvehetjük vagy képgenerálás segítségével érdemes megcsinálni a C modell Scrum és devopsra ",
  "instruction": "Show the V-model, Scrum and DevOps figures of source p.657 side by side, reproduced 1:1 in our style; the lecturers' slides may be used. Below or beside them, keep the page's decision mapping (stable conditions → V-model, changing needs → short iterations / Scrum, frequent releases → DevOps), as the melyito text says. Read the text around the figure.",
  "findings": "A stabil feltételek → V-modell és a változó igény → rövid iteráció párosítás megfelel a forrás vízesés/V-modell és agilis összehasonlításának. A „Kompatibilitási próba – elsőként a legnagyobb kockázat” sor kockázatvezérelt (spirál jellegű) lépés, ilyen modellt a helyi diák nem mutatnak, ezért érdemes a szövegben külön jelezni, hogy ez kiegészítő fogalom.",
  "decision": "",
  "old": "old/szoftvertechnologia-melyito-25-modellvalasztas.png",
  "new": [
   {
    "assetId": "szoftvertechnologia-melyito-25-modellvalasztas",
    "src": "public/media/szoftvertechnologia-melyito-25-modellvalasztas.png",
    "caption": "25. ábra. A V-modell, a Scrum és a DevOps ábrája a tárgy diájáról, alattuk a projekthelyzet és az indokolt első lépés. A tárgy előadásdiája alapján.",
    "page": "src/content/szoftvertechnologia/melyito.mdx",
    "fidelity": "hű",
    "notes": "A három ábra a p.657 rajzait követi házi színekkel (a V-modell színátmenete és a DevOps zöld–kék színei helyett kitöltés). A Scrum-jegyzetek és a V-modell feliratai 13–14 px-esek, mert a dia sűrű. A „Gyakori kiadás → azonosítható build, visszaállítás” párost a melyito szövege a 25. ábra körül nem mondja ki: a koordinátor utasítása és az oldal baseline-, illetve kiadási bekezdése alapján fogalmaztuk, érdemes egy mondattal a szövegbe is felvenni. Az ismeretlen olvasó → kompatibilitási próba sor külön, kockázatvezérelt (spirál jellegű) kiegészítésként maradt meg, mert a következő bekezdés erről szól. Az oldalfeliratban a „Saját összehasonlító ábra” megjelölést forrásmegjelölésre kell cserélni.",
    "changed": true
   }
  ],
  "sources": [
   {
    "label": "Szoftech_2024_merged.pdf, PDF 672. oldal: A „Mikor lehet jó a vízesés?” dia három feltételt sorol fel: kicsi projekt, ismert technológia, ismert követelmények.",
    "capture": "docs/abra-forrasok/szoftvertechnologia/sz2024-p672.png"
   },
   {
    "label": "Szoftech_2024_merged.pdf, PDF 657. oldal: A módszertanok áttekintése: V-modell, Scrum (agilis) és DevOps egymás melletti ábrával.",
    "capture": "docs/abra-forrasok/szoftvertechnologia/sz2024-p657.png"
   },
   {
    "label": "Szoftech_2024_merged.pdf, PDF 676. oldal",
    "capture": "docs/abra-forrasok/szoftvertechnologia/sz2024-p676.png"
   },
   {
    "label": "Szoftech_2024_merged.pdf, PDF 38. oldal",
    "capture": "docs/abra-forrasok/szoftvertechnologia/sz2024-p38.png"
   }
  ]
 },
 {
  "key": "szoftvertechnologia-melyito-26-kockazati-kor",
  "group": "Mélyítő",
  "verdict": "fix",
  "note": "a heat map szerű risk based mátrix alapú/ koordináta rendszer alapú ábra kell és alatta a jelölések is szóval teljesen másképp kell",
  "instruction": "Replace it entirely with a risk heat-map matrix: a probability × impact grid (coordinate-style axes), coloured cells (heat tiers from the brief, each cell also labelled, e.g. P1–P4 or alacsony/közepes/magas/kritikus as on p.259), the page's risks placed as markers in their cells, and the notation legend underneath. Use the melyito text's risks and estimates.",
  "findings": "A helyi forrásokban nincs spirál- vagy kockázatvezérelt folyamatkör ábra, a „spirál” szó sem szerepel. A kurzus a kockázatot hatás × valószínűség szerint értékeli; az ábránk „Fő kockázat” doboza ezt nem mutatja, ezért érdemes legalább a kockázat becslését (hatás, valószínűség) feltüntetni.",
  "decision": "",
  "old": "old/szoftvertechnologia-melyito-26-kockazati-kor.png",
  "new": [
   {
    "assetId": "szoftvertechnologia-melyito-26-kockazati-kor",
    "src": "public/media/szoftvertechnologia-melyito-26-kockazati-kor.png",
    "caption": "26. ábra. Kockázati mátrix: a kioszkprojekt kockázatai hatás és valószínűség szerint, P1–P4 tesztelési prioritással. Saját ábra.",
    "page": "src/content/szoftvertechnologia/melyito.mdx",
    "fidelity": "saját példa",
    "notes": "A melyito szöveg kockázatokat nevez meg (olvasóillesztés 18/20, új olvasótípus 16/20, nem támogatott meghajtó, versengő kérések, kioszk használhatósága, környezeteltérés 4/40), de számszerű hatás–valószínűség becslést nem ad. Az 1–5 pontszámokat én adtam, ezért a szövegbe érdemes beírni őket, vagy a pontszámokat szükség szerint igazítani. A forrás folytonos színátmenete helyett négy negyed a hőtérkép-szintekkel. A p.107 mátrixát nem rajzoltam át.",
    "changed": true
   }
  ],
  "sources": [
   {
    "label": "Szoftech_2024_merged.pdf, PDF 259. oldal: Nem spirálmodell, csak a legközelebbi rokon ábra: kockázatalapú tesztelés, ahol a kockázat szintje = hatás × valószínűség, P1–P4 kategóriákkal.",
    "capture": "docs/abra-forrasok/szoftvertechnologia/sz2024-p259.png"
   },
   {
    "label": "Szoftech_2024_merged.pdf, PDF 107. oldal: Követelmények prioritizálása kockázat szerint egy hatás–ráfordítás mátrixon.",
    "capture": "docs/abra-forrasok/szoftvertechnologia/sz2024-p107.png"
   }
  ]
 },
 {
  "key": "szoftvertechnologia-melyito-28-architektura",
  "group": "Mélyítő",
  "verdict": "ok",
  "note": "lehett az iconos változat jobb de érdemes megpróbálni",
  "instruction": "",
  "findings": "A Felület – Foglalási szabály – Adattárolás felosztás a forrás Megjelenítés – Üzleti logika – Adat rétegeinek felel meg, az „Egy folyamat” / „Külön folyamatok” pedig a monolit és az elosztott telepítés különbségét. Eltérés csak annyi, hogy a forrás az alkalmazáskiszolgálót és az adatbázist külön csomópontként rajzolja, mi a szabályt és a tárolót egy szerverbe tesszük.",
  "decision": "Rendben, nem változott; az ikonos változat opcionális, nem készült el.",
  "old": "old/szoftvertechnologia-melyito-28-architektura.png",
  "new": [
   {
    "assetId": "szoftvertechnologia-melyito-28-architektura",
    "src": "public/media/szoftvertechnologia-melyito-28-architektura.png",
    "caption": "28. ábra. Logikai felelősségek és két lehetséges futtatási elrendezés. Saját ábra.",
    "page": "src/content/szoftvertechnologia/melyito.mdx",
    "fidelity": "",
    "notes": "",
    "changed": false
   }
  ],
  "sources": [
   {
    "label": "Szoftech_2024_merged.pdf, PDF 170. oldal: Alapvető kliens-szerver elemek: kliensek, hálózat és szerver, a Megjelenítés – Üzleti logika – Adat rétegekkel.",
    "capture": "docs/abra-forrasok/szoftvertechnologia/sz2024-p170.png"
   },
   {
    "label": "Szoftech_2024_merged.pdf, PDF 176. oldal: Architektúrastílus-példa: monolit (egy alkalmazás, egy adatbázis) és mikroszolgáltatások egymás mellett.",
    "capture": "docs/abra-forrasok/szoftvertechnologia/sz2024-p176.png"
   }
  ]
 },
 {
  "key": "szoftvertechnologia-melyito-27-minosegforgatokonyv",
  "group": "Mélyítő",
  "verdict": "ok",
  "note": "",
  "instruction": "",
  "findings": "Az Inger–Környezet–Válasz–Mérés szerkezetű minőségi forgatókönyv nem szerepel a helyi forrásokban; a kurzus a forgatókönyvet Given–When–Then alakban, a teljesítményt FURPS-kategóriaként tárgyalja. Ha az ábra a teljes minőségattribútum-forgatókönyvet akarja mutatni, abból hiányzik a forrás (ki küldi az ingert) és az érintett artefaktum; különben érdemes a Given/When/Then megfelelést odaírni.",
  "decision": "",
  "old": "old/szoftvertechnologia-melyito-27-minosegforgatokonyv.png",
  "new": [
   {
    "assetId": "szoftvertechnologia-melyito-27-minosegforgatokonyv",
    "src": "public/media/szoftvertechnologia-melyito-27-minosegforgatokonyv.png",
    "caption": "27. ábra. Mérhető minőségi követelmény lépései egy kioszkterhelési példán. Saját ábra.",
    "page": "src/content/szoftvertechnologia/melyito.mdx",
    "fidelity": "",
    "notes": "",
    "changed": false
   }
  ],
  "sources": [
   {
    "label": "Szoftech_2024_merged.pdf, PDF 145. oldal: Specification by Example (Gherkin) példa: Feature, Scenario és Given–When–Then lépések.",
    "capture": "docs/abra-forrasok/szoftvertechnologia/sz2024-p145.png"
   },
   {
    "label": "Szoftech_2024_merged.pdf, PDF 105. oldal: FURPS+ követelményfajták, köztük a Performance (sebesség és hatékonyság).",
    "capture": "docs/abra-forrasok/szoftvertechnologia/sz2024-p105.png"
   }
  ]
 },
 {
  "key": "szoftvertechnologia-melyito-29-uml-nezetek",
  "group": "Mélyítő",
  "verdict": "fix",
  "note": "teljesen átkell gondolni és alaposan a rendes UML-t használni itt segíthet a mermaid akár",
  "instruction": "Redo it as the proper UML diagram-type hierarchy of source p.348, in real UML generalisation notation (hollow triangles, shared target style): Diagram → Structure Diagram and Behavior Diagram; structure: Class, Object, Component, Composite Structure, Package, Deployment, Profile (as on the slide); behaviour: Activity, Use Case, State Machine and Interaction Diagram, with Sequence, Communication, Interaction Overview and Timing under Interaction. Use the slide's names (English, with Hungarian if the slide has it). uml-04 and uml-abratar-02 draw a similar tree from the 2026 slide; you may start from them, but p.348 is the reference.",
  "findings": "A gondolat (egy modellelem több nézetben jelenik meg) egyezik a forrással. A dobozok címkéi (Szerkezet, Interakció, Példány, Életciklus) nem a forrás diagramneveit használják; a vizsgához érdemes zárójelben megadni az osztály-, szekvencia-, objektum- és állapotgép-diagram nevet, az aktivitásdiagram pedig hiányzik, pedig a szöveg említi.",
  "decision": "",
  "old": "old/szoftvertechnologia-melyito-29-uml-nezetek.png",
  "new": [
   {
    "assetId": "szoftvertechnologia-melyito-29-uml-nezetek",
    "src": "public/media/szoftvertechnologia-melyito-29-uml-nezetek.png",
    "caption": "29. ábra. Az UML diagramtípusainak hierarchiája; kiemelve a bekezdésben tárgyalt hat nézet. A tárgy előadásdiája alapján.",
    "page": "src/content/szoftvertechnologia/melyito.mdx",
    "fidelity": "hű",
    "notes": "A p.348 fája a dia angol neveivel (Behaviour írásmóddal), a Notation: UML megjegyzéssel együtt; az uml-04 SVG-jéből indul. Az ábra tartalma megváltozott (már nem a Lemondás öt nézete), ezért az MDX-ben a felirat („A kölcsönzési esemény hatása a különböző UML nézetekben. Saját ábra.”) cserére szorul; a javasolt felirat a caption mezőben. Kiemelés és jelmagyarázat saját kiegészítés, az oldal bekezdésének hat nézetét jelöli.",
    "changed": true
   }
  ],
  "sources": [
   {
    "label": "Szoftech_2024_merged.pdf, PDF 348. oldal: Az UML diagramtípusok hierarchiája: struktúra- (osztály, objektum, komponens…) és viselkedési diagramok (aktivitás, use case, állapotgép, interakciós diagramok).",
    "capture": "docs/abra-forrasok/szoftvertechnologia/sz2024-p348.png"
   },
   {
    "label": "Szoftech_2024_merged.pdf, PDF 347. oldal: Modell és diagram különbsége: egy modell elemei több diagramon, részlegesen jelennek meg.",
    "capture": "docs/abra-forrasok/szoftvertechnologia/sz2024-p347.png"
   }
  ]
 },
 {
  "key": "szoftvertechnologia-melyito-30-teszttervezes",
  "group": "Mélyítő",
  "verdict": "ok",
  "note": "",
  "instruction": "",
  "findings": "A tesztalaptól az orákulumig tartó lánc megfelel a forrás specifikáció → teszteset → végrehajtás → eredmény folyamatának. A forrás a végén eredményt (verdict: pass/fail) ad, az ábránk „Bizonyíték” dobozából ez hiányzik. A szaggatott „Újrafuttatás a javítás után” nyíl üres térben ér véget, nem egyértelmű, melyik dobozba tér vissza.",
  "decision": "",
  "old": "old/szoftvertechnologia-melyito-30-teszttervezes.png",
  "new": [
   {
    "assetId": "szoftvertechnologia-melyito-30-teszttervezes",
    "src": "public/media/szoftvertechnologia-melyito-30-teszttervezes.png",
    "caption": "30. ábra. Teszttervezés a tesztalaptól az ellenőrizhető elváráson át az eredményig (pass/fail) és a visszamérésig. Saját ábra.",
    "page": "src/content/szoftvertechnologia/melyito.mdx",
    "fidelity": "",
    "notes": "",
    "changed": false
   }
  ],
  "sources": [
   {
    "label": "Szoftech_2024_merged.pdf, PDF 243. oldal: Tesztelési alapfogalmak: Specification → Test cases → Test execution → Verdicts folyamat, a teszt-orákulum és az eredmény (pass/fail/error/inconclusive) definíciójával.",
    "capture": "docs/abra-forrasok/szoftvertechnologia/sz2024-p243.png"
   },
   {
    "label": "Szoftech_2024_merged.pdf, PDF 245. oldal: A tesztelés három megoldandó feladata: tesztkiválasztás, orákulumprobléma, kilépési feltétel.",
    "capture": "docs/abra-forrasok/szoftvertechnologia/sz2024-p245.png"
   }
  ]
 },
 {
  "key": "szoftvertechnologia-melyito-31-dontesi-tabla",
  "group": "Mélyítő",
  "verdict": "ok",
  "note": "",
  "instruction": "",
  "findings": "A helyi forrásokban nincs kidolgozott döntési tábla, csak a technika neve és a jegyzetbeli definíció (a bemenetek és a kimenet logikai kapcsolata táblázatban). Az ábránk ennek megfelel; a forrás jelölési mintát nem ad, így a sor- és oszlopelrendezés ellen nincs kifogás.",
  "decision": "",
  "old": "old/szoftvertechnologia-melyito-31-dontesi-tabla.png",
  "new": [
   {
    "assetId": "szoftvertechnologia-melyito-31-dontesi-tabla",
    "src": "public/media/szoftvertechnologia-melyito-31-dontesi-tabla.png",
    "caption": "31. ábra. Az átvétel három, egymást kizáró szabálya. Saját döntési tábla.",
    "page": "src/content/szoftvertechnologia/melyito.mdx",
    "fidelity": "",
    "notes": "",
    "changed": false
   }
  ],
  "sources": [
   {
    "label": "Szoftech_2024_merged.pdf, PDF 299. oldal: A specifikáció alapú technikák listája, benne a „Döntési táblák” elem; maga a tábla nincs megrajzolva, csak a jegyzet definiálja.",
    "capture": "docs/abra-forrasok/szoftvertechnologia/sz2024-p299.png"
   }
  ]
 },
 {
  "key": "szoftvertechnologia-melyito-32-vezerlesi-graf",
  "group": "Mélyítő",
  "verdict": "ok",
  "note": "",
  "instruction": "",
  "findings": "A képlet és a számolás (10 − 8 + 2 = 4) egyezik a forrással; összevonás-csomópont felvétele a csúcs- és élszámot egyformán növeli, így M nem változik. A forrás az éleket őrfeltétellel ([a > b]) címkézi, mi „igen/nem” címkét használunk; ez nem hiba, de érdemes megemlíteni.",
  "decision": "",
  "old": "old/szoftvertechnologia-melyito-32-vezerlesi-graf.png",
  "new": [
   {
    "assetId": "szoftvertechnologia-melyito-32-vezerlesi-graf",
    "src": "public/media/szoftvertechnologia-melyito-32-vezerlesi-graf.png",
    "caption": "32. ábra. Három döntés és egy visszatérő él egyetlen be- és kilépéssel. Saját vezérlési gráf.",
    "page": "src/content/szoftvertechnologia/melyito.mdx",
    "fidelity": "",
    "notes": "",
    "changed": false
   }
  ],
  "sources": [
   {
    "label": "Szoftech_2024_merged.pdf, PDF 809. oldal: Ciklomatikus komplexitás M = E − N + 2 egy while + if-else vezérlési folyamon, döntés- és összevonás-csomópontokkal, őrfeltételes élekkel.",
    "capture": "docs/abra-forrasok/szoftvertechnologia/sz2024-p809.png"
   },
   {
    "label": "Szoftech_2024_merged.pdf, PDF 318. oldal: Utasítás-lefedettség egy kis vezérlési gráfon, az éleken [a>0] / [a<=0] őrfeltételekkel.",
    "capture": "docs/abra-forrasok/szoftvertechnologia/sz2024-p318.png"
   }
  ]
 },
 {
  "key": "szoftvertechnologia-melyito-33-evm",
  "group": "Mélyítő",
  "verdict": "fix",
  "note": "Érdemes jobban a referencia ábrát küvetn és nekünk is képgenerálással csinálni",
  "instruction": "Follow the reference (p.761) closely: cumulative curves over time for BCWS, BCWP and ACWP (planned value, earned value, actual cost), labelled with both names (BCWS = PV, BCWP = EV, ACWP = AC), a vertical status-date line, and CV and SV marked as vertical gaps at the status date, with the page's numbers. Axes labelled (idő, költség).",
  "findings": "A fogalmak és az SV = EV − PV, CV = EV − AC képletek egyeznek, de a forrás a BCWS / BCWP / ACWP neveket használja (tervezett költség, elvégzett munka tervezett költsége, aktuális költség). Érdemes a PV/EV/AC mellé zárójelben odaírni a BCWS/BCWP/ACWP megfelelőt. A forrás kumulált időgörbét mutat, mi csak a státusznapi pillanatképet.",
  "decision": "",
  "old": "old/szoftvertechnologia-melyito-33-evm.png",
  "new": [
   {
    "assetId": "szoftvertechnologia-melyito-33-evm",
    "src": "public/media/szoftvertechnologia-melyito-33-evm.png",
    "caption": "33. ábra. Kumulált tervezett költség (BCWS), teljesített érték (BCWP) és tényleges költség (ACWP) a státusznapig, a CV és SV eltéréssel. A tárgy előadásdiája alapján.",
    "page": "src/content/szoftvertechnologia/melyito.mdx",
    "fidelity": "hű",
    "notes": "A görbék alakja szemléltető, csak a státusznapi értékek (100, 80, 120) jönnek az oldalról. A BCWS végértéke (kb. 154) nincs feliratozva, mert az oldal nem ad teljes költségvetést. A forrás kék, zöld és piros görbéi helyett szaggatott sötét, sötétzöld és piros vonal szerepel.",
    "changed": true
   }
  ],
  "sources": [
   {
    "label": "Szoftech_2024_merged.pdf, PDF 761. oldal: Költségek követése, PMC teljesítménymérés: BCWS, BCWP és ACWP kumulált görbéi az idő függvényében, a státusznapnál jelölt CV és SV eltéréssel.",
    "capture": "docs/abra-forrasok/szoftvertechnologia/sz2024-p761.png"
   }
  ]
 },
 {
  "key": "szoftvertechnologia-melyito-34-folyamatmeres",
  "group": "Mélyítő",
  "verdict": "ok",
  "note": "",
  "instruction": "",
  "findings": "Futásdiagram (run chart) vagy előtte/utána beavatkozás-értékelés nincs a helyi forrásokban. A medián használata egyezik a metrikák előadással; a forrás két minta összevetésére boxplotot használ, ez alternatíva lehet a futásdiagram mellett.",
  "decision": "",
  "old": "old/szoftvertechnologia-melyito-34-folyamatmeres.png",
  "new": [
   {
    "assetId": "szoftvertechnologia-melyito-34-folyamatmeres",
    "src": "public/media/szoftvertechnologia-melyito-34-folyamatmeres.png",
    "caption": "34. ábra. Review-idők a beavatkozás előtt és után, külön jelölt minőségi kontrollal. Saját futásdiagram.",
    "page": "src/content/szoftvertechnologia/melyito.mdx",
    "fidelity": "",
    "notes": "",
    "changed": false
   }
  ],
  "sources": [
   {
    "label": "Szoftech_2024_merged.pdf, PDF 839. oldal: Miért medián és miért nem átlag: egy kiugró válaszidő az átlagot elviszi, a mediánt alig mozdítja.",
    "capture": "docs/abra-forrasok/szoftvertechnologia/sz2024-p839.png"
   },
   {
    "label": "Szoftech_2024_merged.pdf, PDF 834. oldal: Boxplot két csoport (F1, F2) pontszámainak összehasonlítására, mediánnal és kvartilisekkel.",
    "capture": "docs/abra-forrasok/szoftvertechnologia/sz2024-p834.png"
   }
  ]
 },
 {
  "key": "szoftvertechnologia-melyito-35-pareto",
  "group": "Mélyítő",
  "verdict": "ok",
  "note": "Érdemes azt a hiba koordináta táblát átvenni és egy olyan ábrát is készíteni",
  "instruction": "NEW figure next to the Pareto figure (melyito-35): the defect coordinate table / heat map of source p.784, showing in which development phase which kinds of defects appeared, reproduced 1:1 in our style with the heat tiers from the brief (and the numbers in the cells). Place it right after the melyito-35 Figure line; quote that line in `placement`.",
  "findings": "Pareto-diagram, kumulált hibaarány vagy ok-okozati elemzés nem szerepel a helyi forrásokban. Az ábránk számai (16, 10, 8, 4, 2; 40–65–85–95–100%) helyesek; a megszokott Pareto-jelöléshez képest a kumulált arányok görbe helyett csak számként jelennek meg.",
  "decision": "",
  "old": "old/szoftvertechnologia-melyito-35-pareto.png",
  "new": [
   {
    "assetId": "szoftvertechnologia-melyito-35-pareto",
    "src": "public/media/szoftvertechnologia-melyito-35-pareto.png",
    "caption": "35. ábra. Negyven próbahiba csökkenő gyakoriság szerint, kumulált arányokkal. Saját Pareto-ábra.",
    "page": "src/content/szoftvertechnologia/melyito.mdx",
    "fidelity": "",
    "notes": "",
    "changed": false
   },
   {
    "assetId": "szoftvertechnologia-melyito-35b-hibak-fazis-szerint",
    "src": "public/media/szoftvertechnologia-melyito-35b-hibak-fazis-szerint.png",
    "caption": "36. ábra. Milyen fázisban milyen hibák voltak: a hibát feltáró tevékenység és a hiba keletkezési fázisa szerinti mozaiktábla Major/Minor/Comment arányokkal; a százalékok a dia sávszélességéből becsültek. A tárgy előadásdiája alapján.",
    "page": "src/content/szoftvertechnologia/melyito.mdx",
    "fidelity": "részben",
    "notes": "A forrás mozaikdiagramja nem ír számot. A cellánkénti százalékokat és az összesítő sávok hosszát a forrás sávszélességeiből becsültem (±2–3 pont). A 4. fázis a forrásban sincs meg. A Barchart(Classification) felugró ablak jelmagyarázatként került az ábra alá. A felső sor 5–6. és a második sor jobb oldali cellái a forrásban az ablak alatt részben takarva vannak; a látható részük alapján üresnek vettem őket.",
    "changed": true
   }
  ],
  "sources": [
   {
    "label": "Szoftech_2024_merged.pdf, PDF 784. oldal: Nem Pareto-ábra, csak a legközelebbi rokon: táblázatos hőtérkép arról, hogy melyik fejlesztési fázisban milyen hibák jelentek meg.",
    "capture": "docs/abra-forrasok/szoftvertechnologia/sz2024-p784.png"
   }
  ]
 },
 {
  "key": "szoftvertechnologia-melyito-36-parhuzamos-foglalas",
  "group": "Mélyítő",
  "verdict": "fix",
  "note": "Kell nekünk is ilyen magyarázó ábrás rérsz",
  "instruction": "Needs an explanatory part like the source: a proper UML sequence diagram (lifelines, activation bars, no non-UML boxes; atomic save as an activation, a self-message or a note), plus explanatory notes attached with dashed lines that state the p.561 point: the order of the two kiosks' requests is fixed only by the receive events on the service's lifeline. Read the melyito text so that the names and outcome match.",
  "findings": "A hívások teli, a válaszok szaggatott nyitott nyílhegye egyezik a forrással, de az „Atomi mentés” lekerekített, színes doboz nem UML-elem; a forrás szerint ezt végrehajtási specifikációval (aktivációs sávval), önüzenettel vagy megjegyzéssel kell jelölni. A forrás szerint a két kioszk kérése közti sorrendet csak a szolgáltatás életvonalán lévő fogadás rögzíti, ezt érdemes a szövegben kimondani.",
  "decision": "",
  "old": "old/szoftvertechnologia-melyito-36-parhuzamos-foglalas.png",
  "new": [
   {
    "assetId": "szoftvertechnologia-melyito-36-parhuzamos-foglalas",
    "src": "public/media/szoftvertechnologia-melyito-36-parhuzamos-foglalas.png",
    "caption": "37. ábra. Két majdnem egyidejű kérés, a szolgáltatás két atomi mentése és a két válasz. Saját ábra.",
    "page": "src/content/szoftvertechnologia/melyito.mdx",
    "fidelity": "saját példa",
    "notes": "A szolgáltatás két kérést egyszerre kezel; ezt egyetlen futási specifikáció jelöli, benne a két beágyazott atomi mentéssel, nem két külön szál.",
    "changed": true
   }
  ],
  "sources": [
   {
    "label": "Szoftech_2024_merged.pdf, PDF 547. oldal: Szekvenciadiagram alapelemei: életvonal, szinkron hívás teli nyílheggyel, szaggatott válaszüzenet és aszinkron üzenet.",
    "capture": "docs/abra-forrasok/szoftvertechnologia/sz2024-p547.png"
   },
   {
    "label": "Szoftech_2024_merged.pdf, PDF 561. oldal: Figyelmeztetés: független küldők üzenetei között (m1, m2) nincs rendezés, csak az egy életvonalon lévő események rendezettek.",
    "capture": "docs/abra-forrasok/szoftvertechnologia/sz2024-p561.png"
   }
  ]
 },
 {
  "key": "szoftvertechnologia-coverage",
  "group": "UML és tesztelés (régi ábrák)",
  "verdict": "fix",
  "note": "Kövessük pontosan az ábrázolási módszereket",
  "instruction": "This figure carries the content of the old `szoftvertechnologia-coverage` figure. User: follow the source's notation exactly. Draw the control-flow graph as on p.320 / p.809: statement nodes, decision nodes (diamonds) and merge nodes, guard conditions in [ ] on the decision edges instead of I/H, one entry, one exit. If the page's text gives tests, add a decision-outcome table as on p.320. Keep 10 nodes and 12 edges as the teszteles text states, and check it.",
  "findings": "A gráf felépítése (utasításcsomópontok, döntések, egy belépés és egy kilépés) egyezik a forrással, és a 12 él megszámolható. A forrás a rövidzáras összetett feltételt is egyetlen döntésként kezeli, ahogy mi. A döntési éleken mi I/H betűt használunk, a forrás őrfeltételt ([…]); érdemes jelmagyarázatot adni.",
  "decision": "A régi ábra helyett a tesztelés oldal 17. ábrája szerepel (ugyanaz a 12 élű gráf); a javítás ott történt.",
  "old": "old/szoftvertechnologia-coverage.png",
  "new": [
   {
    "assetId": "szoftvertechnologia-teszteles-17-a-kolcsonzesi-szabaly-12",
    "src": "public/media/szoftvertechnologia-teszteles-17-a-kolcsonzesi-szabaly-12.png",
    "caption": "17. ábra. A kölcsönzési szabály vezérlési gráfja 10 csomóponttal és 12 éllel, őrfeltételekkel és a tesztek döntési kimeneteivel. Saját ábra.",
    "page": "src/content/szoftvertechnologia/teszteles.mdx",
    "fidelity": "saját példa",
    "notes": "A p.809 jelölését követi: belépés teli körrel, kilépés célkörrel, rombusz döntések, [ ] őrfeltételek, szaggatott élek nyitott nyílheggyel, M = E − N + 2. Külön összefutási (merge) rombuszt nem rajzoltam, mert azzal 11 csomópont és 13 él lenne, nem a szöveg szerinti 10 és 12; S5 és a kilépés maga fogja össze az ágakat, ezt jelmagyarázat mondja ki. A döntési táblázatban a p.320 szerint T/F áll, az oldal táblázatában I/H.",
    "changed": true
   }
  ],
  "sources": [
   {
    "label": "Szoftech_2024_merged.pdf, PDF 320. oldal: Döntési lefedettség értékelése egy vezérlési gráfon, [safe(c) || safe(b)] / [else] őrfeltételekkel és a tesztek döntési eredményeinek táblázatával.",
    "capture": "docs/abra-forrasok/szoftvertechnologia/sz2024-p320.png"
   },
   {
    "label": "Szoftech_2024_merged.pdf, PDF 809. oldal: Vezérlési folyam döntés- és összevonás-csomópontokkal, őrfeltételes élekkel (a ciklomatikus komplexitás példája).",
    "capture": "docs/abra-forrasok/szoftvertechnologia/sz2024-p809.png"
   }
  ]
 },
 {
  "key": "szoftvertechnologia-use-case",
  "group": "UML és tesztelés (régi ábrák)",
  "verdict": "ok",
  "note": "Kell alapos jelöléses ábra is de a mostani jó",
  "instruction": "NEW notation figure for the use-case diagram, as on source pp.361–363: actor (stick figure) outside the system boundary, system boundary with the system name top-left, association between actor and use case, use-case ellipses, «include» (base → included), «extend» (extending → base, with an extension point), generalisation between actors and between use cases. Every element carries a short explanatory label (what it means, which way the arrow points). Place it in uml.mdx's use-case section, next to the existing use-case figures (uml-06/07): quote the line it should follow in `placement`.",
  "findings": "A forrás jelölésével és fogalmaival egyezik.",
  "decision": "Új jelölésábra készült az uml oldalra (24.); a régi ábra helyett az uml oldal 8. ábrája szerepel.",
  "old": "old/szoftvertechnologia-use-case.png",
  "new": [
   {
    "assetId": "szoftvertechnologia-uml-24-a-hasznalatieset-diagram-jelolesei",
    "src": "public/media/szoftvertechnologia-uml-24-a-hasznalatieset-diagram-jelolesei.png",
    "caption": "7. ábra. A használatieset-diagram jelölései az adaptív sebességtartó példáján: szereplők, rendszerhatár, asszociáció, «include», «extend» kiterjesztési ponttal és általánosítás. A tárgy előadásdiája alapján.",
    "page": "src/content/szoftvertechnologia/uml.mdx",
    "fidelity": "hű",
    "notes": "Az ACC diagram a p.363 (és p.361) szerint, a diagramkerettel együtt. A dián nincs kiterjesztési pont és szereplő-általánosítás; az utasítás kérésére a Keep speed „vehicle ahead” pontja, a hozzá tartozó feltétel-megjegyzés és a Testing Engineer → Driver általánosítás saját kiegészítés (az oldal szövege említi a tesztmérnököt és a vezetőt). A p.362 (az «include» két felhasználása) tartalmát az uml-07 már mutatja, ide nem vettem át.",
    "changed": true
   },
   {
    "assetId": "szoftvertechnologia-uml-08-a-konyvaruhaz-hasznalatieset-diagramja",
    "src": "public/media/szoftvertechnologia-uml-08-a-konyvaruhaz-hasznalatieset-diagramja.png",
    "caption": "9. ábra. A Könyváruház használatieset-diagramja. A tárgy UML-példatára alapján.",
    "page": "src/content/szoftvertechnologia/uml.mdx",
    "fidelity": "",
    "notes": "",
    "changed": false
   }
  ],
  "sources": [
   {
    "label": "Szoftech_2024_merged.pdf, PDF 363. oldal: Use case diagram: aktor a rendszerhatáron kívül, asszociáció az aktor és a use case között, a rendszer neve a keret bal felső sarkában.",
    "capture": "docs/abra-forrasok/szoftvertechnologia/sz2024-p363.png"
   },
   {
    "label": "Szoftech_2024_merged.pdf, PDF 361. oldal: Use case kapcsolatok: generalizáció, «include» a beillesztő esettől a beillesztett felé, «extend» a kiterjesztőtől az alap felé.",
    "capture": "docs/abra-forrasok/szoftvertechnologia/sz2024-p361.png"
   },
   {
    "label": "Szoftech_2024_merged.pdf, PDF 362. oldal",
    "capture": "docs/abra-forrasok/szoftvertechnologia/sz2024-p362.png"
   }
  ]
 },
 {
  "key": "szoftvertechnologia-classes",
  "group": "UML és tesztelés (régi ábrák)",
  "verdict": "ok",
  "note": "",
  "instruction": "",
  "findings": "A forrás jelölésével és fogalmaival egyezik.",
  "decision": "A régi ábra helyett az uml oldal 13. ábrája szerepel; a döntés „rendben” volt, nem változott.",
  "old": "old/szoftvertechnologia-classes.png",
  "new": [
   {
    "assetId": "szoftvertechnologia-uml-13-eszkozfoglalas-osztalymodellje-es-ket",
    "src": "public/media/szoftvertechnologia-uml-13-eszkozfoglalas-osztalymodellje-es-ket.png",
    "caption": "14. ábra. Eszközfoglalás osztálymodellje és két pillanatkép. Saját ábra.",
    "page": "src/content/szoftvertechnologia/uml.mdx",
    "fidelity": "",
    "notes": "",
    "changed": false
   }
  ],
  "sources": [
   {
    "label": "Szoftech_2024_merged.pdf, PDF 395. oldal: Asszociáció Customer 1 — 0..* Order — Product osztályok között, multiplicitással és asszociációvég-magyarázattal.",
    "capture": "docs/abra-forrasok/szoftvertechnologia/sz2024-p395.png"
   },
   {
    "label": "Szoftech_2024_merged.pdf, PDF 405. oldal: Kényszer [Constraint] jelölése {} között vagy megjegyzésben, osztályhoz kötve.",
    "capture": "docs/abra-forrasok/szoftvertechnologia/sz2024-p405.png"
   }
  ]
 },
 {
  "key": "szoftvertechnologia-sequence",
  "group": "UML és tesztelés (régi ábrák)",
  "verdict": "ok",
  "note": "kell még pár alap magyarázó ábra mint a forrás de ez jó",
  "instruction": "NEW basic notation figure for sequence diagrams, as on source p.547 and p.561, in two panels. (a) The basic elements: lifelines with heads, synchronous call (filled head), reply (dashed, open head), asynchronous message (open head), activation bars, object creation and destruction if the slide shows them, each with a short explanatory label. (b) The p.561 point: messages m1, m2 from independent senders have no order between them; only events on one lifeline are ordered. First check uml-viselkedes-05 and uml-abratar-15 so that you do not duplicate them exactly. Place it in uml-viselkedes.mdx where the interaction semantics start (around '### Forgatókönyv mint részleges viselkedés' or '### Eseményelőfordulások és részleges rendezés'); quote the line in `placement`. | This figure now carries the content of the old `szoftvertechnologia-sequence` and `szoftvertechnologia-communication` figures, which the user reviewed: the sequence was ok, but the communication part should look more like the source. Redraw the communication half like textbook fig. 11.1 bottom (p.85): rectangles, links, numbered messages with direction arrows along the links. In the sequence half, check for activation bars, no label crossing a lifeline, filled synchronous and dashed open reply heads, as on p.547.",
  "findings": "A szinkron hívás teli nyílhegye, a szaggatott válasz és az aláhúzatlan „név:Típus” életvonalfej egyezik a forrással. Aktivációs sáv (végrehajtási specifikáció) nincs rajta; ez nem kötelező, de a tankönyv ábráján szerepel. Az „atomiMentés” felirat átfut a j:JogosultságSzabály életvonalán, ez olvashatósági hiba.",
  "decision": "A régi ábra helyett az uml-viselkedes oldal 13. ábrája szerepel; új jelölésábra készült hozzá (33.).",
  "old": "old/szoftvertechnologia-sequence.png",
  "new": [
   {
    "assetId": "szoftvertechnologia-uml-viselkedes-33-a-szekvenciadiagram-alapelemei",
    "src": "public/media/szoftvertechnologia-uml-viselkedes-33-a-szekvenciadiagram-alapelemei.png",
    "caption": "4. ábra. A szekvenciadiagram alapelemei és a részleges rendezés. A tárgy előadásdiája alapján.",
    "page": "src/content/szoftvertechnologia/uml-viselkedes.mdx",
    "fidelity": "hű",
    "notes": "Az a) panelen a futási specifikáció és az időtengely címkéje kiegészítés (a p547-es dián nincs, az oldal szövege tárgyalja). A b) panel a p561-es diát követi, eseményjelölőkkel (!m1, ?m1, ?m2, !m2), a B életvonal rendezési nyilával és egy példalefutással. A dia kérdés-buborékait („Miért kell ezzel vigyázni?”) a magyarázó dobozba olvasztottam. Az uml-abratar-15 és a viselkedes-06 ábrától a magyarázó címkék és a rendezés kiemelése különbözteti meg.",
    "changed": true
   },
   {
    "assetId": "szoftvertechnologia-uml-viselkedes-13-a-foglalas-szekvencia-es",
    "src": "public/media/szoftvertechnologia-uml-viselkedes-13-a-foglalas-szekvencia-es.png",
    "caption": "14. ábra. A foglalás szekvencia- és kommunikációs diagramja. Saját ábra.",
    "page": "src/content/szoftvertechnologia/uml-viselkedes.mdx",
    "fidelity": "saját példa",
    "notes": "A szekvenciarész most két egymásba ágyazott alt keretet kap, mert az ábra alatti bekezdés két alt döntést ír le (szabályellenőrzés, mentés). A kommunikációs részen a válaszok is szerepelnek, az oldal Visitor-feladatának számozási szokása szerint, ezért az atomiMentés sorszáma az eddigi 1.2 helyett 1.3. Az oldal szövege a kommunikációs sorszámokat nem nevezi meg, így ez nem ütközik vele.",
    "changed": true
   }
  ],
  "sources": [
   {
    "label": "Szoftech_2024_merged.pdf, PDF 547. oldal: Szekvenciadiagram alapelemei: „: Client” és „: Server” életvonal, szinkron hívás teli nyílheggyel, szaggatott válaszüzenet.",
    "capture": "docs/abra-forrasok/szoftvertechnologia/sz2024-p547.png"
   },
   {
    "label": "Szofttech_uml_diagramok_tananyagfejlesztes.pdf, PDF 85. oldal: A 11.1. ábra ugyanazt a kliens–szerver interakciót szekvencia-, idő- és kommunikációs diagramon mutatja, aktivációs sávokkal.",
    "capture": "docs/abra-forrasok/szoftvertechnologia/tarczali-p85.png"
   },
   {
    "label": "Szoftech_2024_merged.pdf, PDF 561. oldal",
    "capture": "docs/abra-forrasok/szoftvertechnologia/sz2024-p561.png"
   },
   {
    "label": "Szoftech_2024_merged.pdf, PDF 565. oldal",
    "capture": "docs/abra-forrasok/szoftvertechnologia/sz2024-p565.png"
   }
  ]
 },
 {
  "key": "szoftvertechnologia-communication",
  "group": "UML és tesztelés (régi ábrák)",
  "verdict": "fix",
  "note": "kicsit jobban hasonlítson a forrásra amúgy jüó",
  "instruction": "This figure now carries the content of the old `szoftvertechnologia-sequence` and `szoftvertechnologia-communication` figures, which the user reviewed: the sequence was ok, but the communication part should look more like the source. Redraw the communication half like textbook fig. 11.1 bottom (p.85): rectangles, links, numbered messages with direction arrows along the links. In the sequence half, check for activation bars, no label crossing a lifeline, filled synchronous and dashed open reply heads, as on p.547.",
  "findings": "A forrás jelölésével és fogalmaival egyezik.",
  "decision": "A régi ábra helyett az uml-viselkedes oldal 13. ábrája szerepel (szekvencia + kommunikáció); a javítás ott történt.",
  "old": "old/szoftvertechnologia-communication.png",
  "new": [
   {
    "assetId": "szoftvertechnologia-uml-viselkedes-13-a-foglalas-szekvencia-es",
    "src": "public/media/szoftvertechnologia-uml-viselkedes-13-a-foglalas-szekvencia-es.png",
    "caption": "14. ábra. A foglalás szekvencia- és kommunikációs diagramja. Saját ábra.",
    "page": "src/content/szoftvertechnologia/uml-viselkedes.mdx",
    "fidelity": "saját példa",
    "notes": "A szekvenciarész most két egymásba ágyazott alt keretet kap, mert az ábra alatti bekezdés két alt döntést ír le (szabályellenőrzés, mentés). A kommunikációs részen a válaszok is szerepelnek, az oldal Visitor-feladatának számozási szokása szerint, ezért az atomiMentés sorszáma az eddigi 1.2 helyett 1.3. Az oldal szövege a kommunikációs sorszámokat nem nevezi meg, így ez nem ütközik vele.",
    "changed": true
   }
  ],
  "sources": [
   {
    "label": "Szoftech_2024_merged.pdf, PDF 565. oldal: Kommunikációs diagram (Monster kills Pacman): objektumok linkekkel, hierarchikusan számozott üzenetek (4.1.1: Die()) irányjelző nyilakkal.",
    "capture": "docs/abra-forrasok/szoftvertechnologia/sz2024-p565.png"
   },
   {
    "label": "Szofttech_uml_diagramok_tananyagfejlesztes.pdf, PDF 85. oldal: A 11.1. ábra alján ugyanaz a kliens–szerver interakció kommunikációs diagramon, sorszámozott üzenetekkel.",
    "capture": "docs/abra-forrasok/szoftvertechnologia/tarczali-p85.png"
   },
   {
    "label": "Szoftech_2024_merged.pdf, PDF 547. oldal",
    "capture": "docs/abra-forrasok/szoftvertechnologia/sz2024-p547.png"
   }
  ]
 },
 {
  "key": "szoftvertechnologia-state",
  "group": "UML és tesztelés (régi ábrák)",
  "verdict": "fix",
  "note": "kicsti javítandó mert kell kilépési állapot de amúg yhasonló",
  "instruction": "This old figure (the Foglalás state machine: Aktív → Lemondott on the owner's cancel, Aktív → Lejárt at the expiry time) is put back on uml.mdx, where exercise answer (b) says 'A lejáratot a Foglalás állapotgépe írja le: az Aktív állapotból időesemény viszi a Lejárt állapotba.' The user: almost fine, but it needs the final (exit) state. Redraw it in the notation of p.505: initial pseudostate, states, `trigger [guard] / effect` labels, at(lejárat) time event, and a final state after Lemondott and Lejárt. There is no SVG; draw it fresh from the current PNG.",
  "findings": "A „trigger [őrfeltétel]” címke és az at(…) időesemény egyezik a forrás jelölésével (a 437. oldal szerint a TimeEvent adott időpontban vagy időtartam után következik be). Apró eltérés: a forrás diáján az átmenetek nyitott nyílheggyel készülnek, mi teli háromszöget használunk.",
  "decision": "Ez az ábra 9efcb3e óta egyik oldalon sem szerepelt. Az uml oldal eszközfoglalási feladatába került vissza, ahol a b) válasz a Foglalás állapotgépére hivatkozik.",
  "old": "old/szoftvertechnologia-state.png",
  "new": [
   {
    "assetId": "szoftvertechnologia-state",
    "src": "public/media/szoftvertechnologia-state.png",
    "caption": "15. ábra. A Foglalás állapotgépe: a tulajdonos lemondása és a lejárati időesemény is lezárja az Aktív foglalást. Saját ábra.",
    "page": "src/content/szoftvertechnologia/uml.mdx",
    "fidelity": "saját példa",
    "notes": "Az uml.mdx Foglalás-példája a p.505 jelölésével, a kért végállapottal. Az átmenetek a forráshoz igazodva nyitott nyílheggyel készültek. A szöveg említ egy lezárt állapotot is (aktív, lejárt, lemondott, lezárt); ez az utasítás szerint nem került az ábrára.",
    "changed": true
   }
  ],
  "sources": [
   {
    "label": "Szoftech_2024_merged.pdf, PDF 505. oldal: Állapot és átmenet: kezdőállapot, állapotok és az átmenet „trigger [őrfeltétel] / effekt” címkéje.",
    "capture": "docs/abra-forrasok/szoftvertechnologia/sz2024-p505.png"
   },
   {
    "label": "Szofttech_uml_diagramok_tananyagfejlesztes.pdf, PDF 57. oldal: A 8.4. ábra egy koncert objektum életciklusát mutatja, köztük időhöz kötött feltétellel (kapu bezárása a koncert kezdete után 10 perccel).",
    "capture": "docs/abra-forrasok/szoftvertechnologia/tarczali-p57.png"
   }
  ]
 },
 {
  "key": "szoftvertechnologia-activity",
  "group": "UML és tesztelés (régi ábrák)",
  "verdict": "ok",
  "note": "",
  "instruction": "",
  "findings": "A csomópontok (kezdő, döntés őrfeltételekkel, összevonás, két aktivitás-végcsomópont) egyeznek a forrással. Apró eltérés: a forrás a vezérlési éleken nyitott (vonalas) nyílheggyel rajzol, mi teli háromszöggel; a „[ütközés]” ág az összevonás bal csúcsába nem egyértelműen fut be.",
  "decision": "A régi ábra helyett az uml-viselkedes oldal 23. ábrája szerepel; a döntés „rendben” volt, nem változott.",
  "old": "old/szoftvertechnologia-activity.png",
  "new": [
   {
    "assetId": "szoftvertechnologia-uml-viselkedes-23-fork-es-join-a",
    "src": "public/media/szoftvertechnologia-uml-viselkedes-23-fork-es-join-a.png",
    "caption": "24. ábra. Fork és join, illetve fork és merge a foglalási válasz előtt. Saját ábra.",
    "page": "src/content/szoftvertechnologia/uml-viselkedes.mdx",
    "fidelity": "",
    "notes": "",
    "changed": false
   }
  ],
  "sources": [
   {
    "label": "Szoftech_2024_merged.pdf, PDF 451. oldal: Döntés és összevonás: kezdő csomópont, rombusz alakú döntés őrfeltételes ágakkal ([modified]/[unmodified]), összevonás, majd végcsomópont.",
    "capture": "docs/abra-forrasok/szoftvertechnologia/sz2024-p451.png"
   },
   {
    "label": "Szoftech_2024_merged.pdf, PDF 458. oldal: A vezérlési elemek összefoglalása: kezdő, döntés, fork, join, összevonás és aktivitás-végcsomópont.",
    "capture": "docs/abra-forrasok/szoftvertechnologia/sz2024-p458.png"
   }
  ]
 }
]
