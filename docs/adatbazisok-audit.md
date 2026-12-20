# Adatbázisok – tartalmi audit (2026-12-20)

A jelentés a `src/content/adatbazisok/` három témakör-oldalát, a `src/data/adatbazisok/glossary.json` fogalomtárat és a laborokat veti össze a kari ZV-témakörlistával, a tankönyvvel és a vizsgakérdésekkel. A második fázis ezt a jelentést hajtja végre.

## Források

- **[1]** Gajdos Sándor: *Adatbázisok*, 2019 (`Adatbazisok2019.pdf`). A PDF oldalszáma megegyezik a nyomtatott oldalszámmal. A kari témakörlista oldalszámai erre a kiadásra vonatkoznak.
- **[F]** Fogalomjegyzék (`Fogalomjegyzek.pdf`, 7 oldal): a [1] fejezetvégi „A fejezet új fogalmai” listáinak hivatalos definíciói. A fogalomtár elsődleges forrása.
- **[B]** ADATB BEUGRÓ FOGALMAK (hallgatói gyűjtés, a [F]-nél pontatlanabb, csak ellenőrzésre).
- **[K]** Záróvizsga – Adatbázisok tesztkérdések (Google-űrlap, 38 oldal, kb. 60 kérdés). Hivatkozás: `K-p<oldal>`.
- **[P]** 2026. januári próbavizsga, javítva; csak az adatbázisos kérdések (33–42.). Hivatkozás: `P-<kérdés>`.
- Blokkműveletek (egyoldalas képletlap), MSc-felvételi jegyzet, gyakorlati diák: kiegészítő számpéldákhoz.

## A vizsga kérdéstípusai

A [K] és a [P] alapján a vizsga egyválaszos és többválaszos tesztkérdésekből áll, nagy arányban **P/Q állításpárral** („P igaz, Q igaz és van összefüggés” stb.). Szinte mindegyik a [1] saját terminológiáját kéri: *elsődleges/másodlagos attribútum*, *érdemi/eseti függés*, *értékfüggő/értékfüggetlen kényszer*, *determináló kapcsolat*, *kész pont*, *zárpont*, *lavina*, *patt*, *legális ütemezés*, *redo protokoll*, *kanonikus alak*, *vödörkatalógus*.

