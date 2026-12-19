import { bookingJoinTrace, bookingRows, bookingRooms } from '../booking-join'
import { blockJoinCost } from '../block-join'
import { branch, exercise, frame } from './frames'

const active = bookingRows.filter(r => r.status === 'aktiv')
const ids = active.map(r => r.id).join(', ')
export const views = exercise('Szűrt, módosítható nézet', "aktiv_foglalasok: allapot = 'aktiv', WITH LOCAL CHECK OPTION. A felhasználó módosíthat.", [
  branch('101 töröltre állítása', frame('Alaptábla', 'A nézet csak az aktív sorokat mutatja.', ['Foglalások', bookingRows.map(r => r.id + ' ' + r.status).join(' · ')], ['Nézet', ids]),
    frame('UPDATE jelöltje', 'A változtatást először a nézet feltételével ellenőrizzük.', ['Előtte', '101 · aktiv'], ['Jelölt', '101 · torolt']),
    frame('CHECK OPTION', 'A jelölt sor kiesne a nézetből, a művelet elutasítva.', ['Alaptábla', '101 · aktiv'], ['Nézet', ids])),
], 'Elfogadható-e csak a 101 értékelését módosítani?', 'Igen, ha az UPDATE jogosultság megvan és a sor aktív marad.')

const joins = bookingRows.map(r => bookingRooms.find(room => room.id === r.room)!.name + '/' + r.id)
const matches = bookingJoinTrace('on').filtered.filter(r=>r.booking).map(r=>r.room.name+'/'+r.booking!.id)
export const rewrite = exercise('Szűrés és belső illesztés', 'Foglalas ⋈ Terem a teremazonosítón. A feltétel kizárólag a foglalás állapotát vizsgálja.', [
  branch('JOIN → szűrés', frame('Bemenet', 'Mind a négy foglalás belép az illesztésbe.', ['Foglalás', '101, 102, 103, 104'], ['Terv', 'Foglalás, Terem → JOIN → σ']),
    frame('Belső illesztés', 'Minden foglaláshoz létezik terem.', ['Sorok', joins.join(' · ')]),
    frame('Szűrés', 'A törölt 102-es sor kiesik.', ['Kimenet', matches.join(' · ')])),
  branch('Szűrés → JOIN', frame('Bemenet', 'A szűrést lejjebb visszük a tervfában.', ['Terv', 'Foglalás → σ; σ, Terem → JOIN']),
    frame('Aktív foglalások', 'A szükségtelen sor nem jut el az illesztésig.', ['JOIN bemenete', ids]),
    frame('Belső illesztés', 'Az eredmény ugyanaz, kevesebb foglalást illesztettünk.', ['Kimenet', matches.join(' · ')]))
], 'A LEFT JOIN jobb oldali aktív feltétele is szabadon áthelyezhető?', 'Nem. Az ON-ban szűrve Rába NULL-sora megmarad, a JOIN utáni WHERE-ben kiesik.')

const R=120, S=80, rows=2400, buffers=12
function blocks(outer: number, inner: number, name: string) {
  const {capacity,batches} = blockJoinCost(outer,inner,buffers)
  const run = branch(name, frame('Pufferkiosztás', 'Egy lap a belső olvasóé és egy a kimeneté.', ['Külső adag', capacity + ' lap'], ['Olvasás / írás', '0 / 0']),
    ...Array.from({length:batches}, (_,i) => {
      const loaded=Math.min(outer,(i+1)*capacity)
      return frame((i+1)+'. adag', 'A külső adag mellé a teljes belső relációt újraolvassuk.', ['Külső puffer', (i*capacity+1)+'–'+loaded+'. lap'], ['Belső pásztázások', String(i+1)], ['Olvasás / írás', (loaded+(i+1)*inner)+' / 0'])
    }))
  run.frames.forEach((f,i) => {
    f.reads = Math.min(outer,i*capacity) + i*inner
    f.writes = 0
  })
  return run
}
export const costs = exercise('JOIN-tervek lapműveletei', 'R: 120 lap és 2400 sor. S: 80 lap. M=12. Hideg puffer, a kimenet kiírását egyik költséghez sem számoljuk.', [
  blocks(R,S,'Blokkos · R kívül'), blocks(S,R,'Blokkos · S kívül'),
  branch('Sor alapú', frame('Külső olvasás', 'A külső R minden lapját egyszer olvassuk.', ['R', R+' lap']),
    frame('Belső pásztázás', 'Mind a 2400 sorhoz S minden lapja kell.', ['Belső olvasás', rows+' × '+S], ['Összes olvasás', String(R+rows*S)])),
  branch('Indexelt', frame('Külső olvasás', 'R minden sora indexpróbát indít.', ['R', R+' lap']),
    frame('Indexpróbák', 'Egy külső sorra átlagosan három olvasás jut.', ['Próbák', rows+' × 3'], ['Összes olvasás', String(R+rows*3)])),
  branch('Merge · rendezett', frame('Rendezett bemenetek', 'Mindkét bemenet már kulcssorrendben áll.', ['Költség eddig', '0']),
    frame('Összefésülés', 'Egyetlen egyidejű pásztázást feltételezünk.', ['Olvasás / írás', (R+S)+' / 0'])),
  branch('Merge · rendezni kell', frame('Kezdő futamok', 'A két külön rendezés 12 lapos adagokat olvas és rendezve kiír.', ['R / S futam', Math.ceil(R/buffers)+' / '+Math.ceil(S/buffers)], ['Olvasás / írás', '200 / 200']),
    frame('Materializált rendezés', 'Legfeljebb 11 bemeneti futam összefésülhető. Mindkét relációhoz egy menet elég.', ['Összes olvasás / írás', '400 / 400']),
    frame('JOIN', 'A két rendezett relációt beolvassuk.', ['Összes olvasás / írás', '600 / 400'], ['Összes I/O', '1000'])),
  branch('Partícionált hash', frame('Partícionálás · olvasás', 'Mindkét relációt ugyanazzal a hashfüggvénnyel osztjuk fel.', ['Olvasás / írás', '200 / 0']),
    frame('Partíciók kiírása', 'A párosítható partíciók lemezre kerülnek.', ['Olvasás / írás', '200 / 200']),
    frame('Építés és próba', 'A kisebb partíciók elférnek a memóriában. Minden partíciót egyszer olvasunk vissza.', ['Olvasás / írás', '400 / 200'], ['Összes I/O', '600']))
], 'R szűrés után csak 1 lap és 20 sor. Indexelt vagy blokkos terv olvas kevesebbet?', 'Indexelt: 1 + 20 × 3 = 61. Blokkos: 1 + 80 = 81.')
