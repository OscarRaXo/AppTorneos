import { describe, it, expect } from 'vitest';
import { calculateStandings } from './standings';
import type { Player, Match } from './types';

function makePlayers(names: string[]): Player[] {
  return names.map((name, i) => ({
    id: i + 1,
    tournamentId: 1,
    name,
    dropped: false,
    hadBye: false,
    createdAt: 0,
  }));
}

function makeMatch(
  roundId: number,
  playerAId: number,
  playerBId: number | null,
  gamesA: number,
  gamesB: number,
  isDoubleLoss = false
): Match {
  return {
    roundId,
    tournamentId: 1,
    playerAId,
    playerBId,
    gamesA,
    gamesB,
    isBye: playerBId === null,
    isDoubleLoss,
    completed: true,
  };
}

describe('calculateStandings', () => {
  it('ordena por puntos y desempata por game points (victoria 2-0 y 2-1 valen igual)', () => {
    const players = makePlayers(['Ana', 'Beto', 'Caro', 'Dani']);
    const matches: Match[] = [
      makeMatch(1, 1, 2, 2, 0), // Ana gana a Beto 2-0
      makeMatch(1, 3, 4, 2, 1), // Caro gana a Dani 2-1
      makeMatch(2, 1, 3, 2, 1), // Ana gana a Caro 2-1
      makeMatch(2, 2, 4, 2, 0), // Beto gana a Dani 2-0
    ];

    const table = calculateStandings(players, matches);

    expect(table[0].name).toBe('Ana');
    expect(table[0].points).toBe(6);

    // Caro y Beto tienen 3 puntos y mismo OMW (0.5).
    // Desempata Game Points: Caro 3 (2+1), Beto 2 (0+2).
    expect(table[1].name).toBe('Caro');
    expect(table[1].points).toBe(3);
    expect(table[2].name).toBe('Beto');
    expect(table[2].points).toBe(3);

    expect(table[3].name).toBe('Dani');
    expect(table[3].points).toBe(0);
  });

  it('una Double Loss da 0 puntos y una derrota a cada jugador', () => {
    const players = makePlayers(['Ana', 'Beto', 'Caro', 'Dani']);
    const matches: Match[] = [
      makeMatch(1, 1, 2, 0, 0, true), // Ana vs Beto -> Double Loss
      makeMatch(1, 3, 4, 2, 0),       // Caro gana a Dani 2-0
    ];

    const table = calculateStandings(players, matches);

    const ana = table.find((r) => r.name === 'Ana')!;
    const beto = table.find((r) => r.name === 'Beto')!;
    const caro = table.find((r) => r.name === 'Caro')!;

    expect(ana.points).toBe(0);
    expect(ana.matchLosses).toBe(1);
    expect(beto.points).toBe(0);
    expect(beto.matchLosses).toBe(1);
    expect(caro.points).toBe(3);
    expect(caro.matchWins).toBe(1);
  });

  it('un bye da 3 puntos pero no cuenta como oponente', () => {
    const players = makePlayers(['Ana', 'Beto', 'Caro']);
    const matches: Match[] = [
      makeMatch(1, 1, 2, 2, 0),
      makeMatch(1, 3, null, 0, 0), // Caro recibe bye
    ];

    const table = calculateStandings(players, matches);
    const ana = table.find((r) => r.name === 'Ana')!;
    const caro = table.find((r) => r.name === 'Caro')!;

    expect(caro.points).toBe(3);
    expect(caro.byes).toBe(1);
    expect(caro.omwPercent).toBe(0); // sin oponentes reales
    expect(ana.omwPercent).toBe(0);  // Beto tiene 0% de victorias
  });

  it('un jugador dropped sigue en la tabla y cuenta para OMW de sus rivales', () => {
    const players = makePlayers(['Ana', 'Beto', 'Caro', 'Dani']);
    players[1].dropped = true; // Beto hace drop
    const matches: Match[] = [
      makeMatch(1, 1, 2, 2, 1), // Ana gana a Beto 2-1
      makeMatch(1, 3, 4, 2, 0), // Caro gana a Dani 2-0
    ];

    const table = calculateStandings(players, matches);
    const beto = table.find((r) => r.name === 'Beto')!;
    const ana = table.find((r) => r.name === 'Ana')!;

    expect(beto.dropped).toBe(true);
    expect(beto.points).toBe(0);
    // El OMW de Ana incluye a Beto (MW% = 0), así que es 0
    expect(ana.omwPercent).toBe(0);
  });
});