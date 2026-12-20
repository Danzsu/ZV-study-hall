# Ábrajegyzék – Szoftvertechnológia

A Szoftvertechnológia témaköreinek 185 ábrája és forrásaik. Az ábrák elkészültek: PNG-ként a `public/media/`, SVG-forrásként az [`abra-svg/szoftvertechnologia/`](abra-svg/szoftvertechnologia/) mappában vannak, `<assetId>` néven, a jegyzet `<Figure>` elemmel hivatkozik rájuk. A feladatbank és a mélyítő jegyzet korábbi ábrái nem szerepelnek itt, de közülük az újrarajzolt tíznek (atlasz-09, -12, -15, -20, -23, mélyítő-29, -30, -33, -34, -36) az SVG-je is ugyanebben a mappában van.

A 2026. december 20-i forrásösszevetés után újrarajzoltuk a feladatbank és a mélyítő jegyzet kifogásolt ábráit (atlasz-09–20, -22, -23, mélyítő-25, -26, -29, -33, -36), valamint a `teszteles-17` és az `uml-viselkedes-13` ábrát. Négy új ábra is készült: `uml-24` (a használatieset-diagram jelölései), `uml-viselkedes-33` (a szekvenciadiagram alapelemei), `melyito-35b` (hibák fázis szerint) és a visszakerült `szoftvertechnologia-state` (a Foglalás állapotgépe). Az összevetés oldala a `tools/source-compare-szoftvertechnologia/`, a hozzá tartozó új diaképek is az `abra-forrasok/szoftvertechnologia/` mappában vannak.

Egy második átnézési körben a forrástól még eltérő ábrákat rajzoltuk újra: a `melyito-35b` mozaikját a dia pixeleiből mért arányokkal, a `melyito-26` kockázati diagramját a dia P1–P4 színezésével, a `melyito-28` ábrát a diák ikonos stílusában, a `teszteles-17` gráfot összefutási csomópontokkal (12 csomópont, 14 él), az `adatbazisok-rekordlap-tomorites` ábrát a jegyzet 3.1–3.2. ábrájával kiegészítve. Az `adatbazisok-blokkos-join-pufferek` ábrából a lap M = 12 pufferes példája külön ábrába (`adatbazisok-blokkos-join-tobbpuffer`) került, a feladatbank 21. és a mélyítő 38. Mermaid-diagramja helyett pedig PNG ábra szerepel (`atlasz-21-kiertekeles`, `melyito-38-visszaallitas`). Az összevetés a [`tools/source-compare-szoftvertechnologia/`](../tools/source-compare-szoftvertechnologia/) oldalon `?kor=3` paraméterrel nézhető meg.

A harmadik körben a `teszteles-17` gráfja a p.809 dia elrendezését kapta (középső gerinc, oldalra kiágazó ágak, a korai kilépések külső sávban), az `atlasz-19` a p.467 és p.454 dia partíció-, fork- és join-jelölését, és új ábra lett a `melyito-39-devops-hurok` (a p.38 dia DevOps-hurka). Az aktivitásdiagramok (`atlasz-19`, `uml-abratar-24`, `uml-viselkedes-28`) vezérlési folyamai folytonos vonalak nyitott nyílheggyel, az UML jelölése szerint.

Az első oszlop az egykori helyfoglaló címe; az ábra assetId-je ebből képzett (`szoftvertechnologia-<témakör>-<sorszám>-<a cím első szavai>`). A „saját példa” jelölésű soroknak nincs forrásábrája: ezek az ábrák a jegyzet szövege alapján készültek.

A hivatkozott dia- és könyvoldalak képernyőképei az [`abra-forrasok/szoftvertechnologia/`](abra-forrasok/szoftvertechnologia/) mappában vannak, `<forrás>-p<oldal>.png` néven. A forrásrövidítések:

- `softeng01` … `softeng15`: a BME MIT SOFTENG 01–15 diasorai (2026, a 10. és 15. 2025), a jegyzetváltozat nélküli PDF-ek;
- `gyak-teszt`: teszttervezési technikák gyakorlat; `gyak-uml`: UML-modellezés gyakorlat (osztály- és komponensdiagram); `peldatar`: UML-modellezési példatár (2026. október 28.);
- `sz2024`: a 2024-es összefűzött diasor (`Szoftech_2024_merged.pdf`), benne az életciklus-, agilis, projektmenedzsment-, metrika- és modellezésinyelv-diasorok;
- `tarczali`: Tarczali Tünde: UML diagramok a gyakorlatban.

Az oldalszám mindig a PDF oldalszáma.

## 01 A szoftverfejlesztési folyamat és modelljei (`folyamatmodellek`)

