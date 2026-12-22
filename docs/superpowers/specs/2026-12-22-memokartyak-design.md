# Memókártyák – terv

Állapot: jóváhagyásra vár.

## Miért

A jegyzet részletes, átolvasni órák kérdése. A memókártyákkal 15–20 perc alatt át lehet ismételni azt, ami a záróvizsgán (2027. január 4.) a legvalószínűbb. A kártyák gyakran elővehetők, és játéknak érződnek, nem tanulmányi rendszernek.

## Mit épít

- **Kártya:** elöl a téma neve kulcsszavakkal és azzal, hogy a kilenc vizsgasorból hányban szerepelt, hátul a teljes összefoglaló.
- **Válasz:** jobbra húzva „tudom”, balra „még nem”; ugyanez gombbal és billentyűvel (→, ←, szóköz a fordítás).
- **Pakli:** tárgyanként egy és egy kevert, összesen 96 kártya.

**Nem cél:** fiók, szinkronizálás eszközök között, napi emlékeztető, saját kártya felvétele, többfokozatú értékelés.

**Akkor sikertelen, ha** egy kártyáról kilóg a szöveg, apróbetűs lesz, vagy a játékosság lassítja az ismétlést.

## Megjelenés és mozgás

A mérce az elfogadott minta: <https://claude.ai/artifact/XfQX3E4ofYmck1yLK8wtoR>. A színek, a keretek, a gombok, az elrendezés és a mozgás onnan jönnek. A minta kódja eldobható: a megoldásokat átvesszük, a kódot az oldal szokásai szerint írjuk meg.

A mozgás szabályai:

- A forgatás és a húzás rugóval mozog, bármikor félbeszakítható, és nem lendül túl láthatóan.
- A hátlap szövege a fordulás első pillanatától a lapon van, nem úszik be utólag.
- Húzáskor a lap a húzás irányából fokozatosan zöldre vagy pirosra vált. Elengedéskor a húzás sebességével repül tovább, egyetlen ívben a kupacába.
- A következő kártya repülés közben már használható.
- `prefers-reduced-motion` mellett nincs mozgás, csak azonnali állapotváltás.

## Hol érhető el

| Hely | Mi kerül oda |
| --- | --- |
| `/memokartyak/` | Pakliválasztó: a kevert és a négy tárgy paklija, alatta helyben indul a kör |
| `/<tárgy>/memokartyak/` | A tárgy paklija, rögtön az első kártyával |
| Kezdőlap fejléce | Harmadik gomb a téma és az időzítő mellett, a `/memokartyak/` oldalra visz |
| Tárgyoldalak fejléce | Gomb a témaváltó mellett, a tárgy paklijára visz |
| Tárgyoldalak oldalsávja, mobil tartalomjegyzéke és lapozója | „Memókártyák” az utolsó helyen, a Kidolgozott definíciók (vagy ha nincs, a Fogalomtár) után |

A kártyaoldalak teljes szélességűek: az oldal saját fejléce marad (téma, időzítő), oldalsáv, kereső és lapozó nincs rajtuk. JR.Kazeaze ezeken az oldalakon csak az ivás- és pihenőemlékeztetőt mutatja, úgy, hogy a „tudom” gombot ne takarja. A jobb szélen kukucskáló füle és a magától felugró tippjei itt nem jelennek meg.

## Egy kör menete

- Egy kör legfeljebb 18 kártya. Sorrend: először a „még nem” kártyák, aztán a még nem látottak gyakoriság szerint, végül a tudottak, a legrégebben látottal kezdve. A kiválasztott kártyák kevert sorrendben jönnek.
- A kör végén a „még nem” kártyákkal azonnal indítható új kör. Mellette a következő 18 kártya és a másik pakli választható.
- Az utolsó válasz visszavonható, többször is.
- Kártyánként az utolsó válasz és annak ideje a böngészőben marad (`localStorage`, `zv-cards` kulcs). Ha a tárolás nem érhető el, a kör akkor is lejátszható.
- A pakliválasztó minden paklin mutatja, hány kártya megy már.
- Az érmék és a sorozat csak az adott körre szólnak.

## Méret és olvashatóság