| Típus | Jellemző kérdések | Hány kérdés kb. |
| --- | --- | ---: |
| Definíció felidézése | DBMS járulékos feladatai (K-p6); adatbiztonság rétege (K-p25); több-több funkcionalitás jelentése (K-p4); X → Y jelentése (K-p28); kanonikus alak (K-p18); végrehajtási terv részei (K-p3, K-p29); tranzakcióhibák fajtái (K-p19); relációs teljesség (K-p25, K-p35) | 14 |
| Igaz/hamis csapda (P/Q) | sorosíthatóság és izoláció (K-p1, K-p7, K-p28); BCNF és redundancia (K-p4); tranzitív/részleges függés (K-p5, K-p14); gyenge egyed (K-p8, K-p33); médiahiba és replikáció (K-p7, K-p17); redo protokoll és UNDO (K-p20, K-p29, K-p30, K-p34); figyelmeztető protokoll (K-p14); join-költségek (K-p11, K-p34, P-40); eseti/érdemi függés (K-p12, K-p36); költségalapú optimalizálás célja (K-p5, K-p23) | 25 |
| Számolás: B*-fa, hash, heap | B*-fa elágazási tényező (P-38); max. rekordszám keresési időből (K-p21); vödörkatalógus mérete (K-p13, K-p31); kulcsméret hatása (K-p3); hash-vödrök eltérő elérési ideje (K-p30, P-39); B*-fa keresési költsége (K-p2); két kulcs szerinti keresés struktúrája (K-p20) | 9 |
| Számolás: függések, kulcs, normálforma | levezethető függés lezárttal (K-p13); normálforma-tulajdonságok elsődleges/másodlagos attribútumokkal (K-p24, K-p32, K-p37); egyedi bal oldal ⇒ BCNF ⇒ nincs redundancia (K-p22); mi NEM következik (P-33); van-e FD értékek nélkül (K-p1, P-34) | 8 |
| Számolás: ER → relációs séma | gyenge egyed kulcsának mérete (K-p19: 7 + 9 + 5 = 21); max. kapcsolatszám N:M-ben (K-p2: 10 · 20); minimális sémaszám és attribútumszám ábrából (P-42); hibás ER-diagram (K-p16); kapcsolat/kapcsolattípus kardinalitása (P-41) | 5 |
| Relációalgebra és SQL | LEFT JOIN eredményének biztos tulajdonsága (K-p10); `FROM r, s WHERE r.A = s.A` melyik művelet (K-p26); θ-illesztés alapműveletekkel (P-37); r1 − π(σ(r1 × r2)) jellegű kifejezés jelentése (K-p18, kép); illesztés eredményének becsült mérete (K-p27) | 5 |
| Számolás: lekérdezés költsége | nested loop legjobb becsült költsége (K-p36); sorted merge join br + bs (K-p15); heurisztikus lépések sorrendje (K-p21); mit nem befolyásol a terv költsége (P-35) | 4 |
| Ütemezés, sorosítás, zárak | soros ekvivalensek száma LOCK/UNLOCK sorozatból (K-p31); várakozási gráf és sorosíthatóság (K-p32, P-35); 2PL és zárpont (K-p17) | 4 |
| Időbélyeg | (közvetlen kérdés nincs a mintákban; a [1] 10.9 része a tételnek) | 0 |
| Helyreállítás (redo/undo) | REDO algoritmus lépéseinek sorrendje (K-p9, kép); redo protokoll következményei (K-p17, K-p20, K-p34) | 4 |

**Következtetés.** A számolás mindig rövid (egy képlet, egy lezárt, egy gráf), viszont a definíciók pontos szóhasználata dönt. Ezért a legnagyobb nyereség: (1) a [F] szerinti pontos definíciók a fogalomtárban; (2) minden számolástípushoz egy rövid, a [K] stílusában kidolgozott példa; (3) a P/Q csapdák magyarázata.

## Szerkezet

A három témakör-oldal H2-szinten pontosan a kilenc ZV-témakört követi (`modellek`: 1–3., `relaciok`: 4–6., `lekerdezesek`: 7–9.). Ezt a felosztást megtartjuk: a fájlok szétbontása ütközne a másik ágon futó ábracserékkel (lásd Koordináció), a tananyag pedig így is témakörönként kereshető.

| Hiba | Teendő |
| --- | --- |
| Nincs tárgybevezető (`_intro.mdx`), a vizsgainformáció a `modellek` elején áll. | Bevezető oldal: vizsgahatár, a kilenc témakör megfeleltetése a fejezeteknek, kérdéstípusok, tanulási sorrend. A vizsgainfó átkerül. |
| Nincs „Kidolgozott definíciók” oldal (`hasGlossaryAppendix: false`). | `_glossary-appendix.mdx` a hosszabb, vizsgaszintű definíciókkal (kulcs-fogalmak, normálformák, függésfajták, tranzakciós protokollok). |
| Hat Mermaid-ábra (három sémaszint, slotos lap, specializáció/gyenge egyed, foglalási séma, szelekciósüllyesztés, precedenciagráf). A házirend tiltja. | Lecserélés PNG-ábrára SVG-forrással. |
| A témakörök végén nincs `<Sources>` lista, a záró rész „Fejezetvégi ismétlés” H3, ezért a fejezetvégi ellenőrzés nem csukódik össze. | Minden oldal végére `## Fejezetvégi önellenőrzés` és `<Sources>`. |
| A `relaciok` végén egy üres alcím („Mikor tölthető ki a hiányzó érték?”) egy félmondattal. | Törlés, a tartalma a „Vizsgán: egy másik sor értékének kikövetkeztetése” dobozban már megvan. |

## Hibák a [1]-hez képest

