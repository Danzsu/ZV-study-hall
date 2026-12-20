// Clicking a figure (image or rendered Mermaid diagram) shows it enlarged in a dialog on the same page.
const dialog = document.createElement('dialog')
dialog.className = 'zoom'
dialog.setAttribute('aria-label', 'Nagyított ábra')
document.body.append(dialog)

function open(content: Element, caption: string) {
  const close = document.createElement('button')
  close.type = 'button'
  close.className = 'zoom-close'
  close.textContent = '×'
  close.setAttribute('aria-label', 'Bezárás')
  const figure = document.createElement('figure')
  figure.append(content)
  if (caption) {
    const text = document.createElement('figcaption')
    text.textContent = caption
    figure.append(text)
  }
  dialog.replaceChildren(close, figure)
  dialog.showModal()
}

document.addEventListener('click', event => {
  const target = event.target as Element
  const source = target.closest('.figure')
  const caption = source?.querySelector('figcaption')?.textContent?.trim() ?? ''

  const link = target.closest<HTMLAnchorElement>('a.figure-zoom')
  if (link) {
    event.preventDefault()
    const image = link.querySelector('img')!.cloneNode() as HTMLImageElement
    image.removeAttribute('loading')
    open(image, caption)
    return
  }
  const diagram = target.closest('.diagram-canvas')?.querySelector('svg')
  if (diagram) {
    const copy = diagram.cloneNode(true) as SVGElement
    copy.style.maxWidth = ''
    copy.removeAttribute('width')
    open(copy, caption)
  }
})

// A click on the backdrop or the close button closes the dialog; Escape is handled by the browser.
dialog.addEventListener('click', event => {
  const target = event.target as Element
  if (target === dialog || target.closest('.zoom-close')) dialog.close()
})

export {}
