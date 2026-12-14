import { useEffect, useMemo, useRef, useState } from 'react'
import {
  CircleAlert,
  MapPin,
  RotateCw,
  Search,
} from 'lucide-react'
import { getAttractions, getCityInfo, getWeather } from '../api/places'
import { CATEGORIES } from '../data/categories'
import { MAX_TRIP_DAYS, addDays, toHHMM, toMin, tripDays } from '../utils/time'
import { bestTimeLabel, buildICS, generateSchedule, makeContext, windowFor } from '../utils/schedule'
import AttractionCard, { AttractionSkeleton } from './AttractionCard'
import AttractionDrawer from './AttractionDrawer'
import CalendarView from './CalendarView'
import EventModal from './EventModal'
import Toast from './Toast'

const uid = () => Math.random().toString(36).slice(2, 10)
const NO_WEATHER = {}

export default function Destination({ plan, onUpdate }) {
  const { place } = plan
  const [attr, setAttr] = useState({ status: 'loading', list: [] })
  const [reload, setReload] = useState(0)
  const [info, setInfo] = useState(null)
  const [weather, setWeather] = useState({ key: '', data: {} })
  const [tab, setTab] = useState('atracoes')
  const [filter, setFilter] = useState('todas')
  const [search, setSearch] = useState('')
  const [detail, setDetail] = useState(null)
  const [modal, setModal] = useState(null)
  const [notice, setNotice] = useState(null)
  const [toast, setToast] = useState(null)
  const tabsRef = useRef(null)

  useEffect(() => {
    let alive = true
    getAttractions(place)
      .then((list) => alive && setAttr({ status: 'ready', list }))
      .catch(() => alive && setAttr({ status: 'error', list: [] }))
    return () => {
      alive = false
    }
  }, [place, reload])

  useEffect(() => {
    let alive = true
    getCityInfo(place)
      .then((i) => alive && setInfo(i))
      .catch(() => { })
    return () => {
      alive = false
    }
  }, [place])

  const weatherKey = `${plan.start}|${plan.end}`
  useEffect(() => {
    let alive = true
    getWeather(place, plan.start, plan.end)
      .then((data) => alive && setWeather({ key: weatherKey, data }))
      .catch(() => { })
    return () => {
      alive = false
    }
  }, [place, plan.start, plan.end, weatherKey])

  const days = useMemo(() => tripDays(plan.start, plan.end), [plan.start, plan.end])
  const weatherData = weather.key === weatherKey ? weather.data : NO_WEATHER
  const ctx = useMemo(() => makeContext(place, days, weatherData), [place, days, weatherData])
  const byId = useMemo(() => Object.fromEntries(attr.list.map((a) => [a.id, a])), [attr.list])
  const scheduled = useMemo(() => new Set(plan.events.map((e) => e.attractionId)), [plan.events])

  const counts = useMemo(() => {
    const c = {}
    for (const a of attr.list) c[a.cat] = (c[a.cat] ?? 0) + 1
    return c
  }, [attr.list])

  const norm = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
  const visible = attr.list.filter(
    (a) => (filter === 'todas' || a.cat === filter) && (!search || norm(a.name).includes(norm(search))),
  )

  const notify = (msg) => setToast({ id: uid(), msg })

  const toggleSelected = (id) =>
    onUpdate((p) => ({
      selected: p.selected.includes(id) ? p.selected.filter((x) => x !== id) : [...p.selected, id],
    }))

  const openAdd = (a) => {
    const date = days[0]
    const [from] = windowFor(a, date, ctx)
    setModal({
      id: uid(),
      attractionId: a.id,
      title: a.name,
      cat: a.cat,
      date,
      start: toHHMM(from),
      end: toHHMM(from + a.dur),
    })
  }

  const openNew = (date, start = '09:00') =>
    setModal({ id: uid(), attractionId: null, title: '', cat: null, date, start, end: toHHMM(toMin(start) + 60) })

  const autoGenerate = () => {
    if (!days.length || attr.status !== 'ready') return
    const chosen = plan.selected.length ? attr.list.filter((a) => plan.selected.includes(a.id)) : attr.list
    const custom = plan.events.filter((e) => !e.attractionId)
    const { events, unscheduled } = generateSchedule(chosen, days, custom, ctx)
    onUpdate(() => ({ events: [...custom, ...events] }))
    setNotice({ id: uid(), count: events.length, days: days.length, unscheduled, all: !plan.selected.length })
    setTab('calendario')
    requestAnimationFrame(() => tabsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }))
  }

  const saveEvent = (ev) => {
    const exists = plan.events.some((e) => e.id === ev.id)
    onUpdate((p) => ({ events: exists ? p.events.map((e) => (e.id === ev.id ? ev : e)) : [...p.events, ev] }))
    setModal(null)
    notify(exists ? 'Atividade atualizada' : `${ev.title} adicionado ao roteiro`)
  }

  const removeEvent = (id) => {
    onUpdate((p) => ({ events: p.events.filter((e) => e.id !== id) }))
    setModal(null)
    notify('Atividade removida')
  }

  const exportICS = () => {
    const blob = new Blob([buildICS(plan.events, place)], { type: 'text/calendar;charset=utf-8' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `roteiro-${place.name.toLowerCase().replace(/\s+/g, '-')}.ics`
    a.click()
    URL.revokeObjectURL(a.href)
    notify('Arquivo .ics exportado')
  }

  const firstSunset = days[0] && ctx.sun[days[0]]

  return (
    <main className="page destination">
      <section className="dest-hero">
        {info?.image && (
          <img className="dest-hero-img" src={info.image} alt="" onLoad={(e) => e.currentTarget.classList.add('loaded')} />
        )}
        <div className="dest-hero-shade" />
        <div className="container dest-hero-inner fade-up">
          <span className="dest-hero-loc">
            {[place.admin1, place.country].filter(Boolean).join(', ')}
          </span>
          <h1>{place.name}</h1>
          {info?.extract && <p className="dest-hero-text">{info.extract}</p>}
          <div className="dest-hero-stats">
            <span>
              {attr.status === 'ready' ? `${attr.list.length} atrações` : 'Carregando atrações'}
            </span>
            {firstSunset && (
              <span>
                Pôr do sol às {toHHMM(firstSunset.sunset)}
              </span>
            )}
            {info?.url && (
              <a href={info.url} target="_blank" rel="noreferrer">
                Wikipédia
              </a>
            )}
          </div>
        </div>
      </section>

      <div className="trip-bar-wrap">
        <div className="container">
          <div className="trip-bar">
            <label className="field">
              <span>Ida</span>
              <input
                type="date"
                value={plan.start}
                onChange={(e) => {
                  const start = e.target.value
                  if (!start) return
                  onUpdate((p) => {
                    const len = Math.max(tripDays(p.start, p.end).length - 1, 0)
                    return { start, end: addDays(start, len) }
                  })
                }}
              />
            </label>
            <label className="field">
              <span>Volta</span>
              <input
                type="date"
                value={plan.end}
                min={plan.start}
                max={addDays(plan.start, MAX_TRIP_DAYS - 1)}
                onChange={(e) => e.target.value && onUpdate(() => ({ end: e.target.value }))}
              />
            </label>
            <div className="trip-summary">
              <b>{days.length}</b> {days.length === 1 ? 'dia' : 'dias'}
              <span className="dot" />
              {plan.selected.length ? (
                <>
                  <b>{plan.selected.length}</b> {plan.selected.length === 1 ? 'selecionada' : 'selecionadas'}
                </>
              ) : (
                'Todas as atrações'
              )}
            </div>
            <button
              className="btn btn-primary btn-lg"
              onClick={autoGenerate}
              disabled={!days.length || attr.status !== 'ready'}
            >
              Gerar roteiro
            </button>
          </div>
        </div>
      </div>

      <div className="container">
        <div ref={tabsRef} className="tabs" role="tablist" style={{ '--tab': tab === 'atracoes' ? 0 : 1 }}>
          <button role="tab" aria-selected={tab === 'atracoes'} className={tab === 'atracoes' ? 'active' : ''} onClick={() => setTab('atracoes')}>
            Atrações
          </button>
          <button role="tab" aria-selected={tab === 'calendario'} className={tab === 'calendario' ? 'active' : ''} onClick={() => setTab('calendario')}>
            Calendário
            {plan.events.length > 0 && <span className="tab-count">{plan.events.length}</span>}
          </button>
          <span className="tabs-indicator" />
        </div>

        <div key={tab} className="tab-panel">
          {tab === 'atracoes' ? (
            <>
              <div className="toolbar">
                <div className="input-icon">
                  <Search size={17} />
                  <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Filtrar atrações" />
                </div>
                <div className="toolbar-actions">
                  {plan.selected.length > 0 && (
                    <button className="btn btn-ghost" onClick={() => onUpdate(() => ({ selected: [] }))}>
                      Limpar seleção
                    </button>
                  )}
                  <button
                    className="btn btn-ghost"
                    disabled={attr.status !== 'ready'}
                    onClick={() => onUpdate(() => ({ selected: visible.map((a) => a.id) }))}
                  >
                    Selecionar {filter === 'todas' && !search ? 'todas' : 'visíveis'}
                  </button>
                </div>
              </div>

              <div className="chips">
                <button className={`chip${filter === 'todas' ? ' active' : ''}`} onClick={() => setFilter('todas')}>
                  Todas <span>{attr.list.length}</span>
                </button>
                {Object.entries(CATEGORIES)
                  .filter(([k]) => counts[k])
                  .map(([k, c]) => (
                    <button
                      key={k}
                      className={`chip${filter === k ? ' active' : ''}`}
                      onClick={() => setFilter(k)}
                    >
                      {c.label} <span>{counts[k]}</span>
                    </button>
                  ))}
              </div>

              <p className="hint">
                Selecione as atrações que deseja visitar e clique em <b>Gerar roteiro</b>. Sem seleção, todas são
                consideradas.
              </p>

              {attr.status === 'loading' && (
                <>
                  <p className="loading-msg">
                    <span className="pulse-dot" /> Buscando as principais atrações de {place.name}...
                  </p>
                  <div className="attr-grid">
                    {Array.from({ length: 8 }, (_, i) => (
                      <AttractionSkeleton key={i} />
                    ))}
                  </div>
                </>
              )}

              {attr.status === 'error' && (
                <div className="empty-state">
                  <CircleAlert size={32} />
                  <h3>Não foi possível carregar as atrações</h3>
                  <p>O serviço de dados pode estar sobrecarregado. Tente novamente em instantes.</p>
                  <button
                    className="btn btn-primary"
                    onClick={() => {
                      setAttr({ status: 'loading', list: [] })
                      setReload((r) => r + 1)
                    }}
                  >
                    <RotateCw size={16} /> Tentar novamente
                  </button>
                </div>
              )}

              {attr.status === 'ready' && !attr.list.length && (
                <div className="empty-state">
                  <MapPin size={32} />
                  <h3>Nenhuma atração encontrada</h3>
                  <p>Ainda não há dados suficientes sobre atrações nesta região.</p>
                </div>
              )}

              {attr.status === 'ready' && attr.list.length > 0 && (
                <div className="attr-grid">
                  {visible.map((a, i) => (
                    <AttractionCard
                      key={a.id}
                      index={i}
                      rank={attr.list.indexOf(a) + 1}
                      attraction={a}
                      bestTime={days[0] ? bestTimeLabel(a, days[0], ctx) : null}
                      selected={plan.selected.includes(a.id)}
                      scheduled={scheduled.has(a.id)}
                      onToggle={() => toggleSelected(a.id)}
                      onAdd={() => openAdd(a)}
                      onOpen={() => setDetail(a)}
                    />
                  ))}
                  {!visible.length && <p className="muted">Nenhuma atração corresponde ao filtro.</p>}
                </div>
              )}

              <p className="disclaimer">
                Horários sugeridos com base no tipo de atração, no pôr do sol e na previsão do tempo. Confirme
                funcionamento e ingressos nos canais oficiais.
              </p>
            </>
          ) : (
            <CalendarView
              days={days}
              events={plan.events}
              byId={byId}
              ctx={ctx}
              notice={notice}
              onCloseNotice={() => setNotice(null)}
              onEdit={setModal}
              onNew={openNew}
              onGenerate={autoGenerate}
              canGenerate={attr.status === 'ready' && days.length > 0}
              onShowAttractions={() => setTab('atracoes')}
              onClear={() => {
                if (confirm('Remover todas as atividades do calendário?')) {
                  onUpdate(() => ({ events: [] }))
                  notify('Calendário limpo')
                }
              }}
              onExport={exportICS}
            />
          )}
        </div>
      </div>

      {detail && (
        <AttractionDrawer
          attraction={detail}
          rank={attr.list.indexOf(detail) + 1}
          bestTime={days[0] ? bestTimeLabel(detail, days[0], ctx) : null}
          selected={plan.selected.includes(detail.id)}
          scheduled={scheduled.has(detail.id)}
          onToggle={() => toggleSelected(detail.id)}
          onAdd={() => {
            setDetail(null)
            openAdd(detail)
          }}
          onClose={() => setDetail(null)}
        />
      )}

      {modal && (
        <EventModal
          event={modal}
          attraction={byId[modal.attractionId]}
          days={days}
          ctx={ctx}
          isNew={!plan.events.some((e) => e.id === modal.id)}
          onClose={() => setModal(null)}
          onSave={saveEvent}
          onRemove={() => removeEvent(modal.id)}
        />
      )}

      {toast && <Toast key={toast.id} message={toast.msg} onDone={() => setToast(null)} />}
    </main>
  )
}