| Hely | Mi a gond | Javítás |
| --- | --- | --- |
| `modellek`, „Integritás, szinkronizálás és adatbiztonság” | Az adatbiztonsághoz sorolja a hitelesítést és a hozzáférés engedélyezését. A [1] 1.2 és a [F] szerint ez **adatvédelem**; az **adatbiztonság** az adatok sérülése, megsemmisülése elleni védelem (mentés, naplózás, helyreállítás). A [K-p6] és [K-p25] pont erre kérdez. | Átírva a [F] definícióival. |
| `relaciok`, kulcsok | „A kulcsjelölt minimális szuperkulcs”. A [1] 9.2.3.2 szerint a minimális szuperkulcs neve **kulcs**; a kulcsok közül kiválasztott egy az **elsődleges kulcs**, a többi a **kulcsjelölt**. A nemzetközi irodalom (candidate key) a kettőt összemossa. | A [1] szóhasználata az elsődleges, a nemzetközi megjegyzésként marad. |
| `relaciok`, 2NF/3NF | „prím / nem-prím attribútum”. A [1] és a vizsga: **elsődleges / másodlagos attribútum**. | Átnevezés, a prím szó zárójelben marad. |
| `lekerdezesek`, hierarchikus zárak | Elsőként az IS/IX/SIX módokat tanítja. A [1] 10.6 a **fa protokollt** és a **figyelmeztető protokollt** (LOCK, WARN, UNLOCK; a WARN–LOCK kompatibilitási mátrix) tárgyalja; az IS/IX/SIX nincs benne. | A WARN-protokoll kerül előre a [1] négy szabályával, az IS/IX/SIX „kitekintés” jelölést kap. |
| `lekerdezesek`, helyreállítás | A WAL, a steal/no-force és az ARIES a fő modell, a [1] **redo protokollja** (redo naplózás 7 lépése, redo helyreállítás 4 lépése, ellenőrzési pont) csak mellékesen. A [K] négy kérdése a redo protokollra épül. | A redo protokoll lesz a fő anyag lépésenként, labbal; a WAL/ARIES kitekintés. |
| `lekerdezesek`, szigorú 2PL | A szigorú 2PL-t az X-zárak commitig tartásaként definiálja (nemzetközi). A [1] 10.7.1: kétfázisú, **nem ír az adatbázisba a kész pont előtt**, és **a zárait csak az adatbázisba írás után engedi el** (COMMIT → írás → zárelengedés). | A [1] definíciója az elsődleges. |
| `lekerdezesek`, időbélyeg | A Thomas-szabályt a fő szabályok közé teszi. A [1] 10.9.1 hat esetes táblázatában nincs ilyen; olvasásnál `t(T) < R(A)` esetén olvashat, de R(A) nem változik. | A [1] táblázata kerül a szövegbe és a laborba, a Thomas-szabály kitekintés. |
| `lekerdezesek`, illesztési költség | A blokkos nested loop fő képlete az M − 2 pufferes alak. A [1] 6.3.2.3: legrosszabb eset **br + br · bs**, kedvező eset **br + bs**; a sima nested loop **br + nr · bs**. A vizsga (K-p36, K-p34, P-40) ezeket kérdezi. | A [1] képletei előre, az M − 2-es általánosítás utánuk, jelölve. |
| `lekerdezesek`, precedenciagráf | Csak az r/w konfliktusos (nemzetközi) élszabályt adja. A [1] a gráfot **zárműveletekből** rajzolja (egyszerű modell: LOCK…UNLOCK…LOCK; R/W modell: három eset), és a vizsga (K-p31) ilyen ütemezést ad. | Mindkét [1]-modell szabálya, ábra és labor. |

## Tananyaghatár (out of scope)

