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
      const key = [p.playerAId, p.playerBId!].sort((a, b) => a - b).join('-');
      expect(['1-2', '3-4']).not.toContain(key);
    }
  });

  it('evita revanchas cuando una Doble Derrota deja a dos jugadores en el fondo del grupo', () => {
    const players = makePlayers(['P1', 'P2', 'P3', 'P4', 'P5', 'P6', 'P7', 'P8']);
    const matches: Match[] = [
      // Ronda 1: tres resultados normales y un double loss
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
      {
        roundId: 1,
        tournamentId: 1,
        playerAId: 5,
        playerBId: 6,
        gamesA: 2,
        gamesB: 0,
        isBye: false,
        isDoubleLoss: false,
        completed: true,
      },
      {
        roundId: 1,
        tournamentId: 1,
        playerAId: 7,
        playerBId: 8,
        gamesA: 0,
        gamesB: 0,
        isBye: false,
        isDoubleLoss: true,
        completed: true,
      },
    ];

    const standings = calculateStandings(players, matches);
    const pairings = generateSwissPairings(players, standings, matches);

    expect(pairings.length).toBe(4);

    // P7 y P8 (los de doble derrota) no deben volver a enfrentarse
    for (const p of pairings) {
      const key = [p.playerAId, p.playerBId!].sort((a, b) => a - b).join('-');
      expect(key).not.toBe('7-8');
    }

    // Tampoco debe repetirse ningún enfrentamiento de la ronda 1
    const round1Pairs = new Set([
      '1-2',
      '2-1',
      '3-4',
      '4-3',
      '5-6',
      '6-5',
      '7-8',
      '8-7',
    ]);
    for (const p of pairings) {
      expect(round1Pairs.has(`${p.playerAId}-${p.playerBId}`)).toBe(false);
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