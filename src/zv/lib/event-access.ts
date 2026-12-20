// The Logger/App example of the C# chapter, once with a plain public delegate field and once with an event.
export type Handler = 'WriteConsole' | 'fileListener.WriteToFile'

export type EventFrame = {
  code: string
  where: 'App' | 'Logger' | 'Kívülről'
  title: string
  description: string
  handlers: readonly Handler[]
  delivered: readonly Handler[]
  rejected: boolean
  harm: boolean
}

export function eventTrace(isEvent: boolean): EventFrame[] {
  const frames: EventFrame[] = []
  let handlers: Handler[] = []
  const push = (frame: Omit<EventFrame, 'handlers' | 'delivered' | 'rejected' | 'harm'> & Partial<Pick<EventFrame, 'delivered' | 'rejected' | 'harm'>>) =>
    frames.push({ delivered: [], rejected: false, harm: false, ...frame, handlers: [...handlers] })
  const field = isEvent ? 'public event LogHandler Log;' : 'public LogHandler Log;'

  push({ code: field, where: 'Logger', title: 'Kezdőállapot', description: isEvent
    ? 'Az event kulcsszó a delegáltmezőt beburkolja: kívülről csak a += és a -= érhető el, az értékadás és a hívás csak a Loggeren belül.'
    : 'Sima publikus delegáltmező: bárki olvashatja, felülírhatja és meghívhatja.' })
  handlers = ['WriteConsole']
  push({ code: 'log.Log += WriteConsole;', where: 'App', title: 'Feliratkozás', description: 'Az App a saját metódusát fűzi a híváslistára. Ez mindkét változatban megengedett.' })
  handlers = ['WriteConsole', 'fileListener.WriteToFile']
  push({ code: 'log.Log += fileListener.WriteToFile;', where: 'App', title: 'Második feliratkozó', description: 'A fájlba író kezelő a lista végére kerül.' })
  push({ code: 'Log?.Invoke(msg);  // a WriteLine-ban', where: 'Logger', title: 'Elsütés belülről', delivered: [...handlers],
    description: 'A Logger a saját WriteLine metódusában süti el az eseményt. A kezelők a feliratkozás sorrendjében futnak.' })

  if (isEvent) {
    push({ code: 'log.Log("hamis üzenet");', where: 'Kívülről', title: 'Kívülről nem süthető el', rejected: true,
      description: 'Fordítási hiba (CS0070): az esemény a deklaráló osztályon kívül csak += vagy -= bal oldalán állhat.' })
    push({ code: 'log.Log = null;', where: 'Kívülről', title: 'Kívülről nem írható felül', rejected: true,
      description: 'Ugyanez a fordítási hiba. A feliratkozók listáját más osztály nem törölheti.' })
  } else {
    push({ code: 'log.Log("hamis üzenet");', where: 'Kívülről', title: 'Hamis elsütés', delivered: [...handlers], harm: true,
      description: 'Bármely osztály meghívhatja a mezőt, így a feliratkozók olyan üzenetet kapnak, amelyet a Logger sosem küldött.' })
    handlers = []
    push({ code: 'log.Log = null;', where: 'Kívülről', title: 'Felülírt lista', harm: true,
      description: 'Egyetlen értékadás minden más feliratkozót eltávolít. Ezt akadályozza meg az event kulcsszó.' })
  }

  if (handlers.length) {
    handlers = ['fileListener.WriteToFile']
    push({ code: 'log.Log -= WriteConsole;', where: 'App', title: 'Leiratkozás', description: 'A -= csak a saját bejegyzést veszi ki.' })
    handlers = []
    push({ code: 'log.Log -= fileListener.WriteToFile;', where: 'App', title: 'Üres lista', description: 'Az utolsó leiratkozás után a mező értéke null.' })
  }
  push({ code: 'Log?.Invoke(msg);  // a WriteLine-ban', where: 'Logger', title: 'Elsütés feliratkozó nélkül',
    description: 'Feliratkozó nélkül a mező null. A ?. (vagy az if (Log != null)) miatt nem keletkezik NullReferenceException, egyszerűen nem történik semmi.' })
  return frames
}
