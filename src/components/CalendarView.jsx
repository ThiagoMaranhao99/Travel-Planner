import { useMemo, useState } from 'react'
import {
  CalendarDays,
  CalendarPlus,
  Cloud,
  CloudDrizzle,
  CloudFog,
  CloudLightning,
  CloudRain,
  CloudSun,
  Download,
  Plus,
  Snowflake,
  Sun,
  Sunset,
  Trash2,
  TriangleAlert,
  X,
} from 'lucide-react'
import { categoryOf } from '../data/categories'
import { DAY_END, DAY_START, WEEKDAYS, WEEKDAYS_SHORT, fmtDate, toHHMM, toMin, weekday } from '../utils/time'
import { warningsFor } from '../utils/schedule'

const HOUR_H = 60

const WEATHER = [
  [[0], Sun, 'Céu limpo', '#f59e0b'],
  [[1, 2], CloudSun, 'Parcialmente nublado', '#f59e0b'],
  [[3], Cloud, 'Nublado', '#94a3b8'],
  [[45, 48], CloudFog, 'Neblina', '#94a3b8'],
  [[51, 53, 55, 56, 57], CloudDrizzle, 'Garoa', '#3b82f6'],
  [[61, 63, 65, 66, 67, 80, 81, 82], CloudRain, 'Chuva', '#2563eb'],
  [[71, 73, 75, 77, 85, 86], Snowflake, 'Neve', '#38bdf8'],
  [[95, 96, 99], CloudLightning, 'Tempestade', '#7c3aed'],
]

function WeatherBadge({ w, compact }) {
  if (!w) return null
  const [, Icon, label, tint] = WEATHER.find(([codes]) => codes.includes(w.code)) ?? WEATHER[2]
  return (
    <span className="weather" style={{ '--wc': tint }} title={`${label} · chuva ${w.rain}%`}>
      <Icon size={15} /> {w.max}°{!compact && <small>/{w.min}°</small>}
    </span>
  )
}

const color = (ev, byId) => categoryOf(byId[ev.attractionId]?.cat ?? ev.cat).color

export default function CalendarView({
  days,
  events,
  byId,
  ctx,
  notice,
  onCloseNotice,
  onEdit,
  onNew,
  onGenerate,
  canGenerate,
  onShowAttractions,
  onClear,
  onExport,
}) {
  const [view, setView] = useState(() => (window.innerWidth < 900 ? 'lista' : 'grade'))

  const inTrip = useMemo(() => events.filter((e) => days.includes(e.date)), [events, days])
  const outside = events.length - inTrip.length

  if (!days.length) {
    return (
      <div className="empty-state">
        <CalendarDays size={32} />
        <h3>Defina as datas da viagem</h3>
        <p>Escolha a data de ida e de volta para montar o calendário.</p>
      </div>
    )
  }

  return (
    <>
      {notice && (
        <div key={notice.id} className="notice">
          <div className="notice-body">
            <b>Roteiro gerado</b>
            <p>
              {notice.count} atividades distribuídas em {notice.days} {notice.days === 1 ? 'dia' : 'dias'}, cada uma no
              melhor horário disponível.
              {notice.unscheduled.length > 0 &&
                ` ${notice.unscheduled.length} ${notice.unscheduled.length === 1 ? 'atração não coube' : 'atrações não couberam'} no período${notice.all ? ' — selecione suas favoritas ou aumente a viagem' : ''}.`}
            </p>
          </div>
          <button className="icon-btn" onClick={onCloseNotice} aria-label="Fechar aviso">
            <X size={16} />
          </button>
        </div>
      )}

      <div className="toolbar">
        <div className="segmented" style={{ '--seg': view === 'grade' ? 0 : 1 }}>
          <button className={view === 'grade' ? 'active' : ''} onClick={() => setView('grade')}>
            Grade
          </button>
          <button className={view === 'lista' ? 'active' : ''} onClick={() => setView('lista')}>
            Lista
          </button>
          <span className="segmented-indicator" />
        </div>
        <div className="toolbar-actions">
          <button className="btn btn-ghost" onClick={() => onNew(days[0])}>
            <CalendarPlus size={16} /> <span className="hide-sm">Novo evento</span>
          </button>
          <button className="btn btn-ghost" onClick={onExport} disabled={!events.length}>
            <Download size={16} /> <span className="hide-sm">Exportar .ics</span>
          </button>
          <button className="btn btn-ghost danger" onClick={onClear} disabled={!events.length}>
            <Trash2 size={16} /> <span className="hide-sm">Limpar</span>
          </button>
        </div>
      </div>

      {outside > 0 && (
        <p className="alert">
          <TriangleAlert size={16} /> {outside} {outside === 1 ? 'atividade está' : 'atividades estão'} fora das datas
          atuais da viagem e não {outside === 1 ? 'aparece' : 'aparecem'} abaixo.
        </p>
      )}

      {!inTrip.length && (
        <div className="empty-state compact">
          <h3>Seu calendário está vazio</h3>
          <p>Gere um roteiro automático com os melhores horários ou adicione atrações manualmente.</p>
          <div className="empty-actions">
            <button className="btn btn-primary" onClick={onGenerate} disabled={!canGenerate}>
              Gerar roteiro
            </button>
            <button className="btn btn-ghost" onClick={onShowAttractions}>
              Ver atrações
            </button>
          </div>
        </div>
      )}

      <div key={view} className="view-panel">
        {view === 'grade' ? (
          <GridView days={days} events={inTrip} byId={byId} ctx={ctx} onEdit={onEdit} onNew={onNew} />
        ) : (
          <ListView days={days} events={inTrip} byId={byId} ctx={ctx} onEdit={onEdit} onNew={onNew} />
        )}
      </div>
    </>
  )
}