| Anyag | Hol van | Döntés |
| --- | --- | --- |
| Függéshalmazok ekvivalenciája, minimális függéshalmaz ([1] 136–138.) | a jegyzetben nincs, csak említés | A kari lista kifejezetten kizárja. Az említés marad, jelölve. |
| Veszteségmentes és függőségőrző felbontás, felbontás 3NF/BCNF-be ([1] 147–158.) | `relaciok`, két kidolgozott példa és a `LosslessJoinLab` | A 6. témakör oldaltartománya (125–146.) nem tartalmazza. Marad, „Kitekintés, nem kötelező” jelöléssel; a normálforma megállapítása a kötelező rész. |
| Relációs sor- és oszlopkalkulus ([1] 57–67.) | `relaciok`, egy definíciós doboz | A 4. témakör 48–56. oldalig tart. A relációs teljesség fogalma (56. o.) kell, a kalkulus részletei nem. Jelölve. |
| WAL, steal/no-force, ARIES, PostgreSQL izolációs szintek, snapshot isolation, sorzár Read Committed alatt (`RowLockLab`) | `lekerdezesek` | Nem a [1] anyaga. Rövid kitekintésként marad, jelölve. |
| IS/IX/SIX zármódok, Thomas-szabály | `lekerdezesek` | Kitekintés, jelölve. |
| PostgreSQL-specifikus SQL-részletek (több NULL a UNIQUE-ban, tranzakciós DDL) | `lekerdezesek` | Megmarad megjegyzésként; a vizsga szabványos SQL-t kér. |

## Témakörök részletesen

Jelmagyarázat: **lefedett** = definíció és példa is van; **vékony** = van, de hiányos vagy nem a [1] szerint; **hiányzik**.

### 1. DBMS feladatai, felépítése, háromrétegű modell, járulékos feladatok ([1] 11–21.)

| Altéma | Állapot | Vizsgakérdés | Teendő |
| --- | --- | --- | --- |
| Adatbázis, DBMS, DDL/DML, metaadat, adatszótár | vékony | K-p6 | Definíciók a fogalomtárba a [F] szerint. |
| Háromrétegű modell (fizikai, logikai, nézetek) és adatfüggetlenség | lefedett, Mermaid-ábrával | K-p25 | A [1] ábrájának újrarajzolása; logikai/fizikai adatfüggetlenség pontos definíció. |
| A DBMS 7 rétegű modellje (2.2. ábra) | hiányzik | – | Ábra a [1] alapján, rövid magyarázat. |
| Járulékos feladatok: adatvédelem, adatbiztonság, integritás, szinkronizálás | vékony, hibás (lásd fent) | K-p6, K-p7, K-p17, K-p25 | Négy pontos definíció; P/Q-csapda: a replikáció médiahiba ellen véd, rendszerhiba ellen nem, és redundanciát nem relációs értelemben okoz. |

### 2. Fizikai adatszervezés ([1] 22–38.)

| Altéma | Állapot | Vizsgakérdés | Teendő |
| --- | --- | --- | --- |
| Blokk, rekord, mező, blocking factor, kötött/szabad rekord | lefedett (SlottedPageLab) | – | Definíciók a fogalomtárba. |
| Heap: keresés (br + 1)/2 átlag, törlés, beszúrás | vékony | K-p3 | A [1] átlagköltsége és műveletei. |
| Vödrös hash: vödörkatalógus, h(K), túlcsordulási blokkok | lefedett (ábrák a másik ágon) | K-p13, K-p30, K-p31, P-39 | Kidolgozott példa: katalógusméret (vödörszám · mutatóméret, blokkra kerekítve), ferde eloszlás okai. |
| Ritka index, egyszintű; B*-fa, elágazási tényező fi = ⌊(b + k)/(k + p)⌋, HT = ⌈log_fi br⌉ | lefedett (SparseIndexLab, BPlusInsertLab) | K-p2, K-p21, P-38 | Kidolgozott példa: elágazás (P-38), max. rekordszám keresési időből (K-p21); a [1] 3.7–3.8. ábrája (32 beszúrása). |
| Sűrű index, invertálás, több kulcs szerinti keresés | lefedett | K-p20 | Kidolgozott példa: két kulcs, rendezetlen adatállomány → sűrű index + két ritka index. |
| Változó hosszúságú rekordok ([1] 3.4) | lefedett | – | – |
| Elsődleges/másodlagos index | hiányzik | – | Definíció a fogalomtárba. |

