// A button handler that downloads for three time units, while the user also drags the window and presses Cancel.
export type UiMode = 'blocking' | 'thread' | 'async'

export type UiFrame = {
  time: number
  title: string
  description: string
  ui: string
  worker: string | null
  queue: readonly string[]
  window: 'válaszol' | 'nem válaszol'
  label: string
}

export const uiModes: Record<UiMode, { label: string; code: string }> = {
  blocking: { label: 'Blokkoló gombkezelő', code: 'void OnLoad(...) {\n  string data = Download();   // 3 s\n  statusLabel.Text = data;\n}' },
  thread: { label: 'Háttérszál + BeginInvoke', code: 'void OnLoad(...) {\n  new Thread(() => {\n    string data = Download();\n    statusLabel.BeginInvoke(new Action(() => statusLabel.Text = data));\n  }) { IsBackground = true }.Start();\n}' },
  async: { label: 'async / await', code: 'async void OnLoad(...) {\n  string data = await DownloadAsync();\n  statusLabel.Text = data;\n}' },
}

export function uiTrace(mode: UiMode): UiFrame[] {
  const start = { time: 0, title: 'Kattintás a Letöltés gombra', ui: 'OnLoad indul', worker: null, queue: [], window: 'válaszol', label: '—',
    description: 'A UI-szál az üzenetsorból kiveszi a kattintást, és meghívja a gombkezelőt.' } as const
  if (mode === 'blocking') return [
    start,
    { time: 1, title: 'A UI-szál a letöltésben áll', ui: 'Download() fut', worker: null, queue: ['Átrajzolás'], window: 'nem válaszol', label: '—',
      description: 'A felhasználó arrébb húzza az ablakot. Az átrajzolási üzenet bekerül a sorba, de nincs, aki feldolgozza.' },
    { time: 2, title: 'Az üzenetek feltorlódnak', ui: 'Download() fut', worker: null, queue: ['Átrajzolás', 'Mégse kattintás'], window: 'nem válaszol', label: '—',
      description: 'A Mégse gomb sem reagál. A Windows egy idő után „Nem válaszol” feliratot tesz az ablakra.' },
    { time: 3, title: 'Letöltés kész, kezelő vége', ui: 'statusLabel.Text = data', worker: null, queue: ['Átrajzolás', 'Mégse kattintás'], window: 'nem válaszol', label: 'Kész',
      description: 'A gombkezelő most tér vissza. A feltorlódott üzenetek csak ezután kerülnek sorra.' },
    { time: 4, title: 'Késve feldolgozott üzenetek', ui: 'Átrajzolás, Mégse', worker: null, queue: [], window: 'válaszol', label: 'Kész',
      description: 'A Mégse kattintás a letöltés után érkezik meg, amikor már nincs mit megszakítani.' },
  ]
  if (mode === 'thread') return [
    start,
    { time: 1, title: 'A munka háttérszálon fut', ui: 'Átrajzolás', worker: 'Download() fut', queue: [], window: 'válaszol', label: '—',
      description: 'A gombkezelő elindítja a szálat és azonnal visszatér. A UI-szál szabad, rögtön átrajzolja az ablakot.' },
    { time: 2, title: 'A Mégse azonnal reagál', ui: 'Mégse kezelése', worker: 'Download() fut', queue: [], window: 'válaszol', label: '—',
      description: 'A kattintás feldolgozása nem vár a letöltésre. (A tényleges leállításhoz jelzőváltozó vagy CancellationToken kell.)' },
    { time: 3, title: 'BeginInvoke: frissítés a sorba', ui: 'üresjárat', worker: 'BeginInvoke(...)', queue: ['statusLabel frissítése'], window: 'válaszol', label: '—',
      description: 'A háttérszál nem nyúlhat a vezérlőhöz. A BeginInvoke a frissítést a UI-szál üzenetsorába teszi, és visszatér.' },
    { time: 4, title: 'A UI-szál frissít', ui: 'statusLabel.Text = data', worker: null, queue: [], window: 'válaszol', label: 'Kész',
      description: 'A vezérlőt az őt létrehozó szál írja. A háttérszál közben véget ért.' },
  ]
  return [
    start,
    { time: 1, title: 'await: a kezelő visszaadja a vezérlést', ui: 'Átrajzolás', worker: 'I/O folyamatban (nem kell hozzá szál)', queue: [], window: 'válaszol', label: '—',
      description: 'Az await a még nem kész Task-nál visszatér a hívóhoz. A UI-szál tovább dolgozza fel az üzeneteket.' },
    { time: 2, title: 'A Mégse azonnal reagál', ui: 'Mégse kezelése', worker: 'I/O folyamatban (nem kell hozzá szál)', queue: [], window: 'válaszol', label: '—',
      description: 'A felület végig válaszol, pedig a kód sorrendben olvasható, mint a blokkoló változat.' },
    { time: 3, title: 'A folytatás a UI-szálra kerül', ui: 'üresjárat', worker: null, queue: ['OnLoad folytatása'], window: 'válaszol', label: '—',
      description: 'Az I/O befejeződött. A szinkronizációs környezet az await utáni részt a UI-szál üzenetsorába teszi.' },
    { time: 4, title: 'Az await utáni sor fut', ui: 'statusLabel.Text = data', worker: null, queue: [], window: 'válaszol', label: 'Kész',
      description: 'A folytatás a UI-szálon fut, ezért írhatja a vezérlőt Invoke nélkül.' },
  ]
}
