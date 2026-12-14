import { useEffect, useState } from 'react'
import { ChevronRight, Menu, Moon, Plane, Sun, X } from 'lucide-react'
import useTheme from './useTheme'
import { navigate } from './useRoute'

const LINKS = [
  { page: 'home', path: '', label: 'Explorar' },
  { page: 'roteiros', path: 'roteiros', label: 'Meus roteiros', count: true },
  { page: 'como-funciona', path: 'como-funciona', label: 'Como funciona' },
  { page: 'suporte', path: 'suporte', label: 'Suporte' },
]

export default function Navbar({ route, place, tripCount }) {
  const [scrolled, setScrolled] = useState(() => window.scrollY > 8)
  const [menu, setMenu] = useState(false)
  const [theme, toggleTheme] = useTheme()
  const dark = theme === 'dark'

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    if (!menu) return
    const onKey = (e) => e.key === 'Escape' && setMenu(false)
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [menu])

  const go = (path) => {
    setMenu(false)
    navigate(path)
  }

  const planTrip = () => {
    go('')
    setTimeout(() => document.querySelector('.city-search input')?.focus(), 350)
  }

  const overPhoto = !['suporte', 'roteiros'].includes(route.page) && !scrolled && !menu

  const isActive = (l) => !place && route.page === l.page

  return (
    <header className={`nav${scrolled || menu ? ' scrolled' : ''}${menu ? ' menu-open' : ''}${overPhoto ? ' over-photo' : ''}`}>
      <div className="container nav-inner">
        <button className="brand" onClick={() => go('')}>
          <Plane size={20} strokeWidth={1.75} className="brand-mark" />
          Travel Planner
        </button>

        <nav className="nav-links" aria-label="Principal">
          {LINKS.map((l) => (
            <button key={l.page} className={`nav-link${isActive(l) ? ' active' : ''}`} onClick={() => go(l.path)}>
              {l.label}
              {l.count && tripCount > 0 && <span className="nav-count">{tripCount}</span>}
            </button>
          ))}
        </nav>

        {place && (
          <div className="nav-place" title={place.name}>
            <ChevronRight size={15} />
            <span>{place.name}</span>
          </div>
        )}

        <div className="nav-actions">
          <button
            className="theme-toggle"
            onClick={toggleTheme}
            aria-label={dark ? 'Ativar modo claro' : 'Ativar modo escuro'}
            title={dark ? 'Modo claro' : 'Modo escuro'}
          >
            <span key={theme} className="theme-toggle-icon">
              {dark ? <Sun size={18} /> : <Moon size={18} />}
            </span>
          </button>
          <button className="btn btn-primary nav-cta" onClick={planTrip}>
            Planejar viagem
          </button>
          <button
            className="theme-toggle nav-burger"
            onClick={() => setMenu((m) => !m)}
            aria-label={menu ? 'Fechar menu' : 'Abrir menu'}
            aria-expanded={menu}
          >
            <span key={String(menu)} className="theme-toggle-icon">
              {menu ? <X size={18} /> : <Menu size={18} />}
            </span>
          </button>
        </div>
      </div>

      {menu && (
        <>
          <div className="nav-scrim" onClick={() => setMenu(false)} />
          <nav className="nav-drawer" aria-label="Menu">
            {LINKS.map((l, i) => (
              <button
                key={l.page}
                className={`nav-drawer-link${isActive(l) ? ' active' : ''}`}
                style={{ '--i': i }}
                onClick={() => go(l.path)}
              >
                {l.label}
                {l.count && tripCount > 0 && <span className="nav-count">{tripCount}</span>}
              </button>
            ))}
            <button className="btn btn-primary nav-drawer-cta" onClick={planTrip}>
              Planejar viagem
            </button>
          </nav>
        </>
      )}
    </header>
  )
}
