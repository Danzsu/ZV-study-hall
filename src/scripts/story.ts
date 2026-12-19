// Scroll stories: the step in the middle of the viewport drives the sticky figure.
// "Léptetés kézzel" switches to buttons for readers who prefer their own pace.
for (const story of document.querySelectorAll<HTMLElement>('.story')) {
  const steps = [...story.querySelectorAll<HTMLElement>('.story-step')]
  const dots = [...story.querySelectorAll<HTMLElement>('.story-dots i')]
  const frames = [...story.querySelectorAll<HTMLElement>('[data-frame]')]
  const prev = story.querySelector<HTMLButtonElement>('.story-prev')!
  const next = story.querySelector<HTMLButtonElement>('.story-next')!
  const toggle = story.querySelector<HTMLButtonElement>('.story-mode')!
  let current = -1

  const setStep = (index: number) => {
    if (index === current) return
    current = index
    steps.forEach((step, i) => step.classList.toggle('active', i === index))
    dots.forEach((dot, i) => dot.classList.toggle('on', i <= index))
    frames.forEach((frame, i) => frame.classList.toggle('on', i === index))
    const count = story.querySelector('.story-count')
    if (count) count.textContent = `${index + 1} / ${steps.length}`
    story.dispatchEvent(new CustomEvent('story:step', { detail: index }))
  }

  const observer = new IntersectionObserver(entries => {
    if (story.classList.contains('manual')) return
    for (const entry of entries) if (entry.isIntersecting) setStep(steps.indexOf(entry.target as HTMLElement))
  }, { rootMargin: '-45% 0px -45% 0px' })
  steps.forEach(step => observer.observe(step))

  toggle.addEventListener('click', () => {
    const manual = story.classList.toggle('manual')
    toggle.textContent = manual ? 'Görgetős mód' : 'Léptetés kézzel'
    prev.hidden = next.hidden = !manual
    if (manual) setStep(Math.max(current, 0))
  })
  prev.addEventListener('click', () => setStep(Math.max(0, current - 1)))
  next.addEventListener('click', () => setStep(Math.min(steps.length - 1, current + 1)))
  setStep(0)
}

export {}
