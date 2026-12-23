// The menu between a deck and its round. It remembers the last choice, so that Enter is enough next time.
import { parseChoice, type CardKind, type Choice } from '../../lib/card-round'

const CHOICE_KEY = 'zv-cards-choice'
const START = 'start'

type Deck = { slug: string; title: string }
type MenuOptions = {
  /** How many cards of a kind the deck has, and how many of them are known. */
  statusOf: (deck: string, kind: CardKind) => { total: number; known: number }
  onStart: (deck: string, choice: Choice) => void
  onCancel?: () => void
}

export function createCardMenu({ statusOf, onStart, onCancel }: MenuOptions) {
  const dialog = document.getElementById('card-menu') as HTMLDialogElement
  const form = dialog.querySelector('form')!
  const input = (name: string, value: string | number) => form.querySelector<HTMLInputElement>(`input[name="${name}"][value="${value}"]`)!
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
    dialog.returnValue = ''
    dialog.showModal()
    tile.focus({ preventScroll: true })
  }

  dialog.addEventListener('close', () => {
    if (dialog.returnValue !== START) return onCancel?.()
    const chosen = new FormData(form)
    const choice = { kind: chosen.get('kind') as CardKind, size: Number(chosen.get('size')) }
    saveChoice(choice)
    onStart(deck, choice)
  })
  dialog.addEventListener('click', event => {
    if (event.target === dialog || (event.target as Element).closest('#card-menu-close')) dialog.close()
  })

  return { open }
}
