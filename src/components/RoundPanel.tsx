import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db'
import type { Player, Round } from '../types'

interface Props {
  round: Round
  tournamentId: number
  isTopCut?: boolean
}

function topCutRoundName(matchCount: number): string {
  if (matchCount === 1) return 'Final'
  if (matchCount === 2) return 'Semifinales'
  if (matchCount === 4) return 'Cuartos de final'
  if (matchCount === 8) return 'Octavos de final'
  return 'Ronda'
}

export function RoundPanel({ round, tournamentId, isTopCut = false }: Props) {
  const [flashId, setFlashId] = useState<number | null>(null)

  const matches = useLiveQuery(
    () => db.matches.where('roundId').equals(round.id!).toArray(),
    [round.id]
  )
  const players = useLiveQuery(
    () => db.players.where('tournamentId').equals(tournamentId).toArray(),
    [tournamentId]
  )

  if (!matches || !players) return <p className="text-fg-muted">Cargando ronda...</p>

  const playerById = new Map<number, Player>()
  for (const p of players) {
    if (p.id !== undefined) playerById.set(p.id, p)
  }

  async function record(
    matchId: number,
    gamesA: number,
    gamesB: number,
    isDoubleLoss = false
  ) {
    await db.matches.update(matchId, { gamesA, gamesB, isDoubleLoss, completed: true })
    setFlashId(matchId)
    setTimeout(() => setFlashId((cur) => (cur === matchId ? null : cur)), 1000)
  }

  async function reset(matchId: number) {
    await db.matches.update(matchId, {
      gamesA: 0,
      gamesB: 0,
      isDoubleLoss: false,
      completed: false,
    })
  }

  const nonByeMatches = matches.filter((m) => !m.isBye)
  const completedNonByes = nonByeMatches.filter((m) => m.completed).length

  const title = isTopCut
    ? `Top Cut · ${topCutRoundName(matches.length)}`
    : `Ronda ${round.number}`

  return (
    <div>
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-xl font-semibold">{title}</h2>
        <span className="text-sm text-fg-muted">
          {completedNonByes} / {nonByeMatches.length} completados
        </span>
      </div>

      <ul className="space-y-3">
        {matches.map((m) => {
          const aName = playerById.get(m.playerAId)?.name ?? '?'
          const bName =
            m.playerBId !== null ? playerById.get(m.playerBId)?.name ?? '?' : '—'

          if (m.isBye) {
            return (
              <li
                key={m.id}
                className="bg-surface border border-border p-4 rounded-xl flex justify-between items-center"
              >
                <span className="font-medium">{aName}</span>
                <span className="text-xs font-medium text-gold bg-gold/10 border border-gold/30 px-2 py-0.5 rounded-full">
                  BYE · 2-0
                </span>
              </li>
            )
          }

          const aWon = m.completed && !m.isDoubleLoss && m.gamesA > m.gamesB
          const bWon = m.completed && !m.isDoubleLoss && m.gamesB > m.gamesA

          return (
            <li
              key={m.id}
              className={`bg-surface border border-border p-4 rounded-xl ${
                flashId === m.id ? 'anim-flash-success' : ''
              }`}
            >
              <div className="flex items-center justify-between gap-4 mb-3">
                <span
                  className={`flex-1 text-right font-medium truncate ${
                    aWon ? 'text-emerald-400' : 'text-fg'
                  }`}
                >
                  {aName}
                </span>
                <span className="shrink-0 text-xs font-mono text-fg-muted bg-bg px-2 py-1 rounded">
                  {m.completed
                    ? m.isDoubleLoss
                      ? 'DL'
                      : `${m.gamesA} - ${m.gamesB}`
                    : 'VS'}
                </span>
                <span
                  className={`flex-1 text-left font-medium truncate ${
                    bWon ? 'text-emerald-400' : 'text-fg'
                  }`}
                >
                  {bName}
                </span>
              </div>

              {m.completed ? (
                <div className="text-center flex items-center justify-center gap-3 text-xs">
                  {m.isDoubleLoss && (
                    <span className="text-rose-400 font-medium">Doble Derrota</span>
                  )}
                  <button
                    onClick={() => reset(m.id!)}
                    className="text-fg-muted hover:text-fg underline-offset-2 hover:underline"
                  >
                    Corregir
                  </button>
                </div>
              ) : (
                <div className="space-y-2">
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <div className="text-xs text-fg-muted mb-1 truncate">
                        Gana {aName}
                      </div>
                      <div className="flex gap-1">
                        <button
                          onClick={() => record(m.id!, 2, 0)}
                          className="flex-1 bg-emerald-600/80 hover:bg-emerald-600 active:scale-95 px-2 py-1.5 rounded text-xs font-medium text-white transition-all"
                        >
                          2-0
                        </button>
                        <button
                          onClick={() => record(m.id!, 2, 1)}
                          className="flex-1 bg-emerald-600/80 hover:bg-emerald-600 active:scale-95 px-2 py-1.5 rounded text-xs font-medium text-white transition-all"
                        >
                          2-1
                        </button>
                      </div>
                    </div>
                    <div>
                      <div className="text-xs text-fg-muted mb-1 truncate">
                        Gana {bName}
                      </div>
                      <div className="flex gap-1">
                        <button
                          onClick={() => record(m.id!, 0, 2)}
                          className="flex-1 bg-emerald-600/80 hover:bg-emerald-600 active:scale-95 px-2 py-1.5 rounded text-xs font-medium text-white transition-all"
                        >
                          2-0
                        </button>
                        <button
                          onClick={() => record(m.id!, 1, 2)}
                          className="flex-1 bg-emerald-600/80 hover:bg-emerald-600 active:scale-95 px-2 py-1.5 rounded text-xs font-medium text-white transition-all"
                        >
                          2-1
                        </button>
                      </div>
                    </div>
                  </div>
                  {!isTopCut && (
                    <button
                      onClick={() => record(m.id!, 0, 0, true)}
                      className="w-full bg-rose-600/70 hover:bg-rose-600 active:scale-[0.98] px-2 py-1.5 rounded text-xs font-medium text-white transition-all"
                    >
                      Doble Derrota (tiempo agotado)
                    </button>
                  )}
                </div>
              )}
            </li>
          )
        })}
      </ul>
    </div>
  )
}