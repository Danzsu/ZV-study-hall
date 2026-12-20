// The lazy slide viewer of the "Tervezési minták példákon" Proxy walkthrough: the first four decks of a course,
// opened once through SlideDeckProxy and once by loading every PdfSlideDeck up front.
export type DeckState = 'proxy' | 'loading' | 'loaded'

export type Deck = { title: string; megabytes: number; loadSeconds: number }

export const slideDecks: readonly Deck[] = [
  { title: '01 Bevezetés', megabytes: 6.2, loadSeconds: 1.2 },
  { title: '02 C# alapok', megabytes: 8.4, loadSeconds: 1.6 },
  { title: '03 Delegáltak', megabytes: 5.1, loadSeconds: 1.0 },
  { title: '04 Többszálúság', megabytes: 9.7, loadSeconds: 1.9 },
]

export type ProxyFrame = {
  code: string
  where: 'SlideBrowser' | 'SlideDeckProxy' | 'PdfSlideDeck'
  title: string
  description: string
  states: readonly DeckState[]
  active: number | null
  waitSeconds: number
  wasteful: boolean
}

export function proxyTrace(useProxy: boolean): ProxyFrame[] {
  const frames: ProxyFrame[] = []
  const states: DeckState[] = slideDecks.map(() => 'proxy')
  let waitSeconds = 0
  const push = (frame: Omit<ProxyFrame, 'states' | 'waitSeconds' | 'active' | 'wasteful'> & Partial<Pick<ProxyFrame, 'active' | 'wasteful'>>) =>
    frames.push({ active: null, wasteful: false, ...frame, states: [...states], waitSeconds })
  const load = (deck: number) => {
    states[deck] = 'loaded'
    waitSeconds += slideDecks[deck].loadSeconds
  }

  if (useProxy) {
    push({ code: 'decks = catalog.Select(e => new SlideDeckProxy(e.Path, e.Title));', where: 'SlideBrowser', title: 'A lista megnyitása',
      description: 'A böngésző minden paklihoz csak egy könnyű proxyt hoz létre: elérési út és cím, PDF még sehol. A lista azonnal megjelenik.' })
    push({ code: 'foreach (var deck in decks) list.Add(deck.Title);', where: 'SlideDeckProxy', title: 'A címek kiírása',
      description: 'A Title a katalógusból kapott címet adja vissza. Ehhez a proxynak nem kell betöltenie a valódi paklit.' })
    states[2] = 'loading'
    push({ code: 'realDeck ??= new PdfSlideDeck(path);', where: 'SlideDeckProxy', title: 'Első kattintás: betöltés', active: 2,
      description: 'A hallgató a Delegáltak pakli 5. oldalára kattint. A proxy realDeck mezője még null, ezért most hozza létre a PdfSlideDecket, amely beolvassa és feldolgozza a teljes fájlt.' })
    load(2)
    push({ code: 'return realDeck.RenderPage(5);', where: 'PdfSlideDeck', title: 'Továbbítás a valódi objektumnak', active: 2,
      description: 'A betöltés után a proxy egyszerűen továbbadja a hívást. A kliens ugyanazt az ISlideDeck interfészt hívta, a késleltetett betöltésből semmit sem lát.' })
    push({ code: 'decks[2].RenderPage(6);', where: 'SlideDeckProxy', title: 'Következő oldal: nincs újabb betöltés', active: 2,
      description: 'A realDeck már nem null, így a ??= nem fut le újra. A proxy rögtön továbbít, a 6. oldal azonnal megjelenik.' })
    states[0] = 'loading'
    push({ code: 'decks[0].RenderPage(1);', where: 'SlideDeckProxy', title: 'Másik pakli: csak az töltődik be', active: 0,
      description: 'A Bevezetés pakli most kell először, ezért a saját proxyja most tölti be. A másik két paklit senki nem nyitotta meg, azok proxyk maradnak.' })
    load(0)
    push({ code: '// a félév végén', where: 'SlideBrowser', title: 'Összegzés',
      description: 'Négy pakliból kettő került a memóriába, és mindkettő akkor, amikor a hallgató valóban rákattintott.' })
  } else {
    slideDecks.forEach((_, deck) => load(deck))
    push({ code: 'decks = catalog.Select(e => new PdfSlideDeck(e.Path));', where: 'PdfSlideDeck', title: 'A lista megnyitása', wasteful: true,
      description: 'Minden pakli konstruktora beolvassa a teljes PDF-et. A lista csak akkor jelenik meg, amikor mind a négy betöltődött; egy 14 paklis félévnél ez sokszoros várakozás.' })
    push({ code: 'foreach (var deck in decks) list.Add(deck.Title);', where: 'PdfSlideDeck', title: 'A címek kiírása',
      description: 'A címek most már rendelkezésre állnak, de csak azért, mert minden fájl a memóriában van.' })
    push({ code: 'decks[2].RenderPage(5);', where: 'PdfSlideDeck', title: 'Első kattintás', active: 2,
      description: 'Az oldal gyorsan megjelenik, hiszen a pakli már betöltve vár. Ezt a gyorsaságot az indításkori várakozás fizette meg.' })
    push({ code: 'decks[2].RenderPage(6);', where: 'PdfSlideDeck', title: 'Következő oldal', active: 2,
      description: 'Ugyanaz a pakli, szintén azonnal.' })
    push({ code: 'decks[0].RenderPage(1);', where: 'PdfSlideDeck', title: 'Másik pakli', active: 0,
      description: 'Ez is azonnali, mert ezt is előre betöltöttük.' })
    push({ code: '// a félév végén', where: 'SlideBrowser', title: 'Összegzés', wasteful: true,
      description: 'Négy pakliból kettőt nyitott meg a hallgató, a másik kettő feleslegesen foglalt memóriát és indítási időt.' })
  }
  return frames
}

export function loadedMegabytes(states: readonly DeckState[]) {
  return states.reduce((sum, state, deck) => state === 'loaded' ? sum + slideDecks[deck].megabytes : sum, 0)
}