| Ábra helye (a Callout címe) | Mit mutat | Forrásábra | Javasolt technika |
| --- | --- | --- | --- |
| a hardver kádgörbéje és a szoftver meghibásodási görbéje | hardver: korai hibák, állandó szakasz, kopás; szoftver: változtatásonként kiugró hibaráta | `sz2024-p660.png` (2024-es diasor, életciklus-modellek, 8. dia) | egységes SVG |
| a szoftverfejlesztés tipikus lépései (DevOps-hurok) | plan, code, build, test, release, deploy, operate, measure fekvő nyolcas hurokban | `softeng01-p16.png` (SOFTENG 01, 17. dia) | egységes SVG |
| egy funkció útja az issue-tól az éles környezetig | fejlesztő → verziókezelő → CI → felülvizsgáló → rendszer- és E2E teszt → éles környezet → felügyelet, visszacsatolással | `softeng02-p51.png` (SOFTENG 02, 51. dia) | Mermaid |
| a vízesésmodell fázisai és kimenetei | hat lépcsőzetes fázis kimenetekkel, lefelé haladó és visszacsatoló nyilak | `sz2024-p668.png` (2024-es diasor, életciklus-modellek, 16. dia) | egységes SVG |
| a hibák költsége a felfedezés fázisa szerint | NIST-féle kárszorzók (1×–100×) és IBM-féle javítási költség (1, 6,5, 15, 100) két oszlopdiagramon | `sz2024-p671.png` (2024-es diasor, életciklus-modellek, 19. dia) | egységes SVG |
| a V-modell szintpárjai | bal szár tervezés, jobb szár ellenőrzés, vízszintes tesztterv-nyilak a szintpárok között | `sz2024-p676.png` (2024-es diasor, életciklus-modellek, 24. dia) | egységes SVG |
| az evolúciós fejlesztés párhuzamos tevékenységei | körvonalas leírásból párhuzamos specifikáció, fejlesztés, validáció, kezdeti–köztes–végleges változat | saját példa | Mermaid |
| a prototípus-készítés folyamata | célok, funkcionalitás, fejlesztés, kiértékelés és a négy kimenet | saját példa | Mermaid |
| a komponensalapú fejlesztés lépései | hat lépés a specifikációtól a validációig, komponenstárral | saját példa | Mermaid |
| az inkrementális szállítás folyamata | követelmények körvonalazása, inkrementumokhoz rendelés, architektúra, majd fejlesztés–validálás–integrálás ciklus | saját példa | Mermaid |
| iteráció és inkrementum összevetése | felül bővülő inkrementumok (keresés, foglalás, lemondás), alul ugyanazon képernyő finomodó változatai | saját példa | egységes SVG |
| a spirálmodell négy szektora | négy negyed (célok, kockázat, fejlesztés, tervezés) és kifelé tekeredő spirál prototípus-címkékkel | saját példa | egységes SVG |
| a RUP fázisai és munkafolyamatai (púpdiagram) | négy fázis iterációkkal vízszintesen, kilenc munkafolyamat ráfordítás-púpokkal függőlegesen, mérföldkövek | saját példa | egységes SVG |
| az XP kiadási ciklusa | story-kiválasztás, feladatokra bontás, kiadástervezés, fejlesztés-integráció-teszt, kiadás, értékelés körben | saját példa | Mermaid |
| a TDD ciklusa | teszt írása (piros), kód írása (zöld), refaktorálás körben | `softeng02-p33.png` (SOFTENG 02, 33. dia) | egységes SVG |
| a Scrum eseményei | négynegyedes kör: Sprint Planning, Daily Scrum, Sprint Review, Sprint Retrospective, mellette backlog-finomítás | `sz2024-p720.png` (2024-es diasor, agilis módszerek, 23. dia) | egységes SVG |
| a Scrum folyamata a Product Backlogtól a kiadásig | Product Backlog → Sprint Planning → sprint napi ciklussal → Sprint Review → telepítés és „kész?” döntések | `sz2024-p721.png` (2024-es diasor, agilis módszerek, 24. dia) | Mermaid |
| burndown és burn-up diagram összevetése | ugyanaz a sprint (16, 12, 15, 8, 0) burndownként és burn-upként, terjedelemugrással; a forrásdia „burn-up” példája valójában fordított tengelyű burndown | `sz2024-p724.png` (2024-es diasor, agilis módszerek, 27. dia) | egységes SVG |
| Kanban-tábla WIP-limitekkel és swimlane-ekkel | öt oszlop WIP-limitekkel, két sáv, megtelt tesztoszlop és blokkolt kártya | `sz2024-p706.png` (2024-es diasor, agilis módszerek, 9. dia) | egységes SVG |

## 02 Követelménykezelés és specifikáció (`kovetelmenyek`)

| Ábra helye (a Callout címe) | Mit mutat | Forrásábra | Javasolt technika |
| --- | --- | --- | --- |
| A hinta-karikatúra | Ugyanaz a hinta a megrendelő, elemző, tervező, programozó, üzemeltető szemével, és amire valójában szükség volt | `softeng04-p5.png` (SOFTENG 04, 5. dia) | képgenerálás |
| A követelmények forrásai | A „Követelmény” csomópontba mutató források: érintettek, korábbi rendszer, kényszerek, egyéb | `softeng04-p15.png` (SOFTENG 04, 15. dia) | egységes SVG |
| Rendszer, kontextus és hatókör | Egymásba ágyazott ellipszisek: rendszer, hatókör, kontextus, alkalmazási terület, a világ többi része; rendszer- és kontextushatár | `softeng04-p16.png` (SOFTENG 04, 16. dia) | egységes SVG |
| A követelmények hierarchiája | Érintetti követelmény → rendszerkövetelmények → hardver- és szoftverkövetelmény fastruktúra | `softeng04-p34.png` (SOFTENG 04, 34. dia) | Mermaid |
| A követelménykezelés tevékenységei | Feltárás, dokumentálás, validáció és egyeztetés, menedzsment iteratív köre | `softeng04-p19.png` (SOFTENG 04, 19. dia) | Mermaid |
| A feltárás és elemzés spirálja | Sommerville spirálja: felderítés, osztályozás és szervezés, priorizálás és egyeztetés, dokumentálás | saját példa | egységes SVG |
| Kockázatalapú priorizálási mátrix | 3×3 rács: érintett szerinti fontosság × kimaradás hatása, kritikus és nem kritikus sarok | `softeng04-p20.png` (SOFTENG 04, 20. dia) | egységes SVG |
| Üzletifolyamat-leltár | TicketFirst négy üzleti folyamata a rendszerhatáron belül, körülötte a szereplők és a Partner-nyilvántartó rendszer | `tarczali-p21.png` (Tarczali, 4.2. ábra, 21. o.) | egységes SVG |
| Az ISO/IEC/IEEE 29148 szerinti dokumentumszerkezet | A rendszerkövetelmény-specifikáció fejezetvázlata (bevezetés, hivatkozások, 13 követelmény-alpont, ellenőrzés, függelékek) | `softeng04-p26.png` (SOFTENG 04, 26. dia) | egységes SVG |
| A hibajavítás költsége az életciklus során | Fázisok szerint meredeken növő hibajavítási költség görbéje | `softeng04-p50.png` (SOFTENG 04, 50. dia) | egységes SVG |
| A felülvizsgálat folyamata | Tervezés, indítás, előkészítés, megbeszélés, átdolgozás, követés lépéssora | `softeng04-p53.png` (SOFTENG 04, 53. dia) | Mermaid |
| Fázisonként talált javítások | NASA-adatok: fázisonként talált és halmozott javítások oszlopdiagramja | `softeng04-p55.png` (SOFTENG 04, 55. dia) | egységes SVG |
| A követelményváltozás kezelésének folyamata | Problémaelemzés és változásspecifikáció → változáselemzés és költségbecslés → megvalósítás, visszacsatolással | saját példa | Mermaid |
| Előre és hátrafelé irányú követhetőség | Követelmény (R3.1, R3.2) – kód (switch) – teszt (TC101) oszlopok, előre és hátra nyíllal, követelmény nélküli kódrészlettel | `softeng04-p33.png` (SOFTENG 04, 33. dia) | egységes SVG |

## 03 Architekturális és részletes tervezés (`tervezes`)

