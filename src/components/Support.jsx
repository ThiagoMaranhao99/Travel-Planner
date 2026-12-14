import { useState } from 'react'
import { CircleCheck, Plus, Search } from 'lucide-react'
import { FAQ, FAQ_TOPICS, SUPPORT_EMAIL } from '../data/support'

const norm = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

const SUBJECTS = ['Dúvida sobre o roteiro', 'Problema técnico', 'Atração errada ou faltando', 'Sugestão', 'Outro assunto']

function FaqItem({ item, open, onToggle, index }) {
  return (
    <div className={`faq-item fade-up${open ? ' open' : ''}`} style={{ '--i': Math.min(index, 8) }}>
      <button className="faq-q" onClick={onToggle} aria-expanded={open}>
        <span>{item.q}</span>
        <Plus size={18} strokeWidth={1.75} className="faq-chevron" />
      </button>
      <div className="faq-a">
        <div>
          <p>{item.a}</p>
        </div>
      </div>
    </div>
  )
}

function ContactForm() {
  const [form, setForm] = useState({ name: '', email: '', subject: SUBJECTS[0], message: '' })
  const [sent, setSent] = useState(false)
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))
  const valid = form.name.trim() && /\S+@\S+\.\S+/.test(form.email) && form.message.trim().length >= 10

  const submit = (e) => {
    e.preventDefault()
    if (!valid) return
    const body = `${form.message.trim()}\n\n— ${form.name.trim()} (${form.email.trim()})`
    window.location.href = `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(`[Travel Planner] ${form.subject}`)}&body=${encodeURIComponent(body)}`
    setSent(true)
  }

  if (sent) {
    return (
      <div className="contact-done">
        <CircleCheck size={36} />
        <h3>Quase lá!</h3>
        <p>
          Abrimos seu aplicativo de e-mail com a mensagem pronta. É só confirmar o envio por lá. Se nada abriu, escreva
          para <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>.
        </p>
        <button className="btn btn-ghost" onClick={() => setSent(false)}>
          Escrever outra mensagem
        </button>
      </div>
    )
  }

  return (
    <form className="contact-form" onSubmit={submit}>
      <div className="field-row">
        <label className="field">
          <span>Nome</span>
          <input value={form.name} onChange={set('name')} placeholder="Seu nome" autoComplete="name" />
        </label>
        <label className="field">
          <span>E-mail</span>
          <input type="email" value={form.email} onChange={set('email')} placeholder="voce@email.com" autoComplete="email" />
        </label>
      </div>
      <label className="field">
        <span>Assunto</span>
        <select value={form.subject} onChange={set('subject')}>
          {SUBJECTS.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </label>
      <label className="field">
        <span>Mensagem</span>
        <textarea rows={5} value={form.message} onChange={set('message')} placeholder="Conte com detalhes como podemos ajudar..." />
      </label>
      <div className="contact-actions">
        <small className="muted">A mensagem é aberta no seu aplicativo de e-mail para envio.</small>
        <button className="btn btn-primary" type="submit" disabled={!valid}>
          Enviar mensagem
        </button>
      </div>
    </form>
  )
}

export default function Support() {
  const [query, setQuery] = useState('')
  const [topic, setTopic] = useState('todos')
  const [open, setOpen] = useState(0)

  const list = FAQ.filter(
    (f) => (topic === 'todos' || f.topic === topic) && (!query || norm(`${f.q} ${f.a}`).includes(norm(query))),
  )

  return (
    <main className="page support">
      <section className="support-hero">
        <div className="container fade-up">
          <h1>Como podemos ajudar?</h1>
          <p className="lead">Respostas rápidas sobre destinos, roteiros, calendário e seus dados.</p>
          <div className="input-icon support-search">
            <Search size={18} />
            <input
              value={query}
              onChange={(e) => {
                setQuery(e.target.value)
                setOpen(-1)
              }}
              placeholder="Buscar uma dúvida"
              aria-label="Buscar nas perguntas frequentes"
            />
          </div>
        </div>
      </section>

      <section className="container section support-body">
        <div className="support-main">
          <div className="chips">
            {[['todos', 'Todas'], ...Object.entries(FAQ_TOPICS)].map(([k, label]) => (
              <button
                key={k}
                className={`chip${topic === k ? ' active' : ''}`}
                onClick={() => {
                  setTopic(k)
                  setOpen(-1)
                }}
              >
                {label}
                <span>{k === 'todos' ? FAQ.length : FAQ.filter((f) => f.topic === k).length}</span>
              </button>
            ))}
          </div>

          <div key={`${topic}|${query}`} className="faq">
            {list.map((item, i) => (
              <FaqItem key={item.q} item={item} index={i} open={open === i} onToggle={() => setOpen(open === i ? -1 : i)} />
            ))}
            {!list.length && (
              <div className="empty-state compact">
                <Search size={28} />
                <h3>Nenhuma resposta encontrada</h3>
                <p>Tente outras palavras ou fale com a gente pelo formulário.</p>
              </div>
            )}
          </div>
        </div>

        <aside className="support-side">
          <div className="side-card fade-up" style={{ '--i': 2 }}>
            <div className="side-card-head">
              <h3>Fale com a gente</h3>
            </div>
            <p className="muted small">Não encontrou o que procurava? Envie sua mensagem e responderemos no e-mail informado.</p>
            <ContactForm />
          </div>

          <div className="side-card fade-up" style={{ '--i': 3 }}>
            <div className="side-card-head">
              <h3>Fontes de dados</h3>
            </div>
            <ul className="source-list">
              <li>
                <a href="https://www.wikidata.org" target="_blank" rel="noreferrer">Wikidata</a>
                <span>Atrações e popularidade</span>
              </li>
              <li>
                <a href="https://pt.wikipedia.org" target="_blank" rel="noreferrer">Wikipédia</a>
                <span>Fotos e descrições</span>
              </li>
              <li>
                <a href="https://open-meteo.com" target="_blank" rel="noreferrer">Open-Meteo</a>
                <span>Cidades e previsão do tempo</span>
              </li>
            </ul>
          </div>
        </aside>
      </section>
    </main>
  )
}
