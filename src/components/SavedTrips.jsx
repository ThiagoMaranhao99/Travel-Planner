import { Plane, Trash2 } from 'lucide-react'
import { fmtDate, tripDays } from '../utils/time'

export default function SavedTrips({ plans, onOpen, onDelete }) {
  const saved = Object.values(plans).sort((a, b) => b.updatedAt - a.updatedAt)
  return (
    <div className="tickets">
      {saved.map((p, i) => {
        const days = tripDays(p.start, p.end).length
        const count = p.events.length
        return (
          <article key={p.place.id} className="ticket fade-up" style={{ '--i': i }}>
            <button className="ticket-main" onClick={() => onOpen(p.place)}>
              <span className="ticket-place">
                <b>{p.place.name}</b>
                <small>{p.place.country}</small>
              </span>
              <span className="ticket-route">
                <span>
                  <small>Ida</small>
                  {fmtDate(p.start)}
                </span>
                <span className="ticket-line">
                  <Plane size={16} strokeWidth={1.75} />
                </span>
                <span>
                  <small>Volta</small>
                  {fmtDate(p.end)}
                </span>
              </span>
            </button>
            <div className="ticket-stub">
              <span>
                {days} {days === 1 ? 'dia' : 'dias'}
                <small>
                  {count} {count === 1 ? 'atividade' : 'atividades'}
                </small>
              </span>
              <button
                className="icon-btn"
                aria-label={`Excluir roteiro de ${p.place.name}`}
                onClick={() => confirm(`Excluir o roteiro de ${p.place.name}?`) && onDelete(p.place.id)}
              >
                <Trash2 size={16} strokeWidth={1.75} />
              </button>
            </div>
          </article>
        )
      })}
    </div>
  )
}
