import { useState } from 'react'
import { Check, Plus } from 'lucide-react'
import { categoryOf } from '../data/categories'
import { fmtDuration } from '../utils/time'

export function AttractionImage({ attraction, className = '' }) {
  const [state, setState] = useState(attraction.image ? 'loading' : 'error')
  const cat = categoryOf(attraction.cat)
  return (
    <div className={`attr-img ${className} ${state}`} style={{ '--c': cat.color }}>
      {state !== 'error' && (
        <img
          src={attraction.image}
          alt={attraction.name}
          loading="lazy"
          onLoad={() => setState('loaded')}
          onError={() => setState('error')}
        />
      )}
      {state === 'error' && (
        <span className="attr-img-fallback">
          <cat.icon size={40} strokeWidth={1.5} />
        </span>
      )}
    </div>
  )
}

export default function AttractionCard({ attraction: a, index, rank, bestTime, selected, scheduled, onToggle, onAdd, onOpen }) {
  const cat = categoryOf(a.cat)
  return (
    <article
      className={`attr-card fade-up${selected ? ' selected' : ''}`}
      style={{ '--i': Math.min(index, 12) }}
    >
      <div className="attr-media" onClick={onOpen} role="button" tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && onOpen()}>
        <AttractionImage attraction={a} />
      </div>

      <button
        className={`select-btn${selected ? ' on' : ''}`}
        onClick={onToggle}
        aria-pressed={selected}
        aria-label={selected ? `Remover ${a.name} da seleção` : `Selecionar ${a.name}`}
        title={selected ? 'Selecionada' : 'Selecionar para o roteiro'}
      >
        <Check size={16} strokeWidth={3} />
      </button>

      <div className="attr-body">
        <p className="attr-kicker">
          {cat.short}
          {rank <= 10 && ` · Top ${rank}`}
        </p>
        <h3 onClick={onOpen}>{a.name}</h3>
        {a.desc && <p className="attr-desc">{a.desc}</p>}
        <div className="attr-footer">
          <span className="attr-meta">
            {bestTime && <b title="Melhor horário">{bestTime}</b>}
            <span title="Duração estimada">{fmtDuration(a.dur)}</span>
          </span>
          <button className="text-btn" onClick={onAdd} aria-label={`Adicionar ${a.name} ao calendário`}>
            <Plus size={15} /> {scheduled ? 'No calendário' : 'Adicionar'}
          </button>
        </div>
      </div>
    </article>
  )
}

export function AttractionSkeleton() {
  return (
    <div className="attr-card skeleton-card">
      <div className="skeleton sk-img" />
      <div className="attr-body">
        <div className="skeleton sk-line w70" />
        <div className="skeleton sk-line w90" />
        <div className="skeleton sk-line w50" />
      </div>
    </div>
  )
}
