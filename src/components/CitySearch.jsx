import { useEffect, useRef, useState } from 'react'
import { LoaderCircle, Search } from 'lucide-react'
import { searchCities } from '../api/places'

const fmtPop = (n) =>
  n >= 1_000_000
    ? `${(n / 1_000_000).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} mi hab.`
    : n >= 1000
      ? `${Math.round(n / 1000).toLocaleString('pt-BR')} mil hab.`
      : ''

export default function CitySearch({ onSelect }) {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState({ q: '', list: [], loading: false, error: false })
  const [active, setActive] = useState(0)
  const [open, setOpen] = useState(false)
  const boxRef = useRef(null)

  const q = query.trim()

  useEffect(() => {
    if (q.length < 2) return
    const ctrl = new AbortController()
    const timer = setTimeout(() => {
      setResults((r) => ({ ...r, loading: true }))
      searchCities(q, ctrl.signal)
        .then((list) => {
          setResults({ q, list, loading: false, error: false })
          setActive(0)
        })
        .catch((e) => {
          if (e.name !== 'AbortError') setResults({ q, list: [], loading: false, error: true })
        })
    }, 280)
    return () => {
      clearTimeout(timer)
      ctrl.abort()
    }
  }, [q])

  useEffect(() => {
    const close = (e) => !boxRef.current?.contains(e.target) && setOpen(false)
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [])

  const list = q.length >= 2 ? results.list : []
  const showDropdown = open && q.length >= 2

  const choose = (place) => {
    setOpen(false)
    setQuery('')
    onSelect(place)
  }

  const onKeyDown = (e) => {
    if (!list.length) return
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActive((i) => (i + 1) % list.length)
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActive((i) => (i - 1 + list.length) % list.length)
    } else if (e.key === 'Enter') {
      e.preventDefault()
      choose(list[active] ?? list[0])
    } else if (e.key === 'Escape') {
      setOpen(false)
    }
  }

  return (
    <div className="city-search" ref={boxRef}>
      <div className="city-search-field">
        <Search size={20} className="city-search-icon" />
        <input
          value={query}
          onChange={(e) => {
            setQuery(e.target.value)
            setOpen(true)
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKeyDown}
          placeholder="Para onde você vai?"
          aria-label="Buscar destino"
          role="combobox"
          aria-expanded={showDropdown}
        />
        {results.loading && <LoaderCircle size={18} className="spin city-search-loader" />}
      </div>

      {showDropdown && (
        <ul className="city-results" role="listbox">
          {list.map((p, i) => (
            <li key={p.id} role="option" aria-selected={i === active}>
              <button
                className={i === active ? 'active' : ''}
                onMouseEnter={() => setActive(i)}
                onClick={() => choose(p)}
              >
                <span className="city-result-text">
                  <b>{p.name}</b>
                  <small>{[p.admin1, p.country].filter(Boolean).join(', ')}</small>
                </span>
                <span className="city-result-pop">{fmtPop(p.pop)}</span>
              </button>
            </li>
          ))}
          {!results.loading && results.q === q && !list.length && (
            <li className="city-results-empty">
              {results.error ? 'Não foi possível buscar agora. Tente novamente.' : `Nenhuma cidade encontrada para “${q}”.`}
            </li>
          )}
        </ul>
      )}
    </div>
  )
}