function GridView({ days, events, byId, ctx, onEdit, onNew }) {
  const hours = []
  for (let m = DAY_START; m < DAY_END; m += 60) hours.push(m)

  const handleClick = (e, date) => {
    if (e.target !== e.currentTarget) return
    const y = e.nativeEvent.offsetY
    const min = DAY_START + Math.floor((y / HOUR_H) * 2) * 30
    onNew(date, toHHMM(Math.min(min, DAY_END - 60)))
  }

  return (
    <div className="cal-grid">
      <div className="cal-scroll">
        <div className="cal-hours">
          <div className="cal-head" />
          {hours.map((h) => (
            <div key={h} className="cal-hour" style={{ height: HOUR_H }}>
              <span>{toHHMM(h)}</span>
            </div>
          ))}
        </div>

        {days.map((date, di) => {
          const sunset = ctx.sun[date]?.sunset
          return (
            <div key={date} className="cal-day">
              <div className="cal-head">
                <span className="cal-wd">{WEEKDAYS_SHORT[weekday(date)]}</span>
                <span className="cal-date">{fmtDate(date)}</span>
                <WeatherBadge w={ctx.weather[date]} compact />
              </div>
              <div
                className="cal-body"
                style={{ height: hours.length * HOUR_H, '--h': `${HOUR_H}px` }}
                onClick={(e) => handleClick(e, date)}
              >
                {sunset && sunset > DAY_START && (
                  <div className="cal-sunset" style={{ top: ((sunset - DAY_START) / 60) * HOUR_H }} title={`Pôr do sol ${toHHMM(sunset)}`}>
                    <Sunset size={12} />
                  </div>
                )}
                {events
                  .filter((e) => e.date === date)
                  .map((ev, i) => {
                    const a = byId[ev.attractionId]
                    const top = ((toMin(ev.start) - DAY_START) / 60) * HOUR_H
                    const height = Math.max(((toMin(ev.end) - toMin(ev.start)) / 60) * HOUR_H - 2, 24)
                    const warn = warningsFor(a, ev.date, ev.start, ctx).length > 0
                    return (
                      <button
                        key={ev.id}
                        className={`cal-event${height < 44 ? ' tight' : ''}`}
                        style={{ top, height, '--c': color(ev, byId), '--d': `${di * 40 + i * 30}ms` }}
                        onClick={() => onEdit(ev)}
                        title={`${ev.title} · ${ev.start}–${ev.end}`}
                      >
                        <span className="cal-event-title">
                          {warn && <TriangleAlert size={12} className="warn-icon" />}
                          {ev.title}
                        </span>
                        <span className="cal-event-time">
                          {ev.start} – {ev.end}
                        </span>
                      </button>
                    )
                  })}
              </div>
            </div>
          )
        })}
      </div>
      <p className="cal-hint">Clique em um horário vazio para criar um evento.</p>
    </div>
  )
}

function ListView({ days, events, byId, ctx, onEdit, onNew }) {
  return (
    <div className="agenda">
      {days.map((date, di) => {
        const list = events.filter((e) => e.date === date).sort((a, b) => a.start.localeCompare(b.start))
        const sunset = ctx.sun[date]?.sunset
        return (
          <section key={date} className="agenda-day fade-up" style={{ '--i': di }}>
            <header className="agenda-head">
              <div className="agenda-date">
                <span className="agenda-num">{`Dia ${di + 1}`}</span>
                <div>
                  <b>{WEEKDAYS[weekday(date)]}</b>
                  <small>{fmtDate(date, { day: 'numeric', month: 'long' })}</small>
                </div>
              </div>
              <div className="agenda-info">
                <WeatherBadge w={ctx.weather[date]} />
                {sunset && (
                  <span className="weather" title="Pôr do sol">
                    <Sunset size={15} /> {toHHMM(sunset)}
                  </span>
                )}
                <button className="icon-btn" onClick={() => onNew(date)} aria-label="Adicionar evento neste dia">
                  <Plus size={16} />
                </button>
              </div>
            </header>

            {list.length ? (
              <ol className="agenda-list">
                {list.map((ev) => {
                  const a = byId[ev.attractionId]
                  const cat = categoryOf(a?.cat ?? ev.cat)
                  const warns = warningsFor(a, ev.date, ev.start, ctx)
                  return (
                    <li key={ev.id}>
                      <button className="agenda-item" style={{ '--c': ev.attractionId ? cat.color : '#475569' }} onClick={() => onEdit(ev)}>
                        <span className="agenda-time">
                          <b>{ev.start}</b>
                          <small>{ev.end}</small>
                        </span>
                        <span className="agenda-stop" />
                        <span className="agenda-text">
                          <b>{ev.title}</b>
                          <small>
                            {ev.attractionId ? cat.short : 'Evento pessoal'}
                            {ev.note ? ` · ${ev.note}` : ''}
                          </small>
                          {warns.length > 0 && (
                            <span className="agenda-warn">
                              <TriangleAlert size={13} /> {warns[0]}
                            </span>
                          )}
                        </span>
                      </button>
                    </li>
                  )
                })}
              </ol>
            ) : (
              <p className="agenda-empty">Dia livre</p>
            )}
          </section>
        )
      })}
    </div>
  )
}
