# ZV Study Hall

Statikus felkészítő oldal a BME VIK mérnökinformatikus záróvizsgához: négy tárgy (Adatbázisok, Szoftvertechnikák, Szoftvertechnológia, Algel + BSZ2), témakörönként egy végiggörgethető oldallal, interaktív laborokkal és tárgyanként egy fogalomtárral.

## Fejlesztés

Node 24 és pnpm 12 kell (a pnpm verzióját a `packageManager` mező rögzíti).

```bash
pnpm install
pnpm dev        # http://localhost:4321 – a kereső itt nem működik
pnpm build      # dist/ + Pagefind keresőindex
pnpm preview    # a kész build kiszolgálása, kereséssel együtt
pnpm test       # egységtesztek (tests/)
```

A `pnpm-workspace.yaml` 7 napos minimális kiadási kort ír elő minden függőségre, a GitHub Actions és az npm frissítéseknél pedig a Dependabot `cooldown` ugyanezt teszi.

## Felépítés

| Hely | Tartalom |
| --- | --- |
| `src/content/<tárgy>/<témakör>.mdx` | A témakörök jegyzetei. `_intro.mdx` a tárgy bevezetője (vizsgahatár, tanulási tanácsok – ezek mindig ide kerülnek), `_glossary-appendix.mdx` opcionális: a „Kidolgozott definíciók” külön oldala (`/<tárgy>/definiciok/`), a Fogalomtár után. `_memokartyak.mdx` szintén opcionális: a tárgy elméleti memókártyái (`Card` elemek); ha létezik, magától megjelenik a `/<tárgy>/memokartyak/` oldal, a pakliválasztó csempéje és minden belépési pont. Mellé tehető a `_feladatkartyak.mdx`: feladattípusonként egy kártya a felismerésről és a megoldás módszeréről (`situation` a `keywords` helyett); amíg nincs, a menüben a „Feladatmegoldás” helyén „Készül” áll. |
| `src/data/` | `subjects.json` (tárgyak, témakörök sorrendje), `<tárgy>/glossary.json` (fogalomtár), `<tárgy>/sources.json`, `assets.json`, `lessons.json` |
| `src/pages/` | Kezdőlap, tárgy-bevezető, témakör-oldal, fogalomtár, memókártyák (`/memokartyak/` pakliválasztóval, illetve tárgyanként) |
| `src/components/mdx/` | A jegyzetekben import nélkül használható elemek (`Callout`, `Reveal`, `Figure`, `Diagram`, `FrameSequence`…) |
| `src/zv/` | Az interaktív laborok (React-szigetek, `client:visible`). Az algoritmus-léptetők leírói a `lib/steppers/` moduljaiban vannak, a jegyzetekbe a `components/steppers/` burkolói kerülnek, így egy oldal csak a saját léptetőit tölti le. |
| `src/lib/card-round.ts` | A memókártya-kör összeállítása a választott kártyafajtából és darabszámból, a mentett haladás alapján (a böngészőben, `zv-cards` kulcs alatt; az utolsó választás a `zv-cards-choice` alatt). A kártyamenü „Haladás törlése” gombja a pakli választott kártyafajtájának mentett válaszait felejti el. A kártyák `id`-ja a mentés kulcsa, ezért ne nevezd át. |
| `src/lib/rehype-terms.mjs` | A fogalomtár kifejezéseinek automatikus jelölése a jegyzetekben (első előfordulás kiemelve, hover-definíció) |
| `src/lib/rehype-note-layout.mjs` | A szövegközi forrásjelölések eltávolítása (a források a témakör végén, összecsukva jelennek meg), a kódblokkok párosítása a magyarázatukkal (a kódot tartalmazó `Reveal` teljes szélességben a pár alá kerül), illetve a „Fejezetvégi önellenőrzés” összecsukása; elé kerül a témakör saját fogalomtára (`TopicGlossary`, a `glossary.json` `topic`/`also` mezői alapján) |
| `src/scripts/` | Kliensoldali viselkedés: téma, pomodoro (fejléc jobb sarka), JR.Kazeaze kabala és emlékeztetők (`companion.ts`), egyedi vízszintes görgetősávok és a kód–szöveg párok egymás alá tördelése, ha a kód nem fér ki (`scrollers.ts`), tartalomjegyzék, kereső, scroll story, Mermaid, ábranagyítás felugró ablakban (`figure-zoom.ts`), a memókártya-játék (`cards/`: a kör előtti menü, játékmenet, mozgás, effektek) |
| `public/` | Pixel-art hátterek a ZV Hub-ból (`lands/`, a témakörök fejlécei sorban váltják egymást), a kabala sprite-jai (`companion/`), a jegyzetek képei (`media/`), a lapfül ikonja (`favicon.svg`) |
| `docs/` | Tárgyankénti ábrajegyzék (`abrajegyzek-<tárgy>.md`): az ábrák listája forrással és javaslattal. Az `abra-forrasok/<tárgy>/` mappában a hivatkozott dia- és könyvoldalak képei vannak, az `abra-svg/<tárgy>/` mappában az ábrák SVG-forrásai. Az `abra-svg/render.py` headless Chrome-mal rendereli őket a `public/media/` PNG-jeivé, a `dark_preview.py` a sötét módú képszűrőt utánozza. |
| `tools/source-compare-<tárgy>/` | Helyi összevető oldal: minden ábra a forrásoldal mellett, döntéssel és megjegyzéssel (fájlból is megnyitható; a `figures.js` az ábralista). |
| `design-preview/` | Az elfogadott statikus design-előnézet, referenciának |

A tartalmat egyszer másoltuk át a ZV Hub-ból (`scripts/import-from-zv-hub.mjs`). A szerkesztés már itt történik, ezért **ne futtasd újra az importot**: felülírná a `src/content`, `src/data` és `src/zv` mappákat.

## Telepítés

A `.github/workflows/pages.yml` minden `main`-re pusholt változás után GitHub Pages-re buildel. A repó beállításaiban a *Pages → Source* értéke legyen **GitHub Actions**.

Az alútvonalat a `SITE_BASE` környezeti változó adja (Pages-en `/ZV-study-hall/`, ezt a workflow automatikusan beállítja). Más hoszton, például Vercelen, elég a `pnpm build` parancs `SITE_BASE` nélkül, és a `dist/` könyvtár kiszolgálása.
