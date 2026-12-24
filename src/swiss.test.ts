import { describe, it, expect } from 'vitest';
import {
  generateSwissPairings,
  generateFirstRoundPairings,
  shuffle,
} from './swiss';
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

describe('generateSwissPairings', () => {
  it('empareja 4 jugadores en 2 partidas', () => {
    const players = makePlayers(['Ana', 'Beto', 'Caro', 'Dani']);
    const standings = calculateStandings(players, []);
    const pairings = generateSwissPairings(players, standings, []);

    expect(pairings.length).toBe(2);
    expect(pairings.every((p) => !p.isBye)).toBe(true);
  });

  it('asigna bye al jugador de menor posición sin bye previo', () => {
    const players = makePlayers(['Ana', 'Beto', 'Caro']);
    const standings = calculateStandings(players, []);
    const pairings = generateSwissPairings(players, standings, []);

    expect(pairings.length).toBe(2);
    const bye = pairings.find((p) => p.isBye);
    expect(bye?.playerBId).toBeNull();
    expect(bye?.playerAId).toBe(3);
  });

  it('evita revanchas dentro del mismo grupo de puntos', () => {
    const players = makePlayers(['Ana', 'Beto', 'Caro', 'Dani']);
    const matches: Match[] = [
      {
        roundId: 1,
        tournamentId: 1,
        playerAId: 1,
        playerBId: 2,
        gamesA: 2,
        gamesB: 0,
        isBye: false,
        isDoubleLoss: false,
        completed: true,
      },
      {
        roundId: 1,
        tournamentId: 1,
        playerAId: 3,
        playerBId: 4,
        gamesA: 2,
        gamesB: 0,
        isBye: false,
        isDoubleLoss: false,
        completed: true,
      },
    ];

    const standings = calculateStandings(players, matches);
    const pairings = generateSwissPairings(players, standings, matches);

    for (const p of pairings) {
      const key = [p.playerAId, p.playerBId].sort().join('-');
      expect(['1-2', '3-4']).not.toContain(key);
    }
  });
});

describe('shuffle', () => {
  it('devuelve un arreglo nuevo con los mismos elementos', () => {
    const input = [1, 2, 3, 4, 5];
    const result = shuffle(input);
    expect(result).not.toBe(input);
    expect([...result].sort((a, b) => a - b)).toEqual([1, 2, 3, 4, 5]);
  });

  it('no muta el arreglo original', () => {
    const input = [1, 2, 3, 4, 5];
    const copy = [...input];
    shuffle(input);
    expect(input).toEqual(copy);
  });

  it('produce un orden distinto con un rng determinista', () => {
    const input = [1, 2, 3, 4, 5];
    const result = shuffle(input, () => 0);
    expect(result).not.toEqual(input);
  });
});

describe('generateFirstRoundPairings', () => {
  it('empareja a todos los jugadores cuando son pares', () => {
    const players = makePlayers(['Ana', 'Beto', 'Caro', 'Dani']);
    const pairings = generateFirstRoundPairings(players);
    expect(pairings.length).toBe(2);
    expect(pairings.every((p) => !p.isBye)).toBe(true);
    const ids = pairings
      .flatMap((p) => [p.playerAId, p.playerBId!])
      .sort((a, b) => a - b);
    expect(ids).toEqual([1, 2, 3, 4]);
  });

  it('asigna exactamente un bye cuando son impares', () => {
    const players = makePlayers(['Ana', 'Beto', 'Caro']);
    const pairings = generateFirstRoundPairings(players);
    const byes = pairings.filter((p) => p.isBye);
    expect(byes.length).toBe(1);
    expect(byes[0].playerBId).toBeNull();
    expect(pairings.length).toBe(2);
  });

  it('excluye a jugadores dropped', () => {
    const players = makePlayers(['Ana', 'Beto', 'Caro', 'Dani']);
    players[1].dropped = true;
    const pairings = generateFirstRoundPairings(players);
    const ids = pairings.flatMap((p) => [
      p.playerAId,
      ...(p.playerBId !== null ? [p.playerBId] : []),
    ]);
    expect(ids).not.toContain(2);
  });

  it('cada jugador aparece exactamente una vez', () => {
    const players = makePlayers(['Ana', 'Beto', 'Caro', 'Dani', 'Eva', 'Fer']);
    const pairings = generateFirstRoundPairings(players);
    const ids = pairings.flatMap((p) => [
      p.playerAId,
      ...(p.playerBId !== null ? [p.playerBId] : []),
    ]);
    expect(ids.sort((a, b) => a - b)).toEqual([1, 2, 3, 4, 5, 6]);
  });
});