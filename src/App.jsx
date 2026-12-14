import { useEffect, useState } from 'react'
import Navbar from './components/Navbar'
import Home from './components/Home'
import Destination from './components/Destination'
import Support from './components/Support'
import Trips from './components/Trips'
import useRoute, { navigate } from './components/useRoute'
import { addDays, toISO } from './utils/time'
import './App.css'

const STORAGE_KEY = 'roteiro:state:v2'

const loadState = () => {
  try {
    const s = JSON.parse(localStorage.getItem(STORAGE_KEY))
    if (s?.plans) {
      if (s.current && !window.location.hash) window.location.hash = `#/destino/${s.current}`
      return { plans: s.plans }
    }
  } catch {
    return { plans: {} }
  }
  return { plans: {} }
}

const newPlan = (place) => {
  const start = addDays(toISO(new Date()), 30)
  return { place, start, end: addDays(start, 3), selected: [], events: [], updatedAt: Date.now() }
}

export default function App() {
  const [state, setState] = useState(loadState)
  const route = useRoute()

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  }, [state])

  useEffect(() => {
    if (route.page === 'como-funciona') {
      requestAnimationFrame(() => document.getElementById('como-funciona')?.scrollIntoView({ behavior: 'smooth' }))
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }
  }, [route.page, route.id])

  const plan = route.page === 'destino' ? state.plans[route.id] : null

  const openPlace = (place) => {
    setState((s) => (s.plans[place.id] ? s : { plans: { ...s.plans, [place.id]: newPlan(place) } }))
    navigate(`destino/${place.id}`)
  }

  const updatePlan = (fn) =>
    setState((s) => {
      const p = s.plans[route.id]
      return { plans: { ...s.plans, [route.id]: { ...p, ...fn(p), updatedAt: Date.now() } } }
    })

  const deletePlan = (id) =>
    setState((s) => {
      const plans = { ...s.plans }
      delete plans[id]
      return { plans }
    })

  let page
  if (plan) page = <Destination key={plan.place.id} plan={plan} onUpdate={updatePlan} />
  else if (route.page === 'suporte') page = <Support />
  else if (route.page === 'roteiros') page = <Trips plans={state.plans} onOpen={openPlace} onDelete={deletePlan} />
  else page = <Home plans={state.plans} onOpen={openPlace} onDelete={deletePlan} />

  return (
    <>
      <Navbar route={route} place={plan?.place} tripCount={Object.keys(state.plans).length} />
      {page}
      <footer className="footer">
        <div className="container footer-inner">
          <span>Travel Planner · Planejador de viagens</span>
          <nav className="footer-links" aria-label="Rodapé">
            <a href="#/">Explorar</a>
            <a href="#/roteiros">Meus roteiros</a>
            <a href="#/suporte">Suporte</a>
          </nav>
          <span>
            Dados:{' '}
            <a href="https://www.wikidata.org" target="_blank" rel="noreferrer">Wikidata</a>,{' '}
            <a href="https://pt.wikipedia.org" target="_blank" rel="noreferrer">Wikipédia</a> e{' '}
            <a href="https://open-meteo.com" target="_blank" rel="noreferrer">Open-Meteo</a>
          </span>
        </div>
      </footer>
    </>
  )
}
