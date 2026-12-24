import { useState, type FormEvent } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, deleteTournament } from '../db'
import { calculateStandings } from '../standings'
import { generateSwissPairings, generateFirstRoundPairings } from '../swiss'
import {
  buildFirstTopCutRound,
  buildNextTopCutRound,
  getWinnerId,
} from '../topcut'
import { RoundPanel } from '../components/RoundPanel'
import { StandingsTable } from '../components/StandingsTable'
import { ChampionConfetti } from '../components/ChampionConfetti'
import { Button, TournamentStatusBadge } from '../components/ui'
import type { Player, Match } from '../types'

export function TournamentView() {
  const { id } = useParams()
  const tournamentId = Number(id)
  const navigate = useNavigate()
  const [newPlayerName, setNewPlayerName] = useState('')
  const [error, setError] = useState('')

  const tournament = useLiveQuery(() => db.tournaments.get(tournamentId), [tournamentId])
  const players = useLiveQuery(
    () => db.players.where('tournamentId').equals(tournamentId).toArray(),
    [tournamentId]
  )
  const matches = useLiveQuery(
    () => db.matches.where('tournamentId').equals(tournamentId).toArray(),
    [tournamentId]
  )
  const rounds = useLiveQuery(
    () => db.rounds.where('tournamentId').equals(tournamentId).toArray(),
    [tournamentId]
  )
   const currentRoundData = useLiveQuery(
    async () => {
      if (!tournament || tournament.currentRound === 0) return undefined
      return db.rounds
        .where('tournamentId')
        .equals(tournamentId)
        .and((r) => r.number === tournament.currentRound)
        .first()
    },
    [tournamentId, tournament?.currentRound]
  )
  const currentRoundMatches = useLiveQuery(
    async () => {
      if (!currentRoundData?.id) return []
      return db.matches.where('roundId').equals(currentRoundData.id).toArray()
    },
    [currentRoundData?.id]
  )

  async function addPlayer(e: FormEvent) {
    e.preventDefault()
    if (!newPlayerName.trim()) return
    await db.players.add({
      tournamentId,
      name: newPlayerName.trim(),
      dropped: false,
      hadBye: false,
      createdAt: Date.now(),
    })
    setNewPlayerName('')
  }

  async function dropPlayer(playerId: number) {
    await db.players.update(playerId, { dropped: true })
  }

  async function createSwissRound(
    roundNumber: number,
    allPlayers: Player[],
    allMatches: Match[],
    isFirstRound = false
  ) {
    let pairings
    if (isFirstRound) {
      pairings = generateFirstRoundPairings(allPlayers)
    } else {
      const standings = calculateStandings(allPlayers, allMatches)
      pairings = generateSwissPairings(allPlayers, standings, allMatches)
    }

    if (pairings.length === 0) {
      setError(
        'No se pudieron generar emparejamientos (revisa que haya al menos 2 jugadores activos)'
      )
      return false
    }

    const roundId = await db.rounds.add({
      tournamentId,
      number: roundNumber,
      type: 'swiss',
    })

    for (const pairing of pairings) {
      await db.matches.add({
        roundId,
        tournamentId,
        playerAId: pairing.playerAId,
        playerBId: pairing.playerBId,
        gamesA: pairing.isBye ? 2 : 0,
        gamesB: 0,
        isBye: pairing.isBye,
        isDoubleLoss: false,
        completed: pairing.isBye,
      })
      if (pairing.isBye) {
        await db.players.update(pairing.playerAId, { hadBye: true })
      }
    }

    await db.tournaments.update(tournamentId, { currentRound: roundNumber })
    return true
  }

  async function startTournament() {
    setError('')
    if (!players || !matches) return
    const activeCount = players.filter((p) => !p.dropped).length
    if (activeCount < 2) {
      setError('Necesitas al menos 2 jugadores activos para iniciar')
      return
    }
    await db.tournaments.update(tournamentId, { status: 'swiss' })
    await createSwissRound(1, players, matches, true)
  }

  async function advanceRound() {
    setError('')
    if (!tournament || !players || !matches) return
    if (tournament.currentRound >= tournament.totalRounds) {
      setError('Ya se jugaron todas las rondas suizas')
      return
    }
    if (currentRoundMatches && currentRoundMatches.some((m) => !m.completed)) {
      setError('Registra todos los resultados de la ronda actual')
      return
    }
    await createSwissRound(tournament.currentRound + 1, players, matches)
  }

  async function startTopCut() {
    setError('')
    if (!tournament || !players || !matches || !rounds) return

    const swissRoundIds = new Set(
      rounds.filter((r) => r.type === 'swiss').map((r) => r.id)
    )
    const swissMatches = matches.filter(
      (m) => m.roundId !== undefined && swissRoundIds.has(m.roundId)
    )
    const standings = calculateStandings(players, swissMatches)

    let slots
    try {
      slots = buildFirstTopCutRound(standings, tournament.topCutSize)
    } catch (err) {
      setError((err as Error).message)
      return
    }

    const nextRoundNumber = tournament.currentRound + 1
    const roundId = await db.rounds.add({
      tournamentId,
      number: nextRoundNumber,
      type: 'topcut',
    })

    for (const slot of slots) {
      await db.matches.add({
        roundId,
        tournamentId,
        playerAId: slot.playerAId,
        playerBId: slot.playerBId,
        gamesA: 0,
        gamesB: 0,
        isBye: false,
        isDoubleLoss: false,
        completed: false,
      })
    }

    await db.tournaments.update(tournamentId, {
      status: 'topcut',
      currentRound: nextRoundNumber,
    })
  }

  async function advanceTopCut() {
    setError('')
    if (!tournament || !currentRoundMatches) return
    if (currentRoundMatches.some((m) => !m.completed)) {
      setError('Registra todos los resultados antes de continuar')
      return
    }

    let slots
    try {
      slots = buildNextTopCutRound(currentRoundMatches)
    } catch (err) {
      setError((err as Error).message)
      return
    }

    const nextRoundNumber = tournament.currentRound + 1
    const roundId = await db.rounds.add({
      tournamentId,
      number: nextRoundNumber,
      type: 'topcut',
    })

    for (const slot of slots) {
      await db.matches.add({
        roundId,
        tournamentId,
        playerAId: slot.playerAId,
        playerBId: slot.playerBId,
        gamesA: 0,
        gamesB: 0,
        isBye: false,
        isDoubleLoss: false,
        completed: false,
      })
    }

    await db.tournaments.update(tournamentId, { currentRound: nextRoundNumber })
  }

  async function finishTournament() {
    await db.tournaments.update(tournamentId, { status: 'finished' })
  }

  async function handleDelete() {
    if (!tournament) return
    const ok = window.confirm(
      `¿Borrar "${tournament.name}" y todos sus jugadores, rondas y resultados?\n\nEsta acción no se puede deshacer.`
    )
    if (!ok) return
    await deleteTournament(tournamentId)
    navigate('/')
  }

  if (!tournament || !players || !matches || !rounds) {
    return (
      <div className="max-w-3xl mx-auto p-6">
        <p className="text-fg-muted">Cargando...</p>
      </div>
    )
  }

  // Solo los matches suizos cuentan para los standings
  const swissRoundIds = new Set(
    rounds.filter((r) => r.type === 'swiss').map((r) => r.id)
  )
  const swissMatches = matches.filter(
    (m) => m.roundId !== undefined && swissRoundIds.has(m.roundId)
  )
  const standings = calculateStandings(players, swissMatches)

  const activePlayers = players.filter((p) => !p.dropped)
  const isSetup = tournament.status === 'setup'
  const isSwiss = tournament.status === 'swiss'
  const isTopCut = tournament.status === 'topcut'
  const isFinished = tournament.status === 'finished'

  const allRoundMatchesComplete =
    currentRoundMatches !== undefined &&
    currentRoundMatches.length > 0 &&
    currentRoundMatches.every((m) => m.completed)

  const allSwissRoundsComplete =
    isSwiss && tournament.currentRound >= tournament.totalRounds && allRoundMatchesComplete

   let champion: { playerId: number; name: string } | null = null
  if (isFinished) {
    if (tournament.topCutSize > 0) {
      const topCutRounds = rounds
        .filter((r) => r.type === 'topcut')
        .sort((a, b) => b.number - a.number)
      if (topCutRounds.length > 0 && topCutRounds[0].id !== undefined) {
        const finalMatches = matches.filter((m) => m.roundId === topCutRounds[0].id)
        if (finalMatches.length === 1) {
          const winnerId = getWinnerId(finalMatches[0])
          if (winnerId !== null) {
            const winnerPlayer = players.find((p) => p.id === winnerId)
            if (winnerPlayer) {
              champion = { playerId: winnerId, name: winnerPlayer.name }
            }
          }
        }
      }
    } else if (standings.length > 0) {
      champion = { playerId: standings[0].playerId, name: standings[0].name }
    }
  }
  const inputCls =
    'w-full bg-bg border border-border rounded-lg px-3 py-2 text-fg placeholder:text-fg-muted/60 focus:outline-none focus:ring-2 focus:ring-gold/40 focus:border-gold/50'

  return (
    <div className="max-w-3xl mx-auto p-6">
      {champion && <ChampionConfetti tournamentId={tournamentId} />}

      <div className="flex justify-between items-center mb-4">
        <Link to="/" className="text-sm text-fg-muted hover:text-fg">
          ← Volver
        </Link>
        <button
          onClick={handleDelete}
          className="text-xs text-rose-400 hover:text-rose-300 hover:underline"
        >
          Borrar torneo
        </button>
      </div>

      <header className="bg-surface border border-border rounded-2xl p-6 mb-6">
        <div className="flex justify-between items-start gap-4">
          <div className="min-w-0">
            <h1 className="text-2xl font-bold mb-2 truncate">{tournament.name}</h1>
            <div className="flex items-center gap-2 flex-wrap text-sm text-fg-muted">
              <span>{tournament.totalRounds} rondas</span>
              <span>·</span>
              <span>
                {tournament.topCutSize > 0 ? `Top ${tournament.topCutSize}` : 'Sin Top Cut'}
              </span>
              <span>·</span>
              <TournamentStatusBadge
                status={tournament.status}
                className={isSwiss ? 'anim-round-pulse' : ''}
              />
            </div>
          </div>
          {isSwiss && tournament.currentRound > 0 && (
            <div className="text-right shrink-0">
              <div className="text-xs text-fg-muted uppercase tracking-wider">Ronda</div>
              <div className="text-3xl font-bold text-gold leading-none mt-1">
                {tournament.currentRound}
                <span className="text-fg-muted text-lg font-medium">
                  /{tournament.totalRounds}
                </span>
              </div>
            </div>
          )}
        </div>
      </header>

      {champion && (
        <div className="bg-gold/15 border-2 border-gold/40 p-8 rounded-2xl mb-6 text-center anim-champion anim-glow">
          <div className="text-5xl mb-2">🏆</div>
          <div className="text-xs text-gold uppercase tracking-[0.2em] font-semibold mb-1">
            Campeón
          </div>
          <div className="text-2xl font-bold">{champion.name}</div>
        </div>
      )}

      {/* SECCIÓN DE JUGADORES */}
      <section className="mb-6">
        <div className="flex items-baseline justify-between mb-3">
          <h2 className="text-lg font-semibold">
            Jugadores
            <span className="ml-2 text-sm text-fg-muted font-normal">
              {activePlayers.length} activos
              {players.length !== activePlayers.length
                ? ` · ${players.length - activePlayers.length} dropped`
                : ''}
            </span>
          </h2>
        </div>

        {isSetup && (
          <form onSubmit={addPlayer} className="flex gap-2 mb-4">
            <input
              type="text"
              value={newPlayerName}
              onChange={(e) => setNewPlayerName(e.target.value)}
              placeholder="Nombre del duelista"
              className={`${inputCls} flex-1`}
            />
            <Button type="submit">Agregar</Button>
          </form>
        )}

        <ul className="bg-surface border border-border rounded-xl divide-y divide-border">
          {players.map((p) => (
<li
  key={p.id}
  className="flex justify-between items-center px-4 py-3 animate-player-in"
>              <span className={p.dropped ? 'line-through text-fg-muted' : ''}>
                {p.name}
                {p.hadBye && (
                  <span className="text-xs text-gold ml-2 font-medium">(bye)</span>
                )}
              </span>
              {!p.dropped && !isFinished && (
                <button
                  onClick={() => dropPlayer(p.id!)}
                  className="text-xs text-rose-400 hover:text-rose-300 hover:underline"
                >
                  Drop
                </button>
              )}
            </li>
          ))}
        </ul>
      </section>

      {error && (
        <div
          key={error}
          className="bg-rose-950/60 border border-rose-800 text-rose-200 p-3 rounded-lg mb-4 text-sm anim-shake"
        >
          {error}
        </div>
      )}

      {/* CONTROLES DE SETUP */}
      {isSetup && (
        <div className="bg-surface border border-border rounded-xl p-5 mb-8">
          <p className="text-sm text-fg-muted mb-4">
            Cuando tengas a todos los jugadores registrados, inicia el torneo para generar la
            primera ronda (los emparejamientos se sortean al azar).
          </p>
          <Button
            variant="success"
            onClick={startTournament}
            disabled={activePlayers.length < 2}
          >
            Iniciar torneo
          </Button>
        </div>
      )}

      {/* PANEL DE RONDA (SUIZA) */}
            {isSwiss && currentRoundData && (
        <section key={tournament.currentRound} className="mb-8 animate-round-in">
          <RoundPanel round={currentRoundData} tournamentId={tournamentId} />

          {tournament.currentRound < tournament.totalRounds && (
            <Button
              onClick={advanceRound}
              disabled={!allRoundMatchesComplete}
              className="mt-4 w-full"
            >
              {allRoundMatchesComplete
                ? 'Generar siguiente ronda'
                : 'Completa todos los resultados para continuar'}
            </Button>
          )}

          {allSwissRoundsComplete && (
            <div className="mt-4 bg-gold/10 border border-gold/30 p-5 rounded-xl space-y-3">
              <p className="font-semibold text-gold">
                ¡Todas las rondas suizas terminaron!
              </p>
              <div className="flex gap-2 flex-wrap">
                {tournament.topCutSize > 0 && (
                  <Button variant="primary" onClick={startTopCut}>
                    Iniciar Top {tournament.topCutSize}
                  </Button>
                )}
                <Button variant="secondary" onClick={finishTournament}>
                  Finalizar torneo
                </Button>
              </div>
            </div>
          )}
        </section>
      )}

      {/* PANEL DE RONDA (TOP CUT) */}
            {isTopCut && currentRoundData && (
        <section key={tournament.currentRound} className="mb-8 animate-round-in">
          <RoundPanel
            round={currentRoundData}
            tournamentId={tournamentId}
            isTopCut={true}
          />

          {allRoundMatchesComplete && (
            <>
              {currentRoundMatches.length === 1 ? (
                <Button
                  variant="primary"
                  onClick={finishTournament}
                  className="mt-4 w-full"
                >
                  🏆 Finalizar torneo
                </Button>
              ) : (
                <Button onClick={advanceTopCut} className="mt-4 w-full">
                  Generar siguiente ronda
                </Button>
              )}
            </>
          )}
        </section>
      )}

      {/* TABLA DE POSICIONES */}
      {!isSetup && standings.length > 0 && (
        <section className="mb-8">
          <h2 className="text-lg font-semibold mb-3">
            Tabla de posiciones
            {(isTopCut || isFinished) && (
              <span className="ml-2 text-sm text-fg-muted font-normal">(Suizo)</span>
            )}
          </h2>
          <StandingsTable standings={standings} />
        </section>
      )}

 
    </div>
  )
}