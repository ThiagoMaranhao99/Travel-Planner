import { useEffect, useState } from 'react'

const KEY = 'roteiro:theme'
const media = () => window.matchMedia('(prefers-color-scheme: dark)')

const apply = (theme, animate) => {
  const root = document.documentElement
  if (animate) {
    root.classList.add('theme-switching')
    setTimeout(() => root.classList.remove('theme-switching'), 500)
  }
  root.dataset.theme = theme
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#0e1213' : '#ffffff')
}

export default function useTheme() {
  const [theme, setTheme] = useState(() => document.documentElement.dataset.theme || (media().matches ? 'dark' : 'light'))

  useEffect(() => {
    const mq = media()
    const onChange = (e) => {
      if (localStorage.getItem(KEY)) return
      const next = e.matches ? 'dark' : 'light'
      apply(next, true)
      setTheme(next)
    }
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  const toggle = () => {
    const next = theme === 'dark' ? 'light' : 'dark'
    localStorage.setItem(KEY, next)
    apply(next, true)
    setTheme(next)
  }

  return [theme, toggle]
}
