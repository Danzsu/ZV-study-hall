import { branch, exercise, frame } from './frames'

const graphs = exercise('Precedenciagráf és várakozási gráf', 'Két tranzakció és két adatelem. A precedenciaél sorrendet, a várakozási él blokkolást jelent.', [
  branch('Precedencia', frame('Üres ütemezés', 'Még nincs konfliktus.', ['Élek', '∅']),
    frame('r₁(A)', 'Olvasás önmagában nem ad élt.', ['Élek', '∅']),
    frame('w₂(A)', 'T1 olvasása megelőzte T2 írását ugyanazon az elemen.', ['Élek', 'T1 → T2']),
    frame('r₂(B)', 'A B olvasásához még nincs B-n ütköző művelet.', ['Élek', 'T1 → T2']),
    frame('w₁(B)', 'A második konfliktus bezárja a ciklust. Ez az ütemezés nem konfliktus-sorosítható.', ['Élek', 'T1 → T2 → T1'])),
  branch('Várakozás', frame('Indulás', 'Mindkét elem szabad.', ['Zárak / várakozás', '∅ / ∅']),
    frame('X₁(A)', 'T1 kizárólagos zárat kap.', ['A / B', 'T1 / szabad']),
    frame('X₂(B)', 'B-t T2 birtokolja.', ['A / B', 'T1 / T2']),
    frame('T1 kéri B-t', 'T2 X-zára blokkolja a kérést.', ['Élek', 'T1 → T2'], ['A / B', 'T1 / T2']),
    frame('T2 kéri A-t', 'Mindkét fél a másikra vár: holtpont.', ['Élek', 'T1 → T2 → T1'], ['A / B', 'T1 / T2']),
    frame('T2 visszavonása', 'T2 kérelme megszűnik, B felszabadul.', ['A / B', 'T1 / szabad'], ['Élek', '∅']),
    frame('T1 megkapja B-t', 'A várakozó kérés teljesül.', ['A / B', 'T1 / T1'], ['Élek', '∅']))
], 'Ha minden tranzakció A, majd B sorrendben kér zárat, kialakul ez a ciklus?', 'T2 már A-nál vár, így B szabad marad T1 számára.')

const hierarchy = exercise('Szigorú 2PL és zárhierarchia', 'Egy tábla két sorral. A táblazár szándékot jelez, a konkrét konfliktust a sorzár is meghatározza.', [
  ...[false,true].map(release=>branch(release?'S(B) korai elengedése':'Növekvő fázis',
    frame('T1 kéri IX-et', 'Kizárólagos sorzárat tervez.', ['Táblazárak', 'T1: IX']),
    frame('T1 kéri X(A)-t', 'A módosításhoz kizárólagos sorzár kell.', ['A / B', 'T1:X / —']),
    frame('T2 kéri IS-t', 'IS és IX kompatibilis.', ['Táblazárak', 'T1:IX, T2:IS'], ['A / B', 'T1:X / —']),
    frame('T2 kéri S(B)-t', 'B-n nincs ütköző sorzár.', ['A / B', 'T1:X / T2:S']),
    ...(release?[frame('T2 elengedi S(B)-t','Az első feloldás elindítja a zsugorodó fázist.', ['A / B','T1:X / —'])]:[]),
    frame('T2 kéri S(A)-t', release?'A 2PL már nem enged új zárkérést.':'Az X(A) blokkolja a megosztott zárat.', ['Várakozólista',release?'Üres · kérés elutasítva':'T2:S(A)']),
    frame('T1 COMMIT', 'Szigorú 2PL-ben T1 eddig tartotta X(A)-t. Most feloldja a zárait.', ['T2 fázisa',release?'zsugorodó':'növekvő'], ['A / B',release?'— / —':'T2:S / T2:S'], ['Várakozólista','Üres'])))
], 'Elég a kompatibilis IS és IX a sikeres S(A)-hoz?', 'A sorzárnak is kompatibilisnek kell lennie, és T2-nek még szabad új zárat kérnie.')

