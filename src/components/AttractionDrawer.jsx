import { useEffect, useState } from 'react'
import { Check, X } from 'lucide-react'
import { getAttractionDetail } from '../api/places'
import { categoryOf } from '../data/categories'
import { fmtDuration } from '../utils/time'
import { AttractionImage } from './AttractionCard'
import useEscape from './useEscape'

export default function AttractionDrawer({ attraction: a, rank, bestTime, selected, scheduled, onToggle, onAdd, onClose }) {
  const [detail, setDetail] = useState({ id: null, data: null })
  const cat = categoryOf(a.cat)
  useEscape(onClose)

  useEffect(() => {
    let alive = true
    getAttractionDetail(a.id)
      .then((data) => alive && setDetail({ id: a.id, data }))
      .catch(() => alive && setDetail({ id: a.id, data: { extract: null } }))
    return () => {
      alive = false
    }
  }, [a.id])

  const d = detail.id === a.id ? detail.data : null
  const mapUrl = `https://www.openstreetmap.org/?mlat=${a.lat}&mlon=${a.lon}#map=17/${a.lat}/${a.lon}`

  return (
    <div className="overlay" onClick={onClose}>
      <aside className="drawer" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-label={a.name}>
        <button className="icon-btn drawer-close" onClick={onClose} aria-label="Fechar">
          <X size={18} />
        </button>
        <AttractionImage attraction={a} className="drawer-img" />

        <div className="drawer-body" style={{ '--c': cat.color }}>
          <div className="drawer-tags">
            <span className="cat-tag">
              {cat.short}
            </span>
            {rank > 0 && rank <= 10 && <span className="cat-tag neutral">Top {rank} do destino</span>}
            {scheduled && <span className="status-tag">No calendário</span>}
          </div>
          <h2>{a.name}</h2>
          {a.desc && <p className="drawer-sub">{a.desc}</p>}

          <div className="drawer-facts">
            {bestTime && (
              <div>
                <span>
                  <small>Melhor horário</small>
                  <b>{bestTime}</b>
                </span>
              </div>
            )}
            <div>
              <span>
                <small>Duração média</small>
                <b>{fmtDuration(a.dur)}</b>
              </span>
            </div>
            <div>
              <span>
                <small>Popularidade</small>
                <b>{a.popularity} idiomas na Wikipédia</b>
              </span>
            </div>
          </div>

          <div className="drawer-tip">
            <p>{cat.tip}</p>
          </div>

          <h4>Sobre</h4>
          {d ? (
            <p className="drawer-text">{d.extract ?? 'Sem descrição disponível.'}</p>
          ) : (
            <div className="drawer-loading">
              <div className="skeleton sk-line w90" />
              <div className="skeleton sk-line w90" />
              <div className="skeleton sk-line w70" />
            </div>
          )}
          {d?.lang === 'en' && <p className="muted small">Texto disponível apenas em inglês.</p>}

          <div className="drawer-links">
            <a href={mapUrl} target="_blank" rel="noreferrer">
              Ver no mapa
            </a>
            {d?.url && (
              <a href={d.url} target="_blank" rel="noreferrer">
                Wikipédia
              </a>
            )}
          </div>
        </div>

        <div className="drawer-actions">
          <button className={`btn ${selected ? 'btn-soft' : 'btn-ghost'}`} onClick={onToggle}>
            {selected && <Check size={16} />} {selected ? 'Selecionada' : 'Selecionar'}
          </button>
          <button className="btn btn-primary" onClick={onAdd}>
            Adicionar ao calendário
          </button>
        </div>
      </aside>
    </div>
  )
}
