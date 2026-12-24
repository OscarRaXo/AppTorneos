import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { db } from '../db'
import { Button } from '../components/ui'

export function Setup() {
  const navigate = useNavigate()
  const [name, setName] = useState('')
  const [totalRounds, setTotalRounds] = useState(4)
  const [topCutSize, setTopCutSize] = useState(4)

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (!name.trim()) return
    const id = await db.tournaments.add({
      name: name.trim(),
      totalRounds,
      topCutSize,
      currentRound: 0,
      status: 'setup',
      createdAt: Date.now(),
    })
    navigate(`/tournament/${id}`)
  }

  const inputCls =
    'w-full bg-bg border border-border rounded-lg px-3 py-2 text-fg placeholder:text-fg-muted/60 focus:outline-none focus:ring-2 focus:ring-gold/40 focus:border-gold/50'

  return (
    <div className="max-w-lg mx-auto p-6">
      <button
        onClick={() => navigate('/')}
        className="text-sm text-fg-muted hover:text-fg mb-4"
      >
        ← Volver
      </button>
      <h1 className="text-2xl font-bold mb-6">Crear torneo</h1>
      <form
        onSubmit={handleSubmit}
        className="bg-surface border border-border rounded-xl p-6 space-y-5"
      >
        <div>
          <label className="block text-sm font-medium mb-1.5">Nombre del torneo</label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className={inputCls}
            placeholder="Ej: Local Sabatino Diciembre"
            required
          />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1.5">
            Número de rondas suizas
          </label>
          <input
            type="number"
            value={totalRounds}
            onChange={(e) => setTotalRounds(parseInt(e.target.value) || 1)}
            min={1}
            className={inputCls}
          />
          <p className="text-xs text-fg-muted mt-1.5">
            Recomendado: 3 (hasta 8 jugadores), 4 (9–16), 5 (17–32).
          </p>
        </div>
        <div>
          <label className="block text-sm font-medium mb-1.5">Tamaño del Top Cut</label>
          <select
            value={topCutSize}
            onChange={(e) => setTopCutSize(parseInt(e.target.value))}
            className={inputCls}
          >
            <option value={0}>Sin Top Cut</option>
            <option value={4}>Top 4</option>
            <option value={8}>Top 8</option>
            <option value={16}>Top 16</option>
          </select>
        </div>
        <div className="flex gap-2 pt-2">
          <Button type="submit">Crear torneo</Button>
          <Button type="button" variant="secondary" onClick={() => navigate('/')}>
            Cancelar
          </Button>
        </div>
      </form>
    </div>
  )
}