import type { Match } from './types'
import type { StandingRow } from './standings'

export interface BracketSlot {
  playerAId: number
  playerBId: number
}

/**
 * Genera el orden de posiciones del bracket para N jugadores.
 * Index = posición en el bracket, valor = número de seed (1-based).
 * Seeds 1 y 2 quedan en mitades opuestas, solo pueden encontrarse en la final.
 */
export function generateBracketOrder(size: number): number[] {
  if (size < 1 || (size & (size - 1)) !== 0) {
    throw new Error(`El tamaño del bracket debe ser potencia de 2, recibido: ${size}`)
  }
  if (size === 1) return [1]
  const prev = generateBracketOrder(size / 2)
  const result: number[] = []
  for (const seed of prev) {
    result.push(seed)
    result.push(size + 1 - seed)
  }
  return result
}

/**
 * Construye la primera ronda del Top Cut a partir de los standings finales del suizo.
 * Toma los mejores `topCutSize` jugadores activos (no dropped) y los siembra en el bracket.
 */
export function buildFirstTopCutRound(
  standings: StandingRow[],
  topCutSize: number
): BracketSlot[] {
  const qualified = standings.filter((s) => !s.dropped).slice(0, topCutSize)
  if (qualified.length < topCutSize) {
    throw new Error(
      `Solo hay ${qualified.length} jugadores activos, se necesitan ${topCutSize} para el Top ${topCutSize}`
    )
  }

  const order = generateBracketOrder(topCutSize)
  const slots: BracketSlot[] = []
  for (let i = 0; i < topCutSize; i += 2) {
    slots.push({
      playerAId: qualified[order[i] - 1].playerId,
      playerBId: qualified[order[i + 1] - 1].playerId,
    })
  }
  return slots
}

export function getWinnerId(match: Match): number | null {
  if (!match.completed || match.isDoubleLoss) return null
  if (match.playerBId === null) return match.playerAId
  if (match.gamesA > match.gamesB) return match.playerAId
  if (match.gamesB > match.gamesA) return match.playerBId
  return null
}

/**
 * Dada una ronda de Top Cut completada, devuelve los emparejamientos de la siguiente ronda.
 * Los ganadores de matches consecutivos se enfrentan entre sí.
 */
export function buildNextTopCutRound(previousMatches: Match[]): BracketSlot[] {
  const sorted = [...previousMatches].sort((a, b) => (a.id ?? 0) - (b.id ?? 0))
  if (sorted.length < 2) {
    throw new Error('Esta ronda no puede avanzar (es la final)')
  }

  const slots: BracketSlot[] = []
  for (let i = 0; i < sorted.length; i += 2) {
    const winnerA = getWinnerId(sorted[i])
    const winnerB = getWinnerId(sorted[i + 1])
    if (winnerA === null || winnerB === null) {
      throw new Error('Todos los matches de la ronda deben estar completos')
    }
    slots.push({ playerAId: winnerA, playerBId: winnerB })
  }
  return slots
}