### 3. ER-modell ([1] 39–47.)

| Altéma | Állapot | Vizsgakérdés | Teendő |
| --- | --- | --- | --- |
| Egyed/egyedhalmaz, tulajdonság/tulajdonsághalmaz, kapcsolat/kapcsolathalmaz, -típus | vékony | P-41, K-p4 | A [1] megkülönböztetése (kapcsolat vs. kapcsolattípus; csak a típusnak van funkcionalitása). |
| Funkcionalitás (1:1, 1:N, N:M), kapcsolat fokszáma | vékony | K-p2, K-p4 | Kidolgozott példa: max. kapcsolatszám. |
| Specializáció/általánosítás, isa | lefedett, Mermaid | – | ER-ábra a [1] jelölésével. |
| Gyenge egyedhalmaz, determináló kapcsolat | lefedett | K-p6, K-p8, K-p33 | P/Q-csapdák magyarázata. |
| ER-diagram jelölése | hiányzik | K-p16 | Jelölés-ábra a [1] alapján. |

### 4. Relációs adatmodell, relációalgebra, illesztések ([1] 48–56.)

| Altéma | Állapot | Vizsgakérdés | Teendő |
| --- | --- | --- | --- |
| Domén, reláció, séma, fokszám, elemszám, attribútum kardinalitása | vékony | – | Definíciók. |
| Alapműveletek (unió, különbség, Descartes-szorzat, vetítés, kiválasztás) és származtatottak | lefedett | K-p18, K-p26, P-37 | Kidolgozott példa: θ-illesztés alapműveletekkel (vetítés nem kell); SQL `WHERE r.A = s.A` → θ-(egyen)illesztés. |
| Természetes, θ-, külső illesztés, hányados | lefedett | K-p10 | Kidolgozott példa a LEFT JOIN biztos tulajdonságára. |
| Relációalgebra zártsága, relációs teljesség | hiányzik | K-p25, K-p35 | Definíció; a P/Q-csapda („mindent le tudunk kérdezni” hamis). |

### 5. Relációs sématervezés ER-diagramból ([1] 122–124.)

| Altéma | Állapot | Vizsgakérdés | Teendő |
| --- | --- | --- | --- |
| Egyedhalmaz → séma, isa → az általános attribútumai is | vékony | P-42 | A [1] két szabálya, ábra (9.1., 9.2.). |
| Kapcsolat → séma a résztvevők kulcsaival; N:1 összevonás | lefedett (1:N, N:M) | P-42 | A [1] általános módszere és az N:1 egyszerűsítés, NULL-os idegen kulcs megjegyzése. |
| Gyenge egyed kulcsa | lefedett | K-p19 | Kidolgozott példa (7 + 9 + 5 = 21). |
| Minimális sémaszám | hiányzik | P-42, K-p23 | Kidolgozott példa. |

### 6. Normálformák, kényszerek, funkcionális függések ([1] 125–146.)

