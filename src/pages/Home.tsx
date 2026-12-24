import { Link } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, deleteTournament } from '../db'
import { TournamentStatusBadge } from '../components/ui'

export function Home() {
  const tournaments = useLiveQuery(() => db.tournaments.toArray(), [])

  async function handleDelete(id: number, name: string) {
    const ok = window.confirm(
      `¿Borrar "${name}" y todos sus jugadores, rondas y resultados?\n\nEsta acción no se puede deshacer.`
    )
    if (!ok) return
    await deleteTournament(id)
  }

  return (
    <div className="max-w-2xl mx-auto p-6">
      <header className="mb-10">
        <div className="flex items-center gap-4 mb-4">
          <img src="/favicon.svg" alt="" className="w-14 h-14 shrink-0" />
          <div>
            <div className="text-xs uppercase tracking-[0.2em] text-gold font-semibold mb-1">
              Tournament Manager
            </div>
            <h1 className="text-2xl sm:text-3xl md:text-4xl font-extrabold tracking-tight">
              Torneos Yu-Gi-Oh!
            </h1>
          </div>
        </div>
        <p className="text-fg-muted">
          Organiza torneos locales con el formato de Regional: suizo, Top Cut y desempates
          oficiales.
        </p>
      </header>

      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-semibold">Mis torneos</h2>
        <Link
          to="/setup"
          className="inline-flex items-center gap-2 bg-gold text-slate-950 font-semibold text-sm px-4 py-2 rounded-lg hover:bg-gold-dark transition-colors shadow-lg shadow-gold/20"
        >
          + Crear torneo
        </Link>
      </div>

      {(!tournaments || tournaments.length === 0) && (
        <div className="bg-surface border border-border rounded-xl p-10 text-center">
          <p className="text-fg-muted mb-3">Aún no has creado ningún torneo.</p>
          <Link to="/setup" className="text-gold hover:underline text-sm font-medium">
            Crea tu primer torneo →
          </Link>
        </div>
      )}

      <ul className="space-y-3">
        {tournaments?.map((t) => (
          <li
            key={t.id}
            className="bg-surface border border-border rounded-xl flex items-stretch overflow-hidden hover:border-border-strong transition-colors"
          >
            <Link to={`/tournament/${t.id}`} className="flex-1 p-5">
              <div className="flex items-center gap-3 mb-2">
                <h3 className="font-bold text-fg">{t.name}</h3>
                <TournamentStatusBadge status={t.status} />
              </div>
              <div className="text-sm text-fg-muted">
                {t.totalRounds} rondas ·{' '}
                {t.topCutSize > 0 ? `Top ${t.topCutSize}` : 'Sin Top Cut'}
              </div>
            </Link>
            <button
              onClick={() => handleDelete(t.id!, t.name)}
              className="px-4 text-sm text-rose-400 hover:bg-rose-500/10 hover:text-rose-300 transition-colors"
              title="Borrar torneo"
            >
              Borrar
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}