| Ábra helye (a Callout címe) | Mit mutat | Forrásábra | Javasolt technika |
| --- | --- | --- | --- |
| A tervezési folyamat szintjei az ÚPR példáján | Követelmény → Rendszerterv → Architektúra → Komponens lépcső; architektúralap (Web UI, Felhasználókezelő, Adatbázis, Üzenetsor, Dokumentumtár) és a Felhasználókezelő modul két nyújtott interfésze | `softeng05-p8.png` (SOFTENG 05, 8. dia) | egységes SVG |
| Absztrakciós szintek a fejlesztés során | Üzleti követelmény, Rendszerterv, Architektúra, Részletes modulterv, Programkód lépcső; azonos szint = csak átfordítás | `softeng05-p16.png` (SOFTENG 05, 16. dia) | egységes SVG |
| A kohézió és a csatolás négy kombinációja | 2×2 rács (kohézió × csatolás): rosszul megválasztott határok, isteni objektum, romboló szétcsatolás, ideális | `softeng05-p20.png` (SOFTENG 05, 20. dia) | egységes SVG |
| A 4+1 nézetmodell | Logikai, folyamat-, fejlesztési, fizikai nézet + forgatókönyvek középen, nézetenként a tipikus UML-ábra | saját példa | Mermaid / egységes SVG |
| A TicketFirst rendszer kontextusdiagramja | TicketFirst rendszer, BestParts rendszer és a szereplők (Személyzet, Partner szervezőiroda, Néző/Vásárló, Bónuszpartner) | `tarczali-p67.png` (Tarczali, 9.1. ábra, 67. o.) | egységes SVG |
| Egyenrangú komponensek összekötése nyújtott és igényelt interfésszel | Montázsösszekötő gömbcsukló-jelöléssel («call»), alatta delegáló összekötők («delegate») egy komponens és része között | `tarczali-p80.png` (Tarczali, 10.8–10.9. ábra, 80. o.) | egységes SVG |
| Termékek elhelyezése egy csomóponton | «device» Szerver → «executionEnvironment» Alkalmazásszerver → «artifact» Személyiakta, kétféle jelöléssel | `tarczali-p83.png` (Tarczali, 10.13. ábra, 83. o.) | egységes SVG |
| A kliens–szerver rendszerek alapelemei | Kliensek (mobil, webes frontend, vastagkliens), hálózat, szerveroldal (web-, alkalmazáskiszolgáló, adatbázis, fájltár), megjelenítés/üzleti logika/adat sávok | `softeng05-p23.png` (SOFTENG 05, 23. dia) | egységes SVG |
| Tároló, kliens–szerver és rétegzett szerkezet egymás mellett | Három mini-ábra: közös adattár körüli alrendszerek; kliensek → szerverek; egymásra rakott rétegek lefelé mutató függőséggel | saját példa | egységes SVG |
| Csővezeték és szűrők | Négy szűrő (beolvasás, ellenőrzés, átalakítás, kiírás) csövekkel összekötve | saját példa | Mermaid |
| Monolit és mikroszolgáltatás-architektúra | Egy alkalmazás közös adatbázissal vs. négy szolgáltatás saját adatbázisokkal közös felület mögött | `softeng05-p29.png` (SOFTENG 05, 29. dia) | egységes SVG |
| Oldalra skálázás terheléselosztóval | Kliensek → terheléselosztó → több webkiszolgáló → adatbázis, „állapot tárolása?” jelöléssel | `softeng05-p26.png` (SOFTENG 05, 26. dia) | Mermaid / egységes SVG |
| Hibatűrés replikált adatbázissal | Kliensek → webkiszolgáló → elsődleges adatbázis, replikáció a másodlagosra, átállás | `softeng05-p28.png` (SOFTENG 05, 28. dia) | Mermaid / egységes SVG |
| Pastebin-szerű szolgáltatás architektúrája | Kliens, DNS, CDN, terheléselosztó, webkiszolgálók, Write/Read API, Analytics, gyorsítótár, író főadatbázis, olvasó replikák, objektumtár | `softeng05-p31.png` (SOFTENG 05, 31. dia) | egységes SVG |
| A modern kódátvizsgálás folyamata | Megváltozott kód → 6 lépés (előkészítés, bírálók kiválasztása, értesítés, kódellenőrzés, interakció, döntés) → átdolgozás / elutasítás / elfogadás, visszacsatolással | `softeng06-p26.png` (SOFTENG 06, 26. dia) | Mermaid / egységes SVG |
| A minőségbiztosító lépések a fejlesztési munkafolyamatban | Fejlesztő (kódolási szabályok, statikus analízis), verziókezelő, felülvizsgáló, CI-kiszolgáló, tesztek, éles környezet, felügyelet | `softeng06-p4.png` (SOFTENG 06, 4. dia) | egységes SVG |
| Hibaminta keresése az absztrakt szintaxisfában | Két String `==` összehasonlítása kódként és AST-ként (BinaryOperation, két VariableReference) | `softeng06-p34.png` (SOFTENG 06, 34. dia) | Mermaid / egységes SVG |

## 04 UML-ábratár: elemek és jelölések (`uml-abratar`)

