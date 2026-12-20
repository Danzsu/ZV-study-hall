# Ábrajegyzék – Adatbázisok

Az Adatbázisok ábrái a tankönyv (Gajdos Sándor: Adatbázisok, 2019) ábráit adják vissza. A tartalom (feliratok, értékek, nyilak, elrendezés) a könyvével egyezik, csak a stílus egységes. Egyetlen saját ábra maradt, a 11c (a lap M = 12 pufferlapos példája); máshol, ahol a tankönyvnek nincs ábrája, a példát szöveg vagy táblázat adja.

Az SVG-források a [`abra-svg/adatbazisok/`](abra-svg/adatbazisok/), a hivatkozott könyvoldalak képei az [`abra-forrasok/adatbazisok/`](abra-forrasok/adatbazisok/) mappában vannak, `gajdos2019-p<oldal>.png` néven. Az oldalszám a nyomtatott oldalszám, ami a PDF-ben a következő oldal.

## 01 Adatmodell, tárolás és fogalmi tervezés (`modellek`)

| Felirat | Asset | Tankönyvi ábra | Forrásoldal |
| --- | --- | --- | --- |
| 1a | `adatbazisok-dbms-kornyezet` | 1.1. A DBMS és környezete | `gajdos2019-p14.png` |
| 1b | `adatbazisok-haromretegu-modell` | 2.1. Adatbázis-kezelők 3 rétegű architektúrája | `gajdos2019-p19.png` |
| 1c | `adatbazisok-dbms-retegmodell` | 2.2. Statikus 7 rétegű modell | `gajdos2019-p21.png` |
| 2a | `adatbazisok-blokk-rekord-szerkezet` | 3.1. Egy blokk szerkezete, 3.2. Egy adatrekord szerkezete | `gajdos2019-p23.png` |
| 2b | `adatbazisok-indexelt-szervezes` | 3.4. Indexelt szervezés | `gajdos2019-p29.png` |
| 2c | `adatbazisok-fa-index-szintek` | 3.6. Fa szervezésű indexelés | `gajdos2019-p32.png` |
| 2d | `adatbazisok-bcsillag-fa-beszuras` | 3.7. és 3.8. B*-fa, a 32 beszúrása után | `gajdos2019-p33.png` |
| 2e | `adatbazisok-tobb-index` | 3.10. Elérés több indexen keresztül | `gajdos2019-p36.png` |
| 2f | `adatbazisok-invertalt-allomany` | 3.11. Invertált állomány logikai mutatókkal | `gajdos2019-p37.png` |
| 3a | `adatbazisok-er-jeloles` | 4.1., 4.2., 4.4., 4.5. ER-jelölések | `gajdos2019-p44.png` … `-p47.png` |
| 3b | `adatbazisok-er-diagram-pelda` | 4.3. ER-diagram (KIRENDELTSÉG–DOLGOZIK–ALKALMAZOTT) | `gajdos2019-p46.png` |
| 7 | `adatbazisok-rekordlap-tomorites` | 3.1–3.2. blokk- és rekordszerkezet, a lap tömörítési példájával | `gajdos2019-p23.png` |
| 8 | `adatbazisok-hash-kosarlanc` | 3.3. vödrös hash-szervezés | – |
| 9a | `adatbazisok-ritka-index-szervezes` | 3.5. ritka index szervezés | – |
| 9b | `adatbazisok-ritka-index-hasitas` | B*-fa a 42 beszúrása előtt és után | – |
| 10 | `adatbazisok-suru-index-mutatoi` | 3.9. sűrű index | – |

## 02 Relációk, sématervezés és normálformák (`relaciok`)

| Felirat | Asset | Tankönyvi ábra | Forrásoldal |
| --- | --- | --- | --- |
| 4a | `adatbazisok-er-relacios-lekepezes` | 9.1. és 9.2. Entitáshalmaz és kapcsolat transzformációja | `gajdos2019-p123.png` |

## 03 SQL, végrehajtási tervek és tranzakciók (`lekerdezesek`)

| Felirat | Asset | Tankönyvi ábra | Forrásoldal |
| --- | --- | --- | --- |
| 5a | `adatbazisok-lekerdezes-feldolgozas` | 6.1. A lekérdezés feldolgozás lépései | `gajdos2019-p87.png` |
| 5b | `adatbazisok-ekvivalens-fak` | 6.6. Ekvivalens kifejezések relációs algebrai fája | `gajdos2019-p98.png` |
| 5c | `adatbazisok-pipelining-fa` | 6.5. Kiértékelési stratégiák illusztrációja | `gajdos2019-p96.png` |
| 5d | `adatbazisok-vegrehajtasi-terv` | 6.7. Végrehajtási terv | `gajdos2019-p100.png` |
| 6a | `adatbazisok-utemezo-zarkezelo` | 10.1. Ütemező, zármenedzser, zártáblázat | `gajdos2019-p168.png` |
| 6b | `adatbazisok-precedencia-szabalyok` | 10.2., 10.3., 10.4. Precedenciagráf rajzolása | `gajdos2019-p172.png`, `-p177.png` |
| 6c | `adatbazisok-sorositasi-graf-pelda` | 173. o. példa: ütemezés, sorosítási gráf, soros ekvivalensek | `gajdos2019-p173.png` |
| 6d | `adatbazisok-fa-protokoll-hierarchia` | 179–180. o. fa (fa protokoll) | `gajdos2019-p179.png`, `-p180.png` |
| 6e | `adatbazisok-adategyseg-hierarchia` | 10.5. Az adategységek hierarchiája | `gajdos2019-p181.png` |
| 6f | `adatbazisok-redo-protokoll-idovonal` | 189. o. redo protokoll példa | `gajdos2019-p189.png` |
| 6g | `adatbazisok-idobelyeg-ellenorzes` | 10.6. Lavina megelőzése időbélyegekkel | `gajdos2019-p196.png` |
| 11a | `adatbazisok-blokkos-join-pufferek` | 6.3. és 6.4. a nested loop és a block nested loop join összevetése (a pszeudokódok és a költségek rajza) | `gajdos2019-p94.png` |
| 11b | `adatbazisok-blokkos-join-pszeudokod` | 6.4. a BNL join pszeudokódja | `gajdos2019-p94.png` |
| 11c | `adatbazisok-blokkos-join-tobbpuffer` | saját ábra: a lap M = 12 pufferlapos példája | – |
| 12 | `adatbazisok-idobelyeg-verziok` | 197. o. MVCC-példa, verzióválasztás | – |

A 6.3. ábra (NL join pszeudokódja) kódblokként szerepel. A tankönyvi táblázatos példák (relációalgebra, normalizálás, ütemezések, MVCC) markdown-táblázatok a szövegben.

A 7–12. ábrákat a `claude/szofttech-content-ee72bb` ág rajzolta újra; a forrásoldal-képeik ott vannak, ahol az az ág elhelyezte őket.
