// The menu between a deck and its round. It remembers the last choice, so that Enter is enough next time.
import { MIXED, parseChoice, type CardKind, type Choice } from '../../lib/card-round'

const CHOICE_KEY = 'zv-cards-choice'
const START = 'start'

type Deck = { slug: string; title: string }
type MenuOptions = {
  /** How many cards of a kind the deck has, how many of them are known, and how many have a saved answer. */
  statusOf: (deck: string, kind: CardKind) => { total: number; known: number; answered: number }
  /** Forgets the saved answers to a kind of card in the deck. */
  onReset: (deck: string, kind: CardKind) => void
  onStart: (deck: string, choice: Choice) => void
  onCancel?: () => void
}

export function createCardMenu({ statusOf, onReset, onStart, onCancel }: MenuOptions) {
  const dialog = document.getElementById('card-menu') as HTMLDialogElement
  const form = dialog.querySelector('form')!
  const input = (name: string, value: string | number) => form.querySelector<HTMLInputElement>(`input[name="${name}"][value="${value}"]`)!
  const find = <T extends HTMLElement>(selector: string) => form.querySelector<T>(selector)!
  const resetButton = find<HTMLButtonElement>('#card-menu-reset')
  const startButton = find<HTMLButtonElement>('#card-menu-start')
  const foot = find('.menu-foot')
  const question = find('.reset-question')
  let deck = ''
  let remembered: string | null = null

  function loadChoice(): Choice {
    try { remembered = localStorage.getItem(CHOICE_KEY) } catch { /* storage is blocked: remember within the page */ }
    return parseChoice(remembered)
  }
  function saveChoice(choice: Choice) {
    remembered = JSON.stringify(choice)
    try { localStorage.setItem(CHOICE_KEY, remembered) } catch { /* see loadChoice */ }
  }

  function showStatus(kind: CardKind) {
    const { total, known } = statusOf(deck, kind)
    const tile = input('kind', kind)
    const label = tile.closest('label')!
    tile.disabled = !total
    label.querySelector('[data-status]')!.innerHTML = total
      ? `<span class="wide-only">${total} kártyából ${known} megy</span><span class="narrow-only">${known}/${total} megy</span>`
      : 'Készül'
    label.querySelector<HTMLElement>('[data-bar]')!.style.width = `${total ? (known / total) * 100 : 0}%`
  }

  const chosenKind = () => new FormData(form).get('kind') as CardKind
  const focusKind = () => input('kind', chosenKind()).focus({ preventScroll: true })

  /** The question takes the place of the start button, so that Enter cannot start a round meanwhile. */
  function askReset(asking: boolean) {
    const { answered } = statusOf(deck, chosenKind())
    foot.hidden = asking
    question.hidden = !asking
    startButton.disabled = asking
    resetButton.hidden = asking || !answered
    if (!asking) return
    find('#card-reset-text').textContent = `${answered} ${chosenKind() === 'theory' ? 'elméleti kártya' : 'feladatkártya'}`
      + `${deck === MIXED ? ' az összes tárgyból' : ''} újra olyan lesz, mintha még nem láttad volna.`
    find('#card-reset-no').focus({ preventScroll: true })
  }

  function open({ slug, title }: Deck) {
    deck = slug
    dialog.dataset.deck = slug
    dialog.querySelector('h2')!.textContent = title
    showStatus('theory')
    showStatus('method')
    const { kind, size } = loadChoice()
    const wanted = input('kind', kind)
    const tile = wanted.disabled ? input('kind', 'theory') : wanted
    tile.checked = true
    input('size', size).checked = true
    askReset(false)
    dialog.returnValue = ''
    dialog.showModal()
    tile.focus({ preventScroll: true })
  }

  dialog.addEventListener('close', () => {
    if (dialog.returnValue !== START) return onCancel?.()
    const choice = { kind: chosenKind(), size: Number(new FormData(form).get('size')) }
    saveChoice(choice)
    onStart(deck, choice)
  })
  form.addEventListener('change', () => askReset(false))
  resetButton.addEventListener('click', () => askReset(true))
  find('#card-reset-no').addEventListener('click', () => { askReset(false); focusKind() })
  find('#card-reset-yes').addEventListener('click', () => {
    onReset(deck, chosenKind())
    showStatus(chosenKind())
    askReset(false)
    focusKind()
  })
  // Escape steps back from the question first.
  dialog.addEventListener('cancel', event => {
    if (question.hidden) return
    event.preventDefault()
    askReset(false)
    focusKind()
  })
  dialog.addEventListener('click', event => {
    if (event.target === dialog || (event.target as Element).closest('#card-menu-close')) dialog.close()
  })

  return { open }
}