| Ábra helye (a Callout címe) | Mit mutat | Forrásábra | Javasolt technika |
| --- | --- | --- | --- |
| Egy modell, két diagram | A modellelemek listája és két részleges nézet ugyanarról a modellről | `softeng09-p19.png` (SOFTENG 09, 19. dia) | egységes SVG |
| Az UML diagramfajták fája | Szerkezeti és viselkedési ág, benne az interakciós csoport | `softeng09-p20.png` (SOFTENG 09, 20. dia) | Mermaid |
| Minden vonalvég egy lapon | A hét osztálykapcsolat, a use case- és az interakciós nyilak vonaltípusa, végjele, iránya | `gyak-uml-p4.png` (UML gyakorlat, 4. dia); `softeng11-p11.png`, `softeng11-p30.png`, `softeng11-p44.png` (SOFTENG 11) | egységes SVG |
| A használatieset-diagram elemei | Rendszerhatár, elsődleges és másodlagos szereplő, esetek | `softeng10-p11.png`, `softeng10-p12.png` (SOFTENG 10, 11–12. dia) | egységes SVG |
| Engedett és tiltott use case-kapcsolatok | Kapcsolatfajták és elemtípusok táblázata, áthúzott tiltott minták | `softeng10-p16.png` (SOFTENG 10, 16. dia) | egységes SVG |
| Az include és az extend iránya | «include» az alapesetből, «extend» a kiterjesztőből, kiterjesztési pont és feltétel | `softeng10-p13.png`, `softeng10-p15.png` (SOFTENG 10); `peldatar-p9.png` (Példatár, 9. o.) | egységes SVG |
| Az osztály anatómiája | Három rekesz, attribútum- és műveletszintaxis részei | `softeng11-p27.png`, `softeng11-p50.png`, `softeng11-p55.png` (SOFTENG 11) | egységes SVG |
| Az interfész két jelölése | «interface» doboz realizációval és «use»-zal, illetve nyalóka-foglalat | `softeng11-p13.png`, `softeng11-p52.png` (SOFTENG 11); `tarczali-p47.png` (Tarczali, 6.14) | egységes SVG |
| Holdjáró osztály- és példánymodellje | Osztálydiagram és a neki megfelelő példánymodell slotokkal és linkekkel | `softeng11-p37.png` (SOFTENG 11, 37. dia); `gyak-uml-p9.png` (UML gyakorlat, 9. dia) | egységes SVG |
| Multiplicitás olvasása az Ügyfél–Rendelés–Termék láncon | Melyik végen álló szám melyik osztály egy példányára vonatkozik | `softeng11-p31.png` (SOFTENG 11, 31. dia) | egységes SVG |
| A navigálhatóság öt változata | Nyíl, x és jelöletlen végek kombinációi olvasattal | `softeng11-p46.png` (SOFTENG 11, 46. dia); `tarczali-p45.png` (Tarczali, 6.11) | egységes SVG |
| Megosztott aggregáció és kompozíció | Üres és teli rombusz az egész oldalán, élettartam-szabály | `softeng11-p44.png` (SOFTENG 11, 44. dia); `tarczali-p40.png` (Tarczali) | egységes SVG |
| Általánosítás és általánosításhalmaz | Ügyfél–VIP ügyfél felüldefiniálással; {complete, disjoint} halmaz | `softeng11-p29.png`, `softeng11-p30.png` (SOFTENG 11); `tarczali-p43.png` (Tarczali) | egységes SVG |
| Függőség komponensek között | Sima függőség, majd ugyanez nyalóka-foglalat interfésszel | `softeng12-p8.png`, `softeng12-p9.png` (SOFTENG 12, 8–9. dia) | egységes SVG |
| A szekvenciadiagram üzenetfajtái | Szinkron, válasz, létrehozó, törlő, talált és elveszett üzenet, aktivációs sáv | `softeng15-p9.png`, `softeng15-p11.png` (SOFTENG 15, 9. és 11. dia) | Mermaid / egységes SVG |
| Alt, opt és loop fragmentum egy ábrán | Operátorfülek, őrfeltételek, operandus-elválasztók | `softeng15-p13.png`, `softeng15-p15.png` (SOFTENG 15); `tarczali-p91.png` (Tarczali, 11.7) | Mermaid |
| Kommunikációs diagram hierarchikus számozással | Monster–Pacman–Field példa 1–4.1.1.1 sorszámokkal | `softeng15-p18.png` (SOFTENG 15, 18. dia); `peldatar-p57.png` (Példatár, 57. o.) | egységes SVG |
| Állapot és átmenet elemei | Trigger [őr] / effekt címke részei, entry/do/exit rekesz | `softeng14-p8.png`, `softeng14-p9.png`, `softeng14-p24.png` (SOFTENG 14) | Mermaid |
| Pszeudoállapotok egy összetett állapoton | Kezdő, vég, választás, H, H*, belépési és kilépési pont | `softeng14-p23.png` (SOFTENG 14, 23. dia); `tarczali-p59.png`, `tarczali-p63.png` (Tarczali) | egységes SVG |
| OR- és AND-finomítás a GPS-óra kijelzőjén | Hierarchikus és ortogonális régiók kezdőállapotokkal | `softeng14-p17.png` (SOFTENG 14, 17. dia) | Mermaid |
| Exit és entry sorrend összetett átmenetnél | S1 → T1 átmenet és a számozott végrehajtási sorrend | `softeng14-p33.png` (SOFTENG 14, 33. dia) | egységes SVG |
| Az aktivitásdiagram vezérlési elemei | Kezdő- és végcsomópontok, döntés, egyesítés, fork, join, hívó akció | `softeng13-p11.png`, `softeng13-p13.png`, `softeng13-p16.png`, `softeng13-p18.png` (SOFTENG 13) | Mermaid / egységes SVG |
| Objektumfolyam pinekkel és a token megosztása | Be- és kimeneti pinek, versengő fogyasztók, megosztás forkkal | `softeng13-p20.png`, `softeng13-p22.png` (SOFTENG 13, 20. és 22. dia) | egységes SVG |
| Partíciók, jelküldés, eseményfogadás és időesemény | Sávok, jelküldés és -fogadás ötszöge, homokóra, hívó akció | `softeng13-p25.png`, `softeng13-p26.png` (SOFTENG 13, 25–26. dia) | egységes SVG |
| Döntés join-nal, a tipikus holtpont | Hibás döntés–join minta és a javított, egyesítéses változat | `softeng13-p52.png` (SOFTENG 13, 52. dia) | Mermaid |

## 05 Objektumorientált modellezés: használati eset és osztálymodell (`uml`)

