import { useState } from 'react'
import { Trash2, TriangleAlert, X } from 'lucide-react'
import { categoryOf } from '../data/categories'
import { WEEKDAYS, fmtDate, toHHMM, toMin, weekday } from '../utils/time'
import { bestTimeLabel, warningsFor } from '../utils/schedule'
import useEscape from './useEscape'

export default function EventModal({ event, attraction, days, ctx, isNew, onClose, onSave, onRemove }) {
  const [form, setForm] = useState(event)
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }))
  useEscape(onClose)

  const cat = attraction ? categoryOf(attraction.cat) : null
  const changeStart = (start) => {
    if (!start) return set('start', start)
    const dur = Math.max(toMin(form.end) - toMin(form.start), 15)
    setForm((f) => ({ ...f, start, end: toHHMM(toMin(start) + dur) }))
  }

  const dateOptions = days.includes(form.date) ? days : [form.date, ...days].filter(Boolean)
  const invalid = !form.title.trim() || !form.date || !form.start || !form.end || toMin(form.end) <= toMin(form.start)
  const warnings = warningsFor(attraction, form.date, form.start, ctx)

  return (
    <div className="overlay center" onClick={onClose}>
      <form
        className="modal"
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
        onSubmit={(e) => {
          e.preventDefault()
          if (!invalid) onSave({ ...form, title: form.title.trim(), auto: false })
        }}
      >
        <header className="modal-head">
          <div>
            <small>{isNew ? 'Adicionar ao calendário' : 'Editar atividade'}</small>
            <h2>{attraction ? attraction.name : form.title || 'Novo evento'}</h2>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Fechar">
            <X size={18} />
          </button>
        </header>

        {attraction && form.date && (
          <div className="modal-tip">
            <p>
              Melhor horário: <b>{bestTimeLabel(attraction, form.date, ctx)}</b>. {cat.tip}
            </p>
          </div>
        )}

        {!attraction && (
          <label className="field">
            <span>Título</span>
            <input
              autoFocus
              value={form.title}
              onChange={(e) => set('title', e.target.value)}
              placeholder="Ex.: Voo, check-in no hotel, jantar"
            />
          </label>
        )}

        <label className="field">
          <span>Dia</span>
          <select value={form.date ?? ''} onChange={(e) => set('date', e.target.value)}>
            {dateOptions.map((d) => (
              <option key={d} value={d}>
                {WEEKDAYS[weekday(d)]}, {fmtDate(d, { day: 'numeric', month: 'long' })}
              </option>
            ))}
          </select>
        </label>

        <div className="field-row">
          <label className="field">
            <span>Início</span>
            <input type="time" value={form.start} onChange={(e) => changeStart(e.target.value)} required />
          </label>
          <label className="field">
            <span>Fim</span>
            <input type="time" value={form.end} onChange={(e) => set('end', e.target.value)} required />
          </label>
        </div>

        <label className="field">
          <span>Anotações</span>
          <textarea
            rows={2}
            value={form.note ?? ''}
            onChange={(e) => set('note', e.target.value)}
            placeholder="Ingressos, endereço, reserva..."
          />
        </label>

        {warnings.map((w) => (
          <p key={w} className="alert">
            <TriangleAlert size={16} /> {w}
          </p>
        ))}

        <footer className="modal-actions">
          {!isNew && (
            <button type="button" className="btn btn-ghost danger" onClick={onRemove}>
              <Trash2 size={16} /> Remover
            </button>
          )}
          <span className="grow" />
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            Cancelar
          </button>
          <button type="submit" className="btn btn-primary" disabled={invalid}>
            Salvar
          </button>
        </footer>
      </form>
    </div>
  )
}
