import { useEffect, useState } from 'react'
import CitySearch from './CitySearch'
import SavedTrips from './SavedTrips'
import { navigate } from './useRoute'
import { FEATURED } from '../data/featured'
import { FAQ } from '../data/support'
import { getFeaturedImages } from '../api/places'

const STEPS = [
  { title: 'Escolha o destino', text: 'Busque qualquer cidade do mundo e veja as principais atrações, com fotos e descrições.' },
  { title: 'Gere o roteiro', text: 'Montamos o calendário com o melhor horário para cada lugar, considerando pôr do sol e clima.' },
  { title: 'Ajuste e exporte', text: 'Edite cada atividade, adicione compromissos e exporte para a sua agenda.' },
]

const HERO_SOURCE = 'https://commons.wikimedia.org/wiki/File:EDUARDO_MURUCI_-_BAIA_DOS_PORCOS-(recorte).jpg'

export default function Home({ plans, onOpen, onDelete }) {
  const [images, setImages] = useState({})

  useEffect(() => {
    getFeaturedImages(FEATURED).then(setImages).catch(() => { })
  }, [])

  const hasSaved = Object.keys(plans).length > 0

  return (
    <main className="page home">
      <section className="hero">
       <img className="hero-img" src={`${import.meta.env.BASE_URL}hero.jpg`} alt="Baía dos Porcos e o Morro Dois Irmãos, em Fernando de Noronha" fetchPriority="high" />
        <div className="container hero-inner fade-up">
          <h1>Planeje sua viagem com Travel Planner</h1>
          <CitySearch onSelect={onOpen} />
          <div className="hero-quick">
            <span>Populares</span>
            {FEATURED.slice(0, 4).map((c) => (
              <button key={c.id} onClick={() => onOpen(c)}>
                {c.name}
              </button>
            ))}
          </div>
        </div>
        <p className="hero-credit">
          Fernando de Noronha, Brasil
          <span>
            Foto:{' '}
            <a href={HERO_SOURCE} target="_blank" rel="noreferrer">Eduardo Muruci</a>,{' '}
            <a href="https://creativecommons.org/licenses/by-sa/3.0/deed.pt-br" target="_blank" rel="noreferrer">CC BY-SA 3.0</a>
          </span>
        </p>
      </section>

      {hasSaved && (
        <section className="container section">
          <div className="section-head">
            <h2>Meus roteiros</h2>
          </div>
          <SavedTrips plans={plans} onOpen={onOpen} onDelete={onDelete} />
        </section>
      )}

      <section className="container section">
        <div className="section-head">
          <h2>Destinos em destaque</h2>
          <p>Comece por uma das cidades mais visitadas do mundo.</p>
        </div>
        <div className="featured-grid">
          {FEATURED.map((c, i) => (
            <button key={c.id} className="featured-card fade-up" style={{ '--i': i }} onClick={() => onOpen(c)}>
              <div className="featured-img">
                {images[c.wiki] && <img src={images[c.wiki]} alt={c.name} loading="lazy" onLoad={(e) => e.currentTarget.classList.add('loaded')} />}
              </div>
              <h3>{c.name}</h3>
              <span>{c.country}</span>
            </button>
          ))}
        </div>
      </section>

      <section id="como-funciona" className="container section">
        <div className="section-head">
          <h2>Como funciona</h2>
        </div>
        <ol className="steps">
          {STEPS.map((s, i) => (
            <li key={s.title} className="step fade-up" style={{ '--i': i }}>
              <h3>{s.title}</h3>
              <p>{s.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="container section">
        <div className="help-band">
          <div>
            <h2>Precisa de ajuda?</h2>
            <p>Veja as dúvidas mais comuns ou fale com a nossa equipe.</p>
            <button className="btn btn-ghost" onClick={() => navigate('suporte')}>
              Central de ajuda
            </button>
          </div>
          <div className="help-faq">
            {FAQ.slice(0, 3).map((f) => (
              <button key={f.q} className="help-q" onClick={() => navigate('suporte')}>
                {f.q}
              </button>
            ))}
          </div>
        </div>
      </section>
    </main>
  )
}
