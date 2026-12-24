import { describe, it, expect } from 'vitest'
import {
  generateBracketOrder,
  buildFirstTopCutRound,
  buildNextTopCutRound,
  getWinnerId,
} from './topcut'
import type { Match } from './types'
import type { StandingRow } from './standings'

function makeStandings(ids: number[]): StandingRow[] {
  return ids.map((id, i) => ({
    playerId: id,
    name: `P${id}`,
    dropped: false,
    points: 100 - i,
    matchWins: 0,
    matchLosses: 0,
    byes: 0,
    mwPercent: 0,
    omwPercent: 0,
    oomwPercent: 0,
    gamePoints: 0,
  }))
}

function makeMatch(
  id: number,
  a: number,
  b: number,
  gamesA: number,
  gamesB: number
): Match {
  return {
    id,
    roundId: 1,
    tournamentId: 1,
    playerAId: a,
    playerBId: b,
    gamesA,
    gamesB,
    isBye: false,
    isDoubleLoss: false,
    completed: true,
  }
}

describe('generateBracketOrder', () => {
  it('size 2: [1, 2]', () => {
    expect(generateBracketOrder(2)).toEqual([1, 2])
  })

  it('size 4: [1, 4, 2, 3]', () => {
    expect(generateBracketOrder(4)).toEqual([1, 4, 2, 3])
  })

  it('size 8: [1, 8, 4, 5, 2, 7, 3, 6]', () => {
    expect(generateBracketOrder(8)).toEqual([1, 8, 4, 5, 2, 7, 3, 6])
  })
})

describe('buildFirstTopCutRound', () => {
  it('siembra un Top 8 correctamente', () => {
    const standings = makeStandings([10, 20, 30, 40, 50, 60, 70, 80])
    const slots = buildFirstTopCutRound(standings, 8)

    expect(slots).toEqual([
      { playerAId: 10, playerBId: 80 }, // 1 vs 8
      { playerAId: 40, playerBId: 50 }, // 4 vs 5
      { playerAId: 20, playerBId: 70 }, // 2 vs 7
      { playerAId: 30, playerBId: 60 }, // 3 vs 6
    ])
  })

  it('siembra un Top 4 correctamente', () => {
    const standings = makeStandings([10, 20, 30, 40])
    const slots = buildFirstTopCutRound(standings, 4)

    expect(slots).toEqual([
      { playerAId: 10, playerBId: 40 }, // 1 vs 4
      { playerAId: 20, playerBId: 30 }, // 2 vs 3
    ])
  })

  it('excluye a jugadores dropped de la clasificación', () => {
    const standings = makeStandings([10, 20, 30, 40, 50])
    standings[1].dropped = true // player 20 dropped
    const slots = buildFirstTopCutRound(standings, 4)

    // Activos en orden: 10, 30, 40, 50 → seeds 1, 2, 3, 4
    // Bracket [1,4,2,3] → 10 vs 50, 30 vs 40
    expect(slots).toEqual([
      { playerAId: 10, playerBId: 50 },
      { playerAId: 30, playerBId: 40 },
    ])
  })
})

describe('getWinnerId', () => {
  it('devuelve A si gamesA > gamesB', () => {
    expect(getWinnerId(makeMatch(1, 10, 20, 2, 0))).toBe(10)
    expect(getWinnerId(makeMatch(1, 10, 20, 2, 1))).toBe(10)
  })

  it('devuelve B si gamesB > gamesA', () => {
    expect(getWinnerId(makeMatch(1, 10, 20, 0, 2))).toBe(20)
    expect(getWinnerId(makeMatch(1, 10, 20, 1, 2))).toBe(20)
  })

  it('devuelve null en double loss', () => {
    const m = makeMatch(1, 10, 20, 0, 0)
    m.isDoubleLoss = true
    expect(getWinnerId(m)).toBeNull()
  })

  it('devuelve null si el match no está completo', () => {
    const m = makeMatch(1, 10, 20, 2, 0)
    m.completed = false
    expect(getWinnerId(m)).toBeNull()
  })
})

describe('buildNextTopCutRound', () => {
  it('empareja ganadores de matches consecutivos', () => {
    const matches = [
      makeMatch(1, 10, 80, 2, 0), // A=10 wins
      makeMatch(2, 40, 50, 2, 1), // A=40 wins
      makeMatch(3, 20, 70, 0, 2), // B=70 wins
      makeMatch(4, 30, 60, 2, 0), // A=30 wins
    ]
    const slots = buildNextTopCutRound(matches)
    expect(slots).toEqual([
      { playerAId: 10, playerBId: 40 },
      { playerAId: 70, playerBId: 30 },
    ])
  })
})