| Ábra helye (a Callout címe) | Mit mutat | Forrásábra | Javasolt technika |
| --- | --- | --- | --- |
| modellezési stílusok a vázlattól a formális modellig | Négy állomás növekvő precizitással (ötletelés, illusztráció, részletes specifikáció, formális modell) | `softeng09-p10.png` (SOFTENG 09, 10. dia) | egységes SVG |
| metaszintek az UML-ben | M2 metamodell, M1 modell, M0 szemantikai tartomány sávok, instanceOf és interpretation nyilak | `sz2024-p586.png` (Szoftech 2024 merged, 586. oldal) | egységes SVG |
| modell és diagram viszonya | Modellfa (Person, Address, Country) és két diagram, amely a modell egy-egy részét mutatja | `softeng09-p19.png` (SOFTENG 09, 19. dia) | egységes SVG |
| az UML diagramtípusainak hierarchiája | A 14 diagramtípus fája szerkezeti és viselkedési ágra bontva, interakciós alcsoporttal | `softeng09-p20.png` (SOFTENG 09, 20. dia) | Mermaid |
| az objektumorientált tervezés lépései és modelljei | Öt visszacsatolt lépés (környezet, architektúra, objektumok, tervezési modellek, interfészek) a jellemző diagramokkal | saját példa | Mermaid |
| szereplők és használati esetek kijelölése az ACC leírásában | Az ACC szövege színes kiemelésekkel: elsődleges szereplők, használati esetek, másodlagos szereplők | `softeng10-p10.png` (SOFTENG 10, 10. dia) | egységes SVG |
| az include két felhasználása | Felbontás (egy eset három részre) és újrafelhasználás (két eset egy közösre mutat) | `softeng10-p14.png` (SOFTENG 10, 14. dia) | egységes SVG |
| a Könyváruház használatieset-diagramja | Olvasó, Szerző (általánosítás), két «include» a Fizetés felé, két fizetési specializáció, Bankkártya-társaság API | `peldatar-p9.png` (példatár, 9. oldal) | egységes SVG |
| az osztálymodell részletességi szintjei | Ugyanaz a terület fogalmi, kezdeti analízis és részletes implementáció szinten | `softeng11-p25.png` (SOFTENG 11, 25. dia) | egységes SVG |
| attribútum és asszociáció egyenértékűsége | Customer–Order asszociáció és az order: Order [0..*] attribútum egyenértékűsége, áthúzott List attribútum | `softeng11-p32.png` (SOFTENG 11, 32. dia) | egységes SVG |
| a holdjáró osztálymodellje | Rover kompozíciói (Engine 2, Wheel 4..8, Sensor 1..*), controls asszociáció, Camera és Radar | `gyak-uml-p6.png` (UML gyakorlat, 6. dia) | Mermaid |
| döntési fa a kapcsolattípus kiválasztásához | Kérdéssor: függőség, általánosítás, asszociáció, megosztott aggregáció, kompozíció, példákkal | saját példa | Mermaid |
| eszközfoglalás osztálymodellje és két pillanatkép | Hallgató, Eszköz, Foglalás 1 és 0..* multiplicitással, OCL-invariáns; két objektumdiagram, a másodikban sértett invariáns | saját példa | egységes SVG |
| elemzési és tervezési nézet ugyanarról az osztályról | Order osztály Analysis, Design és With Scaffolding szinten, feliratokkal | `softeng11-p54.png` (SOFTENG 11, 54. dia) | egységes SVG |
| partnerek taxonómiája | Partner öröklődési fája (PartnerSzervezőiroda, Néző, TerjesztőPartner, JegyIroda, InternetesJegyiroda) | `tarczali-p48.png` (Tarczali, 48. oldal, 6.15. ábra) | Mermaid |
| az istálló osztály- és példánymodellje | Stable–Row–Box kompozíció, szomszédasszociáció, absztrakt Horse; példánymodell három boxszal és két lóval | `peldatar-p36.png` (példatár, 36. oldal) | egységes SVG |
| az Explorer holdjáró példánymodellje | explorer : Rover linkjei két motorhoz, négy kerékhez és egy kamerához | `gyak-uml-p9.png` (UML gyakorlat, 9. dia) | egységes SVG |
| CubeSat-osztálymodell és ellenpélda | A konstellációs osztálymodell és a két Ka-antennás CubeSat ellenpélda objektumdiagramja | `peldatar-p38.png`, `peldatar-p40.png` (példatár, 38. és 40. oldal) | egységes SVG |
| a laboreszköz-kölcsönző csomagdiagramja | Felület, Foglaláslogika, Adatelérés és Közös csomag függőségekkel, FoglalásTároló interfész | saját példa | Mermaid |
| szoros és laza csatolás komponensdiagramon | OrderService–EmailNotifier függőség, illetve Notifier interfész ball-and-socket kapcsolattal két megvalósítóval | `softeng11-p12.png`, `softeng11-p13.png` (SOFTENG 11, 12–13. dia) | egységes SVG |
| komponens belső felépítése portokkal és összeköttetésekkel | Külső port, delegációs összeköttetés, belső részek assembly összeköttetéssel | `softeng11-p16.png` (SOFTENG 11, 16. dia) | egységes SVG |
| a laboreszköz-kölcsönző telepítési diagramja | Böngésző, alkalmazásszerver (JVM, kolcsonzo.jar), adatbázis-szerver, címtár; HTTPS, JDBC, LDAPS utak | saját példa | egységes SVG |
| modell és kód közötti irányok | Előre tervezés, visszafelé tervezés, round-trip; alatta CIM, PIM, PSM, kód lépcső | `sz2024-p577.png` (Szoftech 2024 merged, 577. oldal) | egységes SVG |

## 06 Viselkedési modellek: interakciók, állapotgépek, aktivitások (`uml-viselkedes`)

