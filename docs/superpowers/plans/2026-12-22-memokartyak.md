# Memókártyák – megvalósítási terv (1. PR)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Játszható memókártyák két oldalon, az Algoritmuselmélet 29 kártyájával.

**Architecture:** A kártyák MDX-ben élnek, buildkor teljes HTML-lé válnak. A játékmotor sima TypeScript, a kör összeállítása DOM nélküli modul. A mozgás mércéje az elfogadott minta.

**Tech Stack:** Astro 7.5.1, MDX, TypeScript, `node --test`.

**Spec:** `docs/superpowers/specs/2026-12-22-memokartyak-design.md`

## Global Constraints

- Nincs új függőség.
- Egy kör legfeljebb 18 kártya; haladás a `zv-cards` kulcson.
- Betűméret legalább 14 képpont gépen, 12 telefonon (1280×640 és 360×640 méretig), kilógás nélkül.
- Kód angolul, felhasználói szöveg magyarul; hivatkozás `withBase()`-szel.
- `prefers-reduced-motion` mellett nincs mozgás.

## Review Focus

- Sérült vagy tiltott `localStorage`: a kör lejátszható, a hibás bejegyzés kimarad (1. feladat tesztje).
- Megszűnt kártya azonosítója a mentésben: nem számít bele a „megy már” számba (1. feladat tesztje).
- Visszavonás repülés közben: nem marad ott a válasz, az érme és a haladás sem (5. feladat).
- Nyitott emlékeztető vagy időzítő-beállítás mellett a nyilak és a szóköz nem a kártyát mozgatják (5. feladat).
- Visszalépés a böngészőben a kezdőlapra és vissza: a pakliválasztó friss számokat mutat (5. feladat).

---

### Task 1: A kör összeállítása

**Files:** Create `src/lib/card-round.ts`, `tests/card-round.test.ts`; Modify `package.json` (`"test": "node --test \"tests/**/*.test.ts\""`), `.github/workflows/pages.yml` (teszt a build előtt)

**Produces:** `ROUND_SIZE = 18`; `type Progress = Record<string, { known: boolean; at: number }>`; `parseProgress(raw: string | null): Progress`; `pickRound(cards: { id: string; freq: number }[], progress: Progress, random?: () => number): string[]`; `knownCount(ids: string[], progress: Progress): number`; `shuffle<T>(items: T[], random?: () => number): T[]`

- [ ] Tesztek: 18-as határ; „még nem” → új (gyakoriság szerint csökkenő) → tudott (legrégebbi elöl); kis pakli egészben; sérült JSON és rossz alakú bejegyzés kimarad; ismeretlen azonosító nem számít
- [ ] Futtatás: `pnpm test`, előbb hibás, a megvalósítás után mind zöld

### Task 2: Kártya a tartalomrétegben

**Files:** Create `src/components/mdx/Card.astro`, `src/lib/pixel-sprites.ts`; Modify `src/components/mdx/index.ts`, `src/lib/content.ts`, `src/lib/rehype-terms.mjs`, `src/lib/rehype-note-layout.mjs`

**Produces:** `<Card id title part? keywords freq source>`; `cardIdsOf(subject: string): string[]` (üres, ha nincs pakli; ismétlődő azonosítónál hiba); `sprite(name, size, options?): string`

- [ ] A `Card` hibát dob üres kulcsszónál vagy 0–9-en kívüli gyakoriságnál
- [ ] A két rehype-bővítmény kihagyja a `_memokartyak.mdx` tartalmát

### Task 3: Oldalak és belépési pontok

**Files:** Create `src/components/CardGame.astro`, `src/pages/memokartyak.astro`, `src/pages/[subject]/memokartyak.astro`, `src/styles/cards.css`; Modify `src/layouts/Base.astro` (`cardsHref?`, `quietCompanion?`), `src/layouts/Subject.astro`, `src/components/Pager.astro`, `src/pages/index.astro`, `src/scripts/companion.ts`, `src/components/Icon.astro`

- [ ] Pakli nélküli tárgynál nincs gomb, oldal és oldalsávi sor
- [ ] A kártyaoldalakon a kabala füle és magától felugró tippje nem jelenik meg

### Task 4: 29 kártya

**Files:** Create `src/content/algoritmuselmelet/_memokartyak.mdx`

- [ ] A lista a terv szerinti; a gyakoriság a bevezető táblázataiból
- [ ] Friss szemű tartalmi ellenőrzés a jegyzetek mellett

### Task 5: Játékmotor

**Files:** Create `src/scripts/cards/game.ts` (állapot, bevitel), `src/scripts/cards/motion.ts` (rugók, forgatás, repülés), `src/scripts/cards/effects.ts` (szikra, érme, felirat)

- [ ] Húzás, gomb, billentyű, visszavonás, körvég, új kör, haladás mentése
- [ ] Végigjátszás normál és csökkentett mozgással

### Task 6: Ellenőrzés és README

- [ ] Hat képernyőméret, két téma: nincs kilógás, a betű a határ fölött
- [ ] README-táblázat frissítve; `pnpm test` és `pnpm build` hibátlan
