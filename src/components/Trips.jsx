import { Compass } from 'lucide-react'
import SavedTrips from './SavedTrips'
import { navigate } from './useRoute'

export default function Trips({ plans, onOpen, onDelete }) {
  const count = Object.keys(plans).length
  return (
    <main className="page">
      <section className="container section page-head">
        <div className="section-head fade-up">
          <h1>Meus roteiros</h1>
          <p>
            {count
              ? `${count} ${count === 1 ? 'roteiro salvo' : 'roteiros salvos'} neste navegador.`
              : 'Você ainda não criou nenhum roteiro.'}
          </p>
        </div>
        {count ? (
          <SavedTrips plans={plans} onOpen={onOpen} onDelete={onDelete} />
        ) : (
          <div className="empty-state">
            <Compass size={32} />
            <h3>Comece escolhendo um destino</h3>
            <p>Busque uma cidade na página inicial e monte seu primeiro roteiro.</p>
            <button className="btn btn-primary" onClick={() => navigate('')}>
              Explorar destinos
            </button>
          </div>
        )}
      </section>
    </main>
  )
}
