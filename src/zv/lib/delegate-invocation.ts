// A multicast delegate's invocation list: each entry is a target object and a method.
export type Entry = { target: string | null; method: string }

export type DelegateFrame = {
  code: string
  title: string
  description: string
  list: readonly Entry[]
  calling: number | null
  called: readonly number[]
  failed: number | null
  output: readonly string[]
}

const log: Entry = { target: null, method: 'Logger.Write' }
const screen: Entry = { target: 'screen', method: 'Screen.Show' }
const file: Entry = { target: 'file', method: 'FileLog.Append' }

export function delegateTrace(screenThrows: boolean): DelegateFrame[] {
  const frames: DelegateFrame[] = []
  let list: Entry[] = []
  let output: string[] = []
  const push = (code: string, title: string, description: string, call: Partial<Pick<DelegateFrame, 'calling' | 'called' | 'failed'>> = {}) =>
    frames.push({ code, title, description, list: [...list], output: [...output], calling: null, called: [], failed: null, ...call })

  push('Action<string> notify = null;', 'Üres delegált', 'A változó még nem hivatkozik delegáltpéldányra, az értéke null.')
  list = [log]
  push('notify = Logger.Write;', 'Statikus metódus', 'Az első bejegyzés statikus metódus, ezért a Target értéke null: nincs objektum, amelyen a metódus futna.')
  list = [log, screen]
  push('notify += screen.Show;', 'Felvétel a listára', 'A += új delegáltpéldányt hoz létre, amelynek listája a régi lista és az új bejegyzés. A Target a screen objektum.')
  list = [log, screen, file]
  push('notify += file.Append;', 'Harmadik bejegyzés', 'A metódusok a felvétel sorrendjében kerülnek a listára.')

  const invoke = (message: string) => {
    const called: number[] = []
    for (let i = 0; i < list.length; i++) {
      const entry = list[i]
      const fails = screenThrows && entry === screen
      if (fails) {
        push(`notify("${message}");`, `${i + 1}. hívás: kivétel`, `A ${entry.method} kivételt dob. A hívás megszakad, a lista hátralévő elemei nem futnak le, a kivétel a hívóhoz jut.`,
          { calling: i, called: [...called], failed: i })
        return false
      }
      output.push(`${entry.method}("${message}")`)
      push(`notify("${message}");`, `${i + 1}. hívás`, `A delegált ugyanazon a szálon, sorban hívja a bejegyzéseket. Most a ${entry.method} fut${entry.target ? ` a ${entry.target} objektumon` : ', objektum nélkül'}.`,
        { calling: i, called: [...called] })
      called.push(i)
    }
    return true
  }

  if (!invoke('Kész')) return frames
  list = [log, file]
  push('notify -= screen.Show;', 'Eltávolítás', 'A -= a lista végéről keresve az első egyező bejegyzést veszi ki. A többi sorrendje nem változik.')
  output = []
  invoke('Újra')
  list = []
  push('notify -= Logger.Write; notify -= file.Append;', 'Üres lista', 'Az utolsó bejegyzés eltávolítása után a delegált értéke újra null.')
  push('notify?.Invoke("Vége");', 'Hívás null-ellenőrzéssel', 'A ?. operátor null esetén nem hív semmit. A sima notify("Vége") NullReferenceException-t dobna.')
  return frames
}
