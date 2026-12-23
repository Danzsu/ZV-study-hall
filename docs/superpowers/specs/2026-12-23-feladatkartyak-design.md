# Feladatmegoldás-kártyák és kártyamenü – terv

Állapot: jóváhagyva. Folytatása ennek: [Memókártyák – terv](2026-12-22-memokartyak-design.md). Ami itt nem szerepel, arra az ottani szabályok érvényesek (méret, betűhatár, mozgás, források).

## Miért

A mostani 96 kártya az elméletet ismétli. A vizsgán viszont ugyanazok a **feladattípusok** térnek vissza más számokkal és más történettel. Az új kártyák azt tanítják, miről ismered fel a típust, és hogyan oldod meg. Ez másfajta gyakorlás, ezért nem keveredik az elméleti kártyákkal.

**Nem cél:** kitölthető feladatok, pontozás, saját kártya, a két kártyafajta közös köre.

**Akkor sikertelen, ha** a kártya csak egy konkrét vizsgakérdés megoldása, és nem segít a következő, más számokkal feltett kérdésnél.

## A feladatkártya

- **Elöl:** egy helyzet egy-két mondatban, saját szavakkal („Kapsz egy keresési utat, az egyik szám hiányzik. Mi lehet az?”), alatta a gyakoriság. A „Feladatmegoldás” felirat mutatja, melyik fajta.
- **Hátul** mindig ebben a sorrendben: **Miből látszik**, **Módszer**, **Csapda**. Ahol van értelme, a Módszer után **Példa** vagy **Költség** jön.
- Vizsgakérdés szövege és számai nem kerülnek kártyára.
- A kártyán látható szám azt mutatja, a kilenc sorból hányban volt ilyen típusú kérdés.

Minta:

> **Elöl:** A feladat NP-teljes problémára hasonlít, de a korlát rögzített szám: „legfeljebb 5 tárgy”, „100 csúcsú klikk”. P-ben van?
>
> **Miből látszik:** a kérdésben konkrét szám áll ott, ahol az ismert problémában a bemenet része, k szerepel.
> **Módszer:** a rögzített méretű részhalmazokból csak polinom sok van (5 tárgynál $O(n^5)$), mindet végig lehet próbálni. Tehát P-ben van, így NP-ben is.
> **Csapda:** a hatalmas konstans is konstans. Ha viszont a korlát az n-től függ (például „legfeljebb öt csúcs kivételével mind”), a feladat nehéz maradhat.

## A menü