- Minden kártya egyforma és rögzített méretű, görgetés nincs rajta. A betűméret a tartalomhoz igazodik.
- Alsó határ: 14 képpont gépen, 12 képpont telefonon, a legkisebb ellenőrzött méreteken (1280×640 és 360×640) is. Amelyik kártya ez alá esne, azt két részre bontjuk (1/2, 2/2), és mindkét rész önmagában is érthető. A mintából ez a „Tervezési minták egy mondatban” kártyát biztosan érinti, az NP-teljes problémáknál pedig a két rész közti elosztást.
- Gépre tervezzük, de 360 képpont szélességig használható.

## Tartalom

96 kártya, a bontások miatt legfeljebb 100. A válogatás alapja kizárólag a 2022–2026-os kilenc sor (nyolc éles és a 2026. januári próbavizsga). ★: a téma legalább hat sorban szerepelt.

A kártyán látható szám a tárgy bevezetőjének gyakorisági táblázataiból jön: ha a kártyának van saját kérdéstípusa, annak a sora, különben a hivatalos témaköré. Külön számolás nem készül. Ahol a szám és a lenti ★ eltér, a szám az érvényes.

- **Algoritmuselmélet (29, ebből 3 BSZ2):** O–Ω–Θ és mestertétel★, nagyságrendi csapdák★, rendezések táblázata, összefésülés számolása★, radix, bináris keresés; adatszerkezetek, keresési út★, fabejárások★, hash törlési jellel; BFS★, DFS-éltípusok★, topologikus sorrend, gráfalgoritmusok táblázata, feszítőfa★, Dijkstra★, Floyd és Bellman–Ford, útkeresés szöveges feladatban★; P–NP–NP-teljes★, NP-teljes problémák 1/2 és 2/2, „P vagy NP?”★, Karp-redukció★; tervezési módszerek, DP-recept★, DP-típusok★. BSZ2: leszámlálási alapok★, leszámlálás gráfokban★, gráfosztályok felismerése★.
- **Szoftvertechnológia (22):** folyamatmodellek★, szekvenciális vagy iteratív★, RUP és V-modell, agilis kiáltvány★, Scrum és agilis jelek★; jó követelmény★, funkcionális vagy nem★, tervezés★, architektúrastílusok és GUI; osztálydiagram, aktivitásdiagram, szekvencia és állapotgép; verifikáció és validáció★, fekete és fehér doboz★, statikus tesztelés★, lefedettség; projekt és kockázat★, konfigurációmenedzsment★, minőség és ISO★, CMMI-szintek★, CMMI-folyamatterületek★, SPICE★.
- **Szoftvertechnikák (23):** Abstract Factory, Factory Method, Singleton, Adapter, Composite, Proxy★, Memento, Observer és Strategy külön kártyán, minták egy mondatban★, melyik mintát válaszd★; fordítás és GC★, szerelvények★, property és attribútum★, delegate★, esemény 4 sorban★; lock-szabályok és `volatile`★, statikus vagy példányzár★, Auto- és ManualResetEvent★, szálkezelés★; Dokumentum–Nézet★, csővezeték★, rétegek.
- **Adatbázisok (22):** DBMS, keresési költségek★, hash★, B*-fa★, ritka és sűrű index; ER-elemek és számosság★, gyenge egyedhalmaz, ER-ből tábla; relációalgebra★, illesztések rekordszáma★, SQL és relációalgebra★, SELECT és LEFT JOIN★; függés jelentése★, lezárt és kulcs★, normálformák★, redundancia★; végrehajtási terv★, illesztések költsége★, ACID és helyreállítás, kétfázisú zárolás, fa protokoll és időbélyeg, sorosíthatóság.

Három csere a korábban elfogadott listához képest (javaslat, ezzel a tervvel együtt fogadható el): a „gráfelméleti tételek egyben” helyére a Floyd és Bellman–Ford kerül, a `volatile` a lock-szabályok kártyájára, a kupacos rendezés pedig kikerül a rendezések táblázatából. A hivatalos témalista a Floydot, a Bellman–Fordot és a `volatile`-t kéri, a kupacos rendezést nem.

A 2022-es sorok öt szabálya is felkerül (a jegyzetbe külön munkában kerülnek be): a két legkisebb súlyú él minden minimális feszítőfában benne van (különböző súlyoknál); az összefésüléses rendezés teljes összehasonlításszáma; a természetes illesztés legfeljebb n·m sora; melyik kapcsolat fölösleges egy ER-diagramon; biztonságkritikus projektnél az idő és a költség sem hanyagolható el.