const recovery = exercise('Helyreállítás naplóból', 'Egyszerű fizikai STEAL / NO FORCE modell, tartós WAL. A=100, B=50. T1: A 100→90, COMMIT. T2: B 50→60, CRASH.', [
  ...[[false,true],[false,false],[true,false],[true,true]].map(([a,b])=>{
    const diskA=a?90:100, diskB=b?60:50
    return branch('Lemezre került: '+([a?'A':'',b?'B':''].filter(Boolean).join(' és ')||'egyik sem'),
      frame('CRASH', 'A megmaradt lemezállapotot és a tartós naplót vizsgáljuk.', ['A / B',diskA+' / '+diskB], ['Napló','T1:A 100→90 · COMMIT₁ · T2:B 50→60']),
      frame('Elemzés', 'Csak T1-hez tartozik COMMIT.', ['Nyertes / vesztes','T1 / T2'], ['A / B',diskA+' / '+diskB]),
      frame('REDO ellenőrzése',a?'T1 hatása már a lemezen van.':'T1 végleges hatását helyre kell állítani.', ['A / B','90 / '+diskB]),
      frame('UNDO ellenőrzése',b?'A vesztes T2 lemezre jutott hatását visszavonjuk.':'A lemezen nincs T2-hatás, B már 50.', ['A / B','90 / 50']))
  })
], 'Miért kellhet REDO véglegesítés után?', 'NO FORCE esetén a commit nem kényszeríti ki az összes módosított adatlap kiírását.')

const versions = exercise('Verzióválasztás időbélyeggel', 'Többverziós időbélyeg-rendezés. X₂=8, R_TS(X₂)=4, X₉=11. Az olvasó a saját időbélyegénél nem újabb verziók legújabbját választja.', [
  branch('T5, T11, késői T4', frame('Verziólánc', 'A két verzió írási ideje 2 és 9.', ['Verziók','X₂=8 → X₉=11'], ['R_TS(X₂)','4']),
    frame('T5 olvas', '2 ≤ 5 < 9, ezért csak X₂ jelölt.', ['Választás','X₂ → 8'], ['R_TS(X₂)','max(4,5) = 5']),
    frame('T11 olvas', '2 és 9 is jelölt, a frissebb 9.', ['Választás','X₉ → 11'], ['R_TS(X₂) / R_TS(X₉)','5 / legalább 11']),
    frame('T4 írni próbál', 'A megfelelő előző verzió X₂. T5 már olvasta, az utólagos írás megsértené a sorrendet.', ['Ellenőrzés','R_TS(X₂) = 5 > 4'], ['Döntés','Elutasítás · nincs X₄'])),
  branch('Ellenpróba · X₄ már létezik',
    frame('Három végleges verzió', 'Ebben az önálló példában X₄ már T5 olvasása előtt létrejött.', ['Verziók','X₂=8 → X₄=10 → X₉=11']),
    frame('T5 jelöltjei', 'Csak az 5-nél nem nagyobb írási időbélyegek jöhetnek szóba.', ['Jelöltek','X₂ és X₄'], ['Kizárva','X₉']),
    frame('T5 választása', 'A megengedett verziók közül a frissebbet kell olvasni: max(2, 4) = 4.', ['Választás','X₄ → 10']))
], 'Melyiket olvasná T5, ha X₄ már előtte végleges lett volna?', 'A 2 és 4 időbélyegek közül a legnagyobb megengedett a 4, ezért X₄-et.')
for (const [i, run] of versions.branches.entries()) {
  const chain = i === 0 ? ['X₂','X₉'] : ['X₂','X₄','X₉']
  const selected = i === 0 ? [undefined,'X₂','X₉','X₂'] : [undefined,undefined,'X₄']
  run.frames.forEach((f, index) => {
    f.diagram = { levels: [chain], links: chain.slice(1).map((next,j) => [chain[j],next]), active: selected[index], directed: true }
  })
}
for (const [b,run] of graphs.branches.entries()) {
  run.frames.forEach((f,i) => {
    const links: [string,string][] = []
    if (b === 0 ? i >= 2 : i === 3 || i === 4) links.push(['T1','T2'])
    if (i === 4) links.push(['T2','T1'])
    f.diagram = { levels: [['T1','T2']], links, directed:true }
  })
}
export const transactions = [graphs,hierarchy,recovery,versions]