A kiválasztott változat: [kattintható minta](https://claude.ai/artifact/HcREpsEbk8Eq3vmvWVRKZc). A színek, keretek, gombok és mozgás onnan jönnek, a kódja eldobható.

- Paklira kattintva nyílik. Két kérdés van rajta: **Elmélet vagy Feladatmegoldás**, és **10, 15 vagy 20 kártya**. A „Kezdés” indítja a kört.
- A kijelölt csempe kiemelkedik, arany keretet és zöld pipát kap, a másik elhalványul. Lenyomáskor mindkettő besüllyed, mint a többi gomb.
- Mindkét csempén látszik, hány kártya megy már az adott fajtából.
- Az utolsó választást az oldal megjegyzi, így legközelebb elég a „Kezdés” vagy az Enter. Első alkalommal: Elmélet, 15 kártya.
- Bezárható a kereszttel, Esc-kel és a menü mellé kattintva. Billentyűzetről végig kezelhető.
- A tárgyoldalról nyitott `/<tárgy>/memokartyak/` oldalon a menü azonnal nyitva van. Bezárva a tárgy oldalára visz vissza.
- Amelyik tárgynak még nincsenek feladatkártyái, ott a második csempe nem választható, és „Készül” áll rajta.

## A kör

- A választott fajtából és darabszámból áll össze, a mostani sorrend szerint (először a „még nem”, aztán az újak gyakoriság szerint). A kevert pakli a négy tárgy azonos fajtájú kártyáit keveri.
- A „Következő kör” ugyanazokkal a beállításokkal indul. Az eredményoldalon a menü újra megnyitható.
- A két fajta haladása külön számolódik. A már elmentett elméleti haladás megmarad.

## Kezdőlap és pakliválasztó

- A kezdőlap nagy dobozában a bevezető szöveg alatt **Memókártyák** gomb visz a `/memokartyak/` oldalra.
- A pakliválasztón a kártyaszám a cím alá kerül („22 elmélet, 20 feladat”), így nem csúszik össze a címmel. A háttér csillagai kikerülik a szöveget, az „Algel + BSZ2” egy sorban marad. A „legfeljebb 18 kártya” mondat megszűnik.

## A 87 kártya

Alapja a 2022–2026-os kilenc sor (nyolc éles és a 2026. januári próbavizsga).

### Algel + BSZ2 (27)

Zárójelben: hány sorban volt ilyen kérdés.

1. Keresési út hiányzó számmal: melyik intervallumban lehet? (4)
2. Keresőfa a beszúrási sorrendből vagy bejárásból: mi biztos? (5)
3. Nyílt címzésű hash visszafejtése: ki lehetett az első vagy az utolsó? (2)
4. Összefésüléses rendezés: hány összehasonlítás? (4)
5. Radix: hány menet, hány láda, ki mikor előz meg kit? (2)
6. Belefér-e $O(n)$-be vagy $O(\log n)$-be? Melyik eljárás vagy adatszerkezet tudja? (4)
7. Több függvény nagyságrendje: a domináns tag kiválasztása. (5)
8. Mit állít és mit nem állít az $O$? Lépésszám pszeudokódból. (3)
9. BFS-fa: milyen további él lehet a gráfban? (3)
10. DFS-számokból éltípus és lehetséges szomszédok. (3)
11. Kruskal ismeretlen élsúllyal: mikor kerül be biztosan egy él, és hány fa jöhet ki? (4)
12. „A lehető legolcsóbban kössük össze”: feszítőfa vagy sem, és mi változik negatív éleknél? (2)
13. BFS, Dijkstra, Bellman–Ford vagy egyik sem? (3)
14. Út kötelező megállóval vagy több lehetséges céllal: hogyan alakítsd át a gráfot? (3)
15. Képletekkel leírt gráftulajdonság: melyik gráfosztály ez? (6)
16. DP: kezdőértékek, és melyik cella a válasz? (4)
17. DP: melyik rekurzió helyes? Összeg, maximum vagy +1? (6)
18. DP: mit jelent a tömb, és mi a következő értéke? (3)
19. Leszámlálás kötött elemekkel. (4)
20. Leszámlálás gráfban: párosítás, Hamilton-út, háromszög, kör. (5)
21. NP-teljesnek látszik, de rögzített a korlát. (4)
22. P-beli vagy NP-teljes probléma álruhában. (4)
23. Karp-redukció két konkrét probléma között: melyik irány igaz? (6)
24. Karp-redukció X, Y, Z betűkkel: mi következik biztosan? (3)
25. Bináris keresés: hányadik összehasonlításra találja meg? (1)
26. Rendezett tömb, egy elem megváltozott: melyik rendezés segít? (1)
27. Topologikus sorrend felismerése. (1)

### Adatbázisok (20)

Zárójelben: hány sorban volt ilyen kérdés.

1. Hash-keresés átlagos költsége és a vödrök száma (5)
2. Ritka index: blokkműveletek száma és visszafelé a kulcs mérete (2)
3. B*-fa: elágazás, magasság és legkisebb szintszám (7)
4. Mit befolyásol a keresési kulcs mérete, és mit nem? (3)
5. Keresés index nélkül: lineáris vagy bináris keresés és a találatok beolvasása (2)
6. Nested loop legrosszabb költsége, és melyik legyen a külső tábla? (2)
7. Blokkos nested loop: mikor nem számít az index? (3)
8. Természetes illesztés: hány sor lehet az eredményben? (4)
9. Kapcsolat számossága: legfeljebb hány párosítás? (4)
10. ER-ábra: mi hibás, mi hiányzik, mi fölösleges? (5)
11. ER-ábrából táblák: hova kerül a kulcs, gyenge egyednél is? (6)
12. Hármas kapcsolat vagy több kettős? (3)
13. Függ vagy csak függhet? Mit árul el egyetlen tábla tartalma? (4)
14. Függés levezetése lezárttal (2)
15. Legmagasabb és legalacsonyabb normálforma másodlagos attribútum nélkül (4)
16. Van-e redundancia, ha a bal oldal kulcs? (5)
17. Mit tud a relációalgebra és mit csak az SQL? (6)
18. LEFT JOIN és DISTINCT: mi lesz pontosan az eredmény? (5)
19. Végrehajtási terv és heurisztika: melyik lépés nem helyes? (4)
20. Zárolás, fa protokoll, időbélyeg: mitől véd, és mitől nem? (7)

### Szoftvertechnikák (20)

Zárójelben: hány sorban volt ilyen kérdés.

1. Minta leírásból: Strategy vagy Observer? (6)
2. Minta leírásból: Proxy vagy Adapter? (8)
3. Minta leírásból: Abstract Factory vagy Factory Method? (5)
4. Minta leírásból: Memento (5)
5. Minta leírásból: Composite (5)
6. Minta felismerése kódból (4)
7. Szereplők a mintában: ki kit ismer? (7)
8. Esemény négy sora: melyik sor hova kerül? (9)
9. Property: mi igaz rá, és mikor csak olvasható? (9)
10. Attribútum, delegate vagy tulajdonság: melyik mire való? (8)
11. .NET igaz–hamis: JIT, IL, szerelvény, szemétgyűjtés (9)
12. Auto- vagy ManualResetEvent: hány szál indul tovább? (8)
13. Előtér- és háttérszál, `Join`: mikor ér véget a program? (7)
14. Hiányzik-e a `lock`, és hova kerüljön? (7)
15. Statikus vagy példányszintű zárobjektum? (7)
16. Két különböző zárobjektum és a fölösleges `lock` (5)
17. Melyik művelet igényel kölcsönös kizárást? (5)
18. Dokumentum–Nézet: igaz–hamis állítások és a hiányzó hívás (9)
19. Csővezeték: ki vezérel, melyik szűrő aktív? (7)
20. Rétegek: ki kit hívhat, és mit nyerünk vele? (3)

### Szoftvertechnológia (20)

Zárójelben: hány sorban volt ilyen kérdés.

1. Olvasd el a kérdés irányát: IGAZ, HAMIS, HIBÁS, NEM (6)
2. Túlzó szavak: „minden”, „csak”, „kötelező”, „nullára” (8)
3. „Agilisben ez nem kell” (8)
4. Mi utal agilis működésre, és mi nem dönt el semmit? (7)
5. Szekvenciális vagy iteratív fejlesztés? (6)
6. Funkcionális vagy nemfunkcionális követelmény? (7)
7. Jó követelmény-e, és mit jelent a „kell”, a „kellene” és a „lehet”? (2)
8. Esettanulmány: igaz, hamis vagy nem dönthető el? (2)
9. CMMI-folyamat és érettségi szint párosítása (7)
10. Mit jelent a 2-es és mit a 3-as szint a cégnél? (7)
11. CMMI vagy SPICE: lépcsős, folytonos, hány szint? (6)
12. Melyik szabvány miről szól: cég, termék vagy folyamat? (7)
13. ISO 9001-állítások (5)
14. Fekete vagy fehér doboz? (8)
15. Statikus vagy dinamikus tesztelés? (7)
16. Minőség: állítások a mérésről és a tesztelésről (6)
17. Kockázatkezelés: mit lehet elérni vele? (8)
18. UML és tervezés: mi kötelező, és mi nem? (6)
19. UML-ábrából állítás: két tagmondat és a következtetés (2)
20. Utasítás- és döntéslefedettség kiszámolása (1)

Néhány vizsgamegoldás ellentmond a jegyzetnek (például a „legalacsonyabb normálforma” egyik 2023-as válasza). Ilyen állítás csak akkor kerül kártyára, ha a jegyzet alapján ellenőrizhető.

## Megoldási lehetőségek

**A menü alakja.** Három változat készült: A – ablak két csempével, B – a pakli kettéválik, C – játékmenü nyíllal. Az **A** lett kiválasztva: egyszerre látszik mindkét döntés, és a gombjai illenek az oldalhoz.

**A kártyák helye.**

1. **Külön fájl tárgyanként, `_feladatkartyak.mdx` (ezt javaslom).** A két fajta nem keveredhet össze véletlenül, és a fájl megléte dönti el, választható-e a csempe, ahogy ma a paklinál.
2. **Egy közös fájl, kártyánként megadott fajtával.** Kevesebb fájl, de egy elfelejtett jelölés rossz körbe tenné a kártyát, a fájl pedig kétszer akkora lenne.

## Felépítés

| Hely | Feladat |
| --- | --- |
| `src/content/<tárgy>/_feladatkartyak.mdx` | A tárgy feladatkártyái, ugyanazzal a `Card` elemmel |
| `src/components/CardMenu.astro` | A felugró menü (`<dialog>`) |
| `src/scripts/cards/menu.ts` | A menü viselkedése és az utolsó választás megjegyzése |
| `src/lib/card-round.ts` | A kör mérete paraméter lesz a mostani állandó 18 helyett |
| `src/components/CardGame.astro`, `src/scripts/cards/game.ts` | A pakli fajtánként külön sablont kap, a kör a menü választásából indul |
| `src/pages/index.astro` | A kezdőlapi gomb |

A feladatkártya mentési kulcsa eltér az elméletiétől, a meglévő kulcsok nem változnak. A README leírása vele együtt frissül.

## Ellenőrzés

- `node --test`: a kör mérete 10, 15 és 20 kártyánál; kevesebb kártya, mint a kért darab; a két fajta nem keveredik; a régi mentés érvényes marad; a sérült mentett választás az alapértékre esik vissza.
- Böngészőben a menü és minden új kártya az előző terv hat méretében, világosban és sötétben. Végigjátszott kör egérrel, érintéssel és billentyűvel, csökkentett mozgással is.
- A módszereket egy friss szem is ellenőrzi a jegyzet és a kilenc sor megoldásai mellett.

## Ütemezés

Minden lépés külön PR.

1. Menü, kezdőlapi gomb, pakliválasztó javításai, Algel + BSZ2 24 kártyája.
2. Adatbázisok.
3. Szoftvertechnikák, Szoftvertechnológia és három további Algel-kártya.