| Ábra helye (a Callout címe) | Mit mutat | Forrásábra | Javasolt technika |
| --- | --- | --- | --- |
| Közös viselkedési elemek | Két példány viselkedéssel; üzenet küldése, eseménytárba kerülése, triggerként akció kiváltása | `softeng12-p10.png` (SOFTENG 12, 10. dia) | egységes SVG |
| Lehetséges, elfogadott és konkrét lefutások | Egymásba ágyazott halmazok (összes / elfogadott / egy konkrét lefutás) és a definiált végrehajtások gráfja | `softeng12-p11.png` (SOFTENG 12, 11. dia) | egységes SVG |
| A viselkedési modellcsaládok egymás mellett | Állapotgép, aktivitás, valamint egy interakció szekvencia-, kommunikációs és időzítési nézete | `softeng12-p8.png`, `softeng12-p9.png` (SOFTENG 12, 8–9. dia) | egységes SVG |
| Egyszálú híváslánc és elosztott üzenetváltás | Beágyazott szinkron hívásláncok egy szálon vs. több független szereplő aszinkron üzenetei | `softeng15-p27.png` (SOFTENG 15, 27. dia) | egységes SVG |
| Gyenge sorrendezés mint részleges rendezés | A→B x, y üzenetek és a `!x`, `?x`, `!y`, `?y` happens-before gráfja | `softeng15-p24.png` (SOFTENG 15, 24. dia) | egységes SVG |
| Üzenetsorszám aszinkron üzeneteknél | A, B, C életvonal, `1: m1` és `2: m2`, a küldések nem rendezettek | `softeng15-p25.png` (SOFTENG 15, 25. dia) | Mermaid (sequenceDiagram) |
| Az sd c2 interakció és a vizsgált lefutások | a : A és b : B, m1, m2, m3 üzenetek; a négy minősítendő lefutás jegyzetben, eltérések kiemelve | `softeng15-p20.png` (SOFTENG 15, 20. dia) | Mermaid (sequenceDiagram) + szöveges jegyzet |
| A seq és a strict operátor különbsége | D és E interakció strict és seq összekapcsolása, előfordulás-sorrendekkel | `tarczali-p94.png` (Tarczali 11.11. ábra, 94. o.) | egységes SVG |
| A par és a critical (region) operátor lefutásai | par két ref operandussal (6 lefutás), region-nel szűkítve (3 lefutás) | `tarczali-p95.png` (Tarczali 11.13. ábra, 95. o.) | egységes SVG |
| Interakcióhasználat és kapu | ref keretek, kapun belépő open üzenet, a kifejtett sd Establish Connection | `softeng15-p15.png` (SOFTENG 15, 15. dia) | egységes SVG |
| Belépési folyamat interakciós áttekintő diagramon | ref interakciók vezérlési folyamba kötve döntéssel, összevonással | `tarczali-p96.png` (Tarczali 11.14. ábra, 96. o.) | egységes SVG |
| Kommunikációs diagram hierarchikus számozással | m : Monster szereplőből induló 1, 2, 3, 4, 4.1, 4.1.1 számozású hívások | `softeng15-p18.png` (SOFTENG 15, 18. dia) | egységes SVG |
| A foglalás szekvencia- és kommunikációs diagramja | Kliens–Szolgáltatás–Szabályellenőrző–Tároló, alt ágakkal; kommunikációs nézet 1, 1.1, 1.2 | saját példa | Mermaid (sequenceDiagram) + egységes SVG |
| GPS-karóra hierarchikus állapotgépe | Off (OR) és On (AND, Sound és Image régió, Show belül Clock/NoClock), kiemelt konfiguráció | `softeng14-p21.png` (SOFTENG 14, 21. dia), `softeng14-p17.png` | egységes SVG |
| Elektromos ajtó állapotgépe zárolással | Opened, Closed (benne Unlocked, Locked), close/motorClose, open/motorOpen, lock/unlock; eseménysor-táblázat | `peldatar-p51.png`, `peldatar-p52.png` (Példatár 5.1.1, 51–52. o.) | Mermaid (stateDiagram-v2) |
| Tüzelési sorrend összetett átmenetnél | S1/S11 → kilépési pont → belépési pont → T1/T11/T111, sorrend `xS11, t1, xS1, t2, eT1, eT11, t3, eT111` | `softeng14-p33.png` (SOFTENG 14, 33. dia) | egységes SVG |
| Egyrégiós összetett Vizsgálat állapot | Vizsgálat (Előkészítés → Ellenőrzés), Befejezett, lezárás/újranyitás, entry/exit akciókkal | saját példa | Mermaid (stateDiagram-v2) |
| Konfliktus és prioritás összetett állapotgépben | s1 két ortogonális régióval, t1–t5 átmenetek, aktív `{s1, s111, s122}` | `softeng14-p31.png` (SOFTENG 14, 31. dia) | egységes SVG |
| Sekély és mély történeti állapot | Összetett állapot H és H* pszeudoállapottal, szüneteltetés és visszatérés | `tarczali-p63.png` (Tarczali 8.14. ábra, 63. o.), `softeng14-p23.png` | egységes SVG |
| Kliens–szerver protokoll-állapotgép | RequireService és ProvideService protokollszerepek, elő- és utófeltételes átmenetek | `tarczali-p61.png` (Tarczali 8.11. ábra, 61. o.) | egységes SVG |
| Rendelésfeldolgozás tokenjátéka a fork után | Process Order aktivitás, vezérlési és Order/Invoice adattokenek a fork két ágán | `softeng13-p37.png`, `softeng13-p40.png` (SOFTENG 13, 37. és 40. dia) | egységes SVG (több állapotú, lépésenkénti) |
| Folyam vége és aktivitás vége párhuzamos ágakban | Compile1/Compile2 párhuzamos ágak, az egyik folyam vége csomópontba fut | `softeng13-p16.png` (SOFTENG 13, 16. dia) | egységes SVG |
| Fork és join a foglalási válasz előtt | Fork után A és B ág, join, C; második változatban merge | saját példa | Mermaid (flowchart) |
| Döntés merge nélkül és döntés joinnal | Fizetési mód döntés két ága implicit, illetve explicit joinnal fut a Készlet csökkentésébe: holtpont | `softeng13-p51.png`, `softeng13-p54.png` (SOFTENG 13, 51. és 54. dia) | egységes SVG |
| Jólstrukturált folyamatminták | Szekvencia, döntés, párhuzamosítás, ciklus, elemi és üres folyamat minták | `softeng13-p56.png` (SOFTENG 13, 56. dia) | egységes SVG |
| Tesztfuttató keretrendszer aktivitása | Compile tests, döntés, Run tests, fork (XML; HTML → Publish HTML pinnel), join, merge, vég | `peldatar-p18.png` (Példatár 2.1, 18. o.) | Mermaid (flowchart) |
| Kimeneti pin megosztása forkkal | Produce kimeneti pinje két fogyasztóhoz: versengés vs. forkkal szétosztás | `softeng13-p22.png` (SOFTENG 13, 22. dia) | egységes SVG |
| Partíciók egy megfigyelő rendszer aktivitásában | Occupation Sensor, Camera, Positioning System partíció egy-egy akcióval | `softeng13-p26.png` (SOFTENG 13, 26. dia) | egységes SVG |
| Megszakítható régió | Szaggatott keretes régió, villám alakú megszakító él, kívül eső ág érintetlen | `tarczali-p34.png` (Tarczali 5.13. ábra, 34. o.) | egységes SVG |
| Kifejtési régiók három fajtája | iterative, parallel és stream kifejtési régió, kifejtési csomópontokkal | `tarczali-p36.png` (Tarczali 5.16. ábra, 36. o.) | egységes SVG |
| Bónuszpont-jóváírás use case lefutása | Néző azonosítása, fork, jóváírás és státuszszámítás, join, partíciókkal | `tarczali-p28.png` (Tarczali 5.3. ábra, 28. o.) | Mermaid (flowchart) |
| Automatikus build aktivitása partíciókkal | Forráskódtár, Build szerver, Fordító szerver partíciók; fork, fordítási ciklus, join, adatok | `peldatar-p19.png`, `peldatar-p21.png` (Példatár 2.2.1, 19. és 21. o.) | egységes SVG |

## 07 Verifikáció, validáció és tesztelés (`teszteles`)

