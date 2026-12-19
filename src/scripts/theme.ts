const root = document.documentElement

document.getElementById('theme-toggle')?.addEventListener('click', () => {
  root.dataset.theme = root.dataset.theme === 'arcade-dark' ? 'arcade-light' : 'arcade-dark'
  localStorage.setItem('zv-theme', root.dataset.theme)
  document.dispatchEvent(new CustomEvent('zv:theme'))
})

export {}