| Altéma | Állapot | Vizsgakérdés | Teendő |
| --- | --- | --- | --- |
| Redundancia, anomáliák (módosítási, beszúrási, törlési) | lefedett | K-p7 | [1] szerinti redundáns reláció definíció. |
| Adatbázis-kényszerek: értékfüggő, értékfüggetlen (tartalmazási, funkcionális, többértékű) | hiányzik | K-p33 | Definíció; „az FD mindig értékfüggetlen kényszer”. |
| Funkcionális függés; eseti és érdemi | vékony | K-p1, K-p12, K-p22, K-p28, K-p36, P-33, P-34 | Definíció; P/Q-csapdák (az eseti halmaz bővebb; FD értékek nélkül is értelmes). |
| Determináns, teljes/részleges, tranzitív függés | vékony | K-p5, K-p14 | Pontos [1]-definíciók; „részleges ⇒ tranzitív”, fordítva nem. |
| Kulcs, szuperkulcs, elsődleges kulcs, kulcsjelölt, idegen kulcs, egyszerű/összetett | vékony, részben hibás | K-p12 | Lásd Hibák. |
| Armstrong-axiómák, attribútumhalmaz lezártja, kulcskeresés | lefedett (AttributeClosureLab) | K-p13 | Kidolgozott példa a K-p13 függéshalmazára. |
| 0NF, 1NF, 2NF, 3NF (két definíció), BCNF (két definíció) | lefedett | K-p4, K-p24, K-p32, K-p37 | Elsődleges/másodlagos szóhasználat; P/Q-csapdák (csupa elsődleges attribútum ⇒ 3NF, de nem feltétlenül BCNF; egyszerű kulcsok ⇒ 2NF). |
| BCNF ⇒ nincs FD miatti redundancia | vékony | K-p4, K-p22 | A [1] tétele és indoklása. |

### 7. SQL ([1] 68–85.)

| Altéma | Állapot | Vizsgakérdés | Teendő |
| --- | --- | --- | --- |
| CREATE TABLE, kényszerek (PRIMARY KEY, UNIQUE, NOT NULL, CHECK, FOREIGN KEY), ALTER, DROP | lefedett | – | – |
| Nézetek | lefedett | – | – |
| SELECT, illesztések, GROUP BY/HAVING, alkérdések, NULL | lefedett (BookingJoinLab) | K-p10, K-p26, K-p27 | Kidolgozott példák a vizsgakérdések stílusában. |
| INSERT, UPDATE, DELETE | lefedett | – | – |
| GRANT, REVOKE | lefedett | – | – |

### 8. Lekérdezés-optimalizálás ([1] 86–102.)

| Altéma | Állapot | Vizsgakérdés | Teendő |
| --- | --- | --- | --- |
| Feldolgozás lépései, végrehajtási terv tartalma | vékony | K-p3, K-p29, P-35 | A [F] definíciója: műveletek, sorrend, algoritmusok, workflow; a katalógus nem része. |
| Katalógus: nr, br, fr, V(A, r), SC(A, r), fi, HTi, LBi | lefedett | – | – |
| Szelekció algoritmusai A1–A7 | hiányzik | K-p2 | Összefoglaló táblázat a [1] képleteivel. |
| Join: nested loop, block nested loop, index alapú, merge, hash | vékony (lásd Hibák) | K-p11, K-p15, K-p34, K-p36, P-40 | A [1] képletei; kidolgozott P/Q-k. |
| Materializáció, pipelining | vékony | K-p3 | Definíciók. |
| Ekvivalens kifejezések, heurisztikus lépések, kanonikus alak | vékony, Mermaid | K-p8, K-p18, K-p21 | A [1] 7 lépése, ábra. |
| Költségalapú optimalizálás, (2(n−1))!/(n−1)! join-sorrend | vékony | K-p5, K-p23 | Definíció és P/Q-csapda („célja a join blokkműveleteinek minimalizálása” – hamis). |

### 9. Tranzakciókezelés ([1] 163–198.)