| Ábra helye (a Callout címe) | Mit mutat | Forrásábra | Javasolt technika |
| --- | --- | --- | --- |
| A hibák bevitele, felfedezése és javítási költsége a fázisok mentén | Fázisok időtengelyen; a bevitt hibák, a felfedezett hibák és a hibánkénti javítási költség görbéje | `softeng07-p24.png` (SOFTENG 07, 24. dia) | egységes SVG |
| A felülvizsgálat folyamatának hat lépése | Tervezés → kick-off → előkészítés → megbeszélés → átdolgozás → követés, lépésenként két teendővel | `softeng04-p53.png` (SOFTENG 04, 53. dia) | Mermaid |
| A tévedéstől a meghibásodásig | Tévedés → hiba → hibás állapot → meghibásodás lánc a 3 napos kölcsönzési példával | saját példa | egységes SVG |
| A tesztelés alapfogalmai egy folyamatban | Specifikáció → tesztesetek → tesztvégrehajtás a SUT-on → orákulum → verdikt (pass, fail, error, inconclusive) | `softeng07-p11.png` (SOFTENG 07, 11. dia) | Mermaid |
| A tesztelési folyamat lépései | „Szoftvertesztelés” fa öt ággal; a folyamat ág alatt az öt ISTQB-lépés | `softeng07-p22.png` (SOFTENG 07, 22. dia) | Mermaid |
| Felülről lefelé és alulról felfelé integráció csonkokkal és meghajtókkal | A→B, A→C, B→D hívási hierarchia kétszer: top-down csonkokkal, bottom-up meghajtókkal | saját példa | egységes SVG |
| V&V a V-modellben | V alakú fázisok (követelményelemzés … modulimplementáció … rendszervalidáció), tesztterv-kapcsolatok, fázisonkénti V&V-technikák | `softeng07-p51.png` (SOFTENG 07, 51. dia) | egységes SVG |
| Agilis tesztelési kvadránsok | 2×2 mátrix (üzleti/technológiai × fejlesztést irányító/terméket kritizáló), Q1–Q4 tesztjei | `softeng07-p53.png` (SOFTENG 07, 53. dia) | egységes SVG |
| A teszttervezési technikák családfája | „Teszttervezési technikák” alatt öt ág: tapasztalat, specifikáció, struktúra, hibaalapú, valószínűségi | `softeng07-p45.png` (SOFTENG 07, 45. dia) | Mermaid |
| Ekvivalenciaosztályok a csomagsúly számegyenesén | Számegyenes 0, 5, 10, 15 kg osztópontokkal, I1, V1–V3, I2? osztályokkal | `softeng08-p15.png` (SOFTENG 08, 15. dia) | egységes SVG |
| Tipikus tesztadatok határértékeknél | Egy határ 3 tesztje, egy kétoldalú tartomány 5–7 tesztje nyilakkal a számegyenesen | `softeng08-p20.png` (SOFTENG 08, 20. dia) | egységes SVG |
| A bejelentkezés zárolásának állapotgépe | K0, K1, K2, B, Z állapotok; rossz jelszó, jó jelszó, kilépés, feloldás átmenetek | saját példa | Mermaid |
| A calc metódus vezérlési folyamgráfja | Hét csomópont (a=0 … return a), if-kerülő él és ciklus-visszaél | `gyak-teszt-p7.png` (Teszttervezési gyakorlat, 7. oldal) | Mermaid |
| Ciklomatikus komplexitás egy ciklust és elágazást tartalmazó gráfon | while (a != b) és if (a > b) gráfja őrfeltételekkel, M = E − N + 2 buborék | `sz2024-p809.png` (Szoftech 2024 merged, 809. oldal) | egységes SVG |
| 100%-os utasításlefedettség hiányzó üres ággal | k=0, [a>0]/[a<=0] döntés, k=1, m=1/k; a hamis él kiemelve | `softeng08-p31.png` (SOFTENG 08, 31. dia) | Mermaid |
| 100%-os döntési lefedettség, mégis hiányzó feltételérték | safe(c) VAGY safe(b) döntés két éllel és kétsoros igazságtábla | `softeng08-p33.png` (SOFTENG 08, 33. dia) | egységes SVG |
| A kölcsönzési szabály 12 élű vezérlési gráfja | Belépés, S1, D1–D3, S2–S5, kilépés; 10 csomópont, 12 él | saját példa (a régi oldal `szoftvertechnologia-coverage` ábrája) | Mermaid |
| A vezérlésifolyam-alapú lefedettségi kritériumok hierarchiája | Tartalmazási nyilak: út → döntés; MCC → MC/DC → C/DC → döntés és feltétel; döntés → utasítás | saját példa | Mermaid |
| Teszthelyettesítő a SUT függősége helyén | Setup–Exercise–Verify–Teardown, SUT, fixture, test double a DOC helyén | `softeng07-p41.png` (SOFTENG 07, 41. dia) | egységes SVG |
| A TDD ciklusa | Teszt írása (piros) → kód írása (zöld) → refaktorálás körben | `softeng02-p33.png` (SOFTENG 02, 33. dia) | egységes SVG |
| Tesztelési piramis és fagylalttölcsér antiminta | Fagylalttölcsér (sok kézi és GUI-teszt) és ideális piramis (széles egységteszt-alap) egymás mellett | `softeng07-p43.png` (SOFTENG 07, 43. dia) | egységes SVG |

## 08 Projekt-, minőség- és konfigurációmenedzsment (`menedzsment`)