**Források:** a felkészítő PDF (`zarovizsga_felkeszito_jegyzet_egyben_dobozok_abrakkal.pdf`, a felhasználó gépén, a repóba nem kerül be) összefoglaló dobozai a felhasználó kérésére átvehetők, a többi saját megfogalmazás az oldal jegyzeteiből. A hátlap jelzi, melyik kártya „PDF-doboz” és melyik „pótolt”. Vizsgafeladat szövege nem kerül kártyára. A dobozok helye: nagyságrend 19., rendezések 35., NP-teljes problémák 82., bonyolultság 85., tervezési módszerek 102., agilis 112., szoftvertechnológia 132., minták 171., keresési költségek 182., ACID 201., adatbázisok 208. oldal. Minden állítást össze kell vetni az oldal jegyzetével; eltérésnél a jegyzet és a kártya közül a hibásat javítjuk.

## Megoldási lehetőségek

1. **Kártyák MDX-ben, sima TypeScript játékmotor (ezt javaslom).** A tartalom úgy készül, mint a jegyzetek: a képletek és a kódszínezés buildkor lefut, a böngésző kész HTML-t kap. A motor az időzítő és a kabala mintáját követi (`src/scripts/`). Nem kell új függőség, és a minta mozgása közvetlenül átvehető.
2. **React-sziget JSON-adattal.** Illik a laborokhoz, de a képleteket a böngészőben kellene kirajzolni, a képkockánkénti mozgást pedig amúgy is a React megkerülésével kellene írni.
3. **Animációs könyvtár (például Motion).** Kevesebb saját rugókód, cserébe új függőség olyasmire, ami a mintában már működik.

## Felépítés

| Hely | Feladat |
| --- | --- |
| `src/content/<tárgy>/_memokartyak.mdx` | A tárgy kártyái, egymás után `<Card>` elemekként: azonosító, cím, rész, kulcsszavak, gyakoriság (0–9), forrás; a gyerekelem a hátlap |
| `src/components/mdx/Card.astro` | Egy kártya elő- és hátlapja |
| `src/components/CardGame.astro` | A játéktér: pakliválasztó, asztal, kupacok, gombok, eredmény. Mindkét oldal ezt használja |
| `src/pages/memokartyak.astro`, `src/pages/[subject]/memokartyak.astro` | A két oldal |
| `src/lib/card-round.ts` | A kör összeállítása és a haladás frissítése, DOM nélküli függvényekként |
| `src/scripts/cards.ts` | Játékmotor: állapot, bevitel, mozgás, effektek |
| `src/styles/cards.css` | A kártyaoldalak stílusa, csak ott töltődik be; a meglévő tokenekre épül |

Kötöttségek:

- A fogalomjelölő és a jegyzettördelő rehype-bővítmény a kártyákat kihagyja, a kereső nem indexeli őket.
- A kártyák azonosítója végleges, mert a haladás ehhez kötődik.
- Ismétlődő azonosító, hiányzó kulcsszó vagy 0–9-en kívüli gyakoriság megállítja a buildet.
- A hivatkozások `withBase()`-t használnak.
- A README táblázata és az oldalak listája vele együtt frissül.

## Ellenőrzés

- `node --test` a kör összeállítására és a haladásra (sorrend, 18-as határ, visszavonás, sérült mentés). Nem kell új függőség.
- Böngészőben minden kártya elő- és hátlapja 1920×1080, 1366×768, 1280×640, 820×1180, 390×760 és 360×640 méretben, világos és sötét témában: nincs kilógás, a betű a határ fölött van.
- Végigjátszott kör egérrel, érintéssel és billentyűvel, csökkentett mozgással is; visszavonás repülés közben.
- A kész tárgyak tartalmát egy friss szem is átnézi a jegyzet mellett.

## Ütemezés

Minden lépés külön PR, és önmagában is használható oldalt ad. Az első előtt a `main` ágba kell kerülnie a gyakorisági táblázatoknak és az öt 2022-es szabálynak (mindkettő a `feat/vizsga-gyakorisag` ágon készül), mert a kártyák ezekre épülnek.

1. Játék, mindkét oldal, belépési pontok, az Algoritmuselmélet 29 kártyájával. Amelyik tárgynak még nincs kártyája, annál a gombok és a pakli nem jelennek meg.
2. Adatbázisok.
3. Szoftvertechnikák.
4. Szoftvertechnológia.

## A kivitelezőre bízva

A komponensek belső felosztása, a rugók pontos értéke, a képek vágása és mérete, a `<Card>` tulajdonságainak neve.