| Altéma | Állapot | Vizsgakérdés | Teendő |
| --- | --- | --- | --- |
| ACID, ütemezés, soros/sorosítható, anomáliák | lefedett | K-p1, K-p7, K-p19 | [1]-definíciók; P/Q: sorosíthatóság ≠ fantommentesség, pattmentesség. |
| Zárak, legális ütemezés, patt, várakozási gráf, éhezés | lefedett | K-p32, P-35 | Csapda: sorosítható ütemezésben is lehet kör a várakozási gráfban. |
| Egyszerű és RLOCK/WLOCK modell, sorosítási gráf, soros ekvivalensek | vékony | K-p31 | Ábra + `SerializationGraphLab`; a [1] 173. oldali példája (8 soros ekvivalens). |
| 2PL, zárpont | lefedett | K-p17, K-p30 | P/Q: a 2PL sorosít, de nem véd lavina és rendszerhiba ellen. |
| Hierarchikus adategységek: fa protokoll, figyelmeztető protokoll | vékony (IS/IX/SIX előtérben) | K-p14 | [1]-szabályok, ábra. |
| Tranzakcióhibák, kész pont, piszkos adat, lavina, szigorú 2PL | vékony | K-p19, K-p29 | [1]-definíciók, hibafajták táblázata. |
| Rendszerhiba utáni helyreállítás: napló, redo naplózás, redo helyreállítás, ellenőrzési pont, médiahiba | vékony | K-p9, K-p17, K-p20, K-p29, K-p30, K-p34 | Lépések, ábra, `RedoRecoveryLab`, kidolgozott P/Q-k. |
| Időbélyeges tranzakciókezelés R/W modellben | vékony | – | A [1] hat esetes táblázata, `TimestampLab`, 2PL-összevetés. |
| Verziókezelés (MVCC), szigorú időbélyeges | lefedett (ábra a másik ágon) | – | Definíció a fogalomtárba. |

## Laborok

Meglévő: `SlottedPageLab`, `SparseIndexLab`, `BPlusInsertLab`, `AttributeClosureLab`, `LosslessJoinLab` (kitekintés), `BookingJoinLab`, `BlockJoinLab`, `RowLockLab` (kitekintés), `DatabasePractice`.

Új, a vizsgai haszon sorrendjében:

1. `SerializationGraphLab` – sorosítási gráf zárműveletekből (egyszerű és R/W modell), soros ekvivalensek felsorolása. K-p31 közvetlenül.
2. `RedoRecoveryLab` – redo helyreállítás a napló visszafelé olvasásával, ellenőrzési ponttal. K-p9 és a redo P/Q-k.
3. `TimestampLab` – időbélyeges R/W modell a [1] táblázatával. A 9. témakör része, eddig számolós példa nélkül.

Nem készült külön labor: attribútumlezárt/kulcskeresés (már van), BCNF/3NF felbontás (tananyaghatáron kívül), B*-fa beszúrás (van), hash-lánc (ábrák a másik ágon), 2PL-zártábla (a szerializációs labor és a meglévő `RowLockLab` lefedi).

## Ábrák

Új ábrák (SVG-forrás: `docs/abra-svg/adatbazisok/`, forrásoldal-képek: `docs/abra-forrasok/adatbazisok/`): háromrétegű modell, 7 rétegű DBMS-modell, B*-fa beszúrás (3.7–3.8.), ER-jelölés, specializáció és gyenge egyed, ER → relációs leképezés (9.1–9.2.), foglalási séma, szelekciósüllyesztés, S₁ precedenciagráfja, élrajzolási szabályok (10.2–10.4.), adategység-hierarchia (10.5.), redo protokoll idővonala.

Ellenőrzés (forrásoldal és saját ábra egymás mellett): a 2.1., 2.2., 3.7–3.8., 4.1–4.2., 4.4–4.5., 9.1–9.2., 10.2–10.5. és a 189. oldali redo-példa tartalma (csomópontok, kulcsok, élek, feliratok, nyílirányok) egyezik az eredetivel. Hozzáadott elemek: kiemelő szín és jelmagyarázat (B*-fa, redo commit), az adatfüggetlenségek jelölése a háromrétegű modellen (a felirat jelzi). Saját példák, „Saját ábra” jelöléssel: S₁ precedenciagráf, specializáció és gyenge egyed (3b.), foglalási séma, szelekciósüllyesztés.

## Koordináció

A `claude/szofttech-content-ee72bb` ág újrarajzolja a `adatbazisok-blokkos-join-pufferek`, `-idobelyeg-verziok`, `-rekordlap-tomorites`, `-hash-kosarlanc`, `-ritka-index-hasitas`, `-suru-index-mutatoi` ábrákat, és ezek `<Figure>` sorait. Ezeket a sorokat és az `assets.json` meglévő kulcsait ez az ág nem módosítja; az új kulcsok hozzáadása additív.