| Ábra helye (a Callout címe) | Mit mutat | Forrásábra | Javasolt technika |
| --- | --- | --- | --- |
| A projektháromszög | Háromszög hatókör–idő–költség csúcsokkal, középen a minőség, kétirányú nyilak | saját példa | egységes SVG |
| Munkalebontási struktúra egy webáruház-projektre | WBS-fa: Webáruház 1.0 → fázisok → munkacsomagok ráfordítással és felelőssel, mérföldkövek rombusszal | saját példa | Mermaid |
| A négy függőségtípus | FS, SS, FF, SF sávpárok a megfelelő nyílvégekkel és szabállyal | `sz2024-p757.png` (Szoftech 2024 merged, 757. old.) | egységes SVG |
| PERT-háló eseményekkel és tevékenységélekkel | 10–50 események, A–F címkézett élek hónapban, a B–C és A–D–F kritikus utak kiemelve | `sz2024-p759.png` (Szoftech 2024 merged, 759. old.) | Mermaid / egységes SVG |
| Gantt-diagram kritikus úttal és tartalékkal | Feladattábla + időtengely, piros kritikus sávok, kék nem kritikus sávok tartalékvonallal, Start/Finish rombusz | `sz2024-p758.png` (Szoftech 2024 merged, 758. old.), `sz2024-p756.png` (756. old.) | egységes SVG |
| A kockázatkezelés négylépéses ciklusa | Azonosítás → Elemzés → Tervezés → Figyelés ciklus, mindegyik alatt a kimenete | saját példa | Mermaid |
| Kockázati mátrix | 5 × 4-es valószínűség–hatás rács zöldtől pirosig, a K1–K3 kockázatok elhelyezve | saját példa | egységes SVG |
| Earned value görbék | Költség–idő diagram BCWS (PV), ACWP (AC), BCWP (EV) görbékkel, CV és SV jelöléssel | `sz2024-p761.png` (Szoftech 2024 merged, 761. old.); az EAC-változatok: `sz2024-p762.png`, `sz2024-p763.png`, `sz2024-p764.png` | egységes SVG |
| Folyamatalapú minőség | Folyamat definiálása → termék fejlesztése → minőség értékelése → döntés: javítás vagy szabványosítás | saját példa (Sommerville-féle folyamatalapú minőség) | Mermaid |
| Az ISO 9126 minőségi modell | Középen ISO 9126, körülötte hat fő jellemző aljellemzőkkel, + Compliance | `sz2024-p797.png` (Szoftech 2024 merged, 797. old.) | egységes SVG |
| A minőség költségének összetevői | Fa: megfelelőség (megelőzés, értékelés) és nemmegfelelőség (belső, külső hiba) költsége példákkal | saját példa | Mermaid |
| A változáskezelési folyamat | Változáskérés → érvényesség → hatáselemzés → CCB-döntés → megvalósítás → tesztelés → új baseline, elutasító ágakkal és szerepekkel | saját példa (Sommerville-féle változáskezelési folyamat) | Mermaid |
| Revíziók és variánsok a verziógráfban | v0 → v1 → v2a/v2b elágazás → v3, revízió és variáns felirattal | `softeng03-p8.png` (SOFTENG 03, 8. dia) | Mermaid |
| Centralizált és elosztott verziókezelő | Központi szerver vékony kliensekkel vs. egyenrangú, teljes történetű gépek | `softeng03-p10.png` (SOFTENG 03, 10. dia) | egységes SVG |
| Elágazás és konfliktus | C1 → C2 → C3 és C2 → B1, a fájltartalmak, B1 és C3 konfliktusba fut | `softeng03-p12.png` (SOFTENG 03, 12. dia), `softeng03-p11.png` (11. dia) | Mermaid / egységes SVG |
| A Git helyi tárhelyének részei és a fájlállapotok | Munkakönyvtár, érkeztető terület, .git add/commit/checkout nyilakkal; untracked–unmodified–modified–staged átmenetek | `softeng03-p19.png` (SOFTENG 03, 19. dia), `softeng03-p20.png` (20. dia) | egységes SVG |
| Branch és HEAD mint mutatók | Commitlánc, main és testing címke, HEAD a main-re mutat | `softeng03-p22.png` (SOFTENG 03, 22. dia) | Mermaid (gitGraph) / egységes SVG |
| Merge és rebase eredménye | Kiindulás, merge utáni kétszülős M commit, rebase utáni lineáris lánc F1′, F2′ commitokkal | saját példa | Mermaid (gitGraph) |
| Feature branch és release branch | Mainline-ból induló és visszatérő feature ágak; leágazó release branch fix commitokkal és taggel | `softeng03-p35.png` (SOFTENG 03, 35. dia), `softeng03-p37.png` (37. dia), `softeng03-p36.png` (36. dia, integráció gyakorisága) | Mermaid (gitGraph) |
| GitHub Flow, GitFlow és trunk-based development | Három sáv: GitHub Flow feature ág + PR + review + deploy; GitFlow main/hotfix/release/develop/feature; trunk-based egyetlen trunk és release ágak | `softeng03-p40.png` (SOFTENG 03, 40. dia, GitHub Flow), `softeng03-p41.png` (41. dia, trunk-based); GitFlow: saját példa | Mermaid (gitGraph) / egységes SVG |
| A fejlesztési munkafolyamat CI-jal | Fejlesztő → VCS → CI-kiszolgáló → review → rendszer- és E2E teszt → éles → felügyelet, visszacsatolással | `softeng02-p51.png` (SOFTENG 02, 51. dia), `softeng02-p40.png` (40. dia, CI-támogatás), `softeng02-p46.png` (46. dia, delivery pipeline) | egységes SVG |

## 09 Folyamatfejlesztés és mérés (`folyamatfejlesztes`)

| Ábra helye (a Callout címe) | Mit mutat | Forrásábra | Javasolt technika |
| --- | --- | --- | --- |
| A termékminőség négy tényezője | „Termékminőség” középen, négy befolyásoló tényező (technológia, folyamat, emberek, költség–idő–ütemezés) nyilakkal; skála a projektméret szerinti súlyokról | saját példa (Sommerville 28. fej. ábrája alapján) | egységes SVG |
| Különböző környezet, különböző folyamatcélok | Startup, autós fékrendszer, banki beszállító eltérő folyamatigényei, alattuk kérdéses gyakorlatok | `softeng01-p33.png` (SOFTENG 01, 33. dia) | egységes SVG |
| A folyamatfejlesztési ciklus és a PDCA | Mérés → Elemzés → Módosítás kör és a PDCA négy negyede, a megfelelő lépések összekötve | saját példa | egységes SVG |
| Folyamatmodell-részlet szerepekkel és kivétellel | Változtatási kérelem kezelése sávos folyamatábrán: szerepek, tevékenységek, termékek, előfeltétel, kivételág | saját példa | Mermaid |
| GQM-fa a hibajavítási átfutási időre | Cél → Q1–Q4 → M1–M5 fa, „definiálás” lefelé, „értelmezés” felfelé | saját példa | Mermaid |
| Metrikák a becslés támogatásában | Korábbi projektek három adatforrása → becslő módszer → becslő modell (+ új specifikáció) → becslés | `sz2024-p801.png` (Szoftech 2024 merged, 801. oldal; Metrikák 9. dia) | Mermaid |
| Vezérlési folyamgráf és ciklomatikus komplexitás | Az euklideszi algoritmus (while + if) vezérlési gráfja őrfeltételekkel, M = E − N + 2 buborék | `sz2024-p809.png` (Szoftech 2024 merged, 809. oldal; Metrikák 17. dia) | egységes SVG |
| A boxplot részei | Boxplot feliratokkal (medián, Q1, Q3, 1,5·IQR határok, kiugró pontok) és mellette hisztogram | `sz2024-p833.png` (Szoftech 2024 merged, 833. oldal) | egységes SVG |
| Medián és átlag egy kiugró érték után | 1000 válaszidő-mérés, medián és átlag vonala egy 20 s-os kiugró pont előtt és után | `sz2024-p839.png` (Szoftech 2024 merged, 839. oldal) | egységes SVG |
| Anscombe-négyes | Négy szórásdiagram azonos statisztikákkal és azonos regressziós egyenessel | `sz2024-p821.png` (Szoftech 2024 merged, 821. oldal) | egységes SVG |
| Terhelés és kihasználtság | CPU-kihasználtság a terhelés függvényében: lineáris szakasz, kiugró pontok, nagy terhelésnél szétszóródó boxplotok | `sz2024-p840.png` (Szoftech 2024 merged, 840. oldal) | egységes SVG |
| A CMMI szakaszos ábrázolásának lépcsője | Ötfokú lépcső a CMMI-DEV 1.3 érettségi szintjeivel, kulcsszavakkal és folyamatterület-rövidítésekkel | saját példa | egységes SVG |
| Képességprofil és célprofil | Hét ML2-es folyamatterület képességi szintje oszlopokkal, CL2-es célprofil szaggatott vonallal, CM kiemelve CL1-en | saját példa | egységes SVG |
