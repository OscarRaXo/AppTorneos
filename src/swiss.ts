import type { Player, Match } from './types';
import type { StandingRow } from './standings';

export interface ProposedMatch {
  playerAId: number;
  playerBId: number | null;
  isBye: boolean;
}

/**
 * Fisher-Yates shuffle. Devuelve un arreglo nuevo (no muta el original).
 * Acepta un generador de aleatoriedad opcional para tests deterministas.
 */
export function shuffle<T>(array: T[], rng: () => number = Math.random): T[] {
  const result = [...array];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

/**
 * Emparejamientos para la PRIMERA ronda del torneo.
 * Baraja a los jugadores activos al azar y empareja consecutivos.
 * Si hay número impar, un jugador al azar recibe el bye.
 */
export function generateFirstRoundPairings(
  players: Player[],
  rng: () => number = Math.random
): ProposedMatch[] {
  const active = players.filter((p) => !p.dropped && p.id !== undefined);
  const shuffled = shuffle(active, rng);

  const result: ProposedMatch[] = [];
  const pool = shuffled.map((p) => p.id!);

  if (pool.length % 2 === 1) {
    const byeIndex = Math.floor(rng() * pool.length);
    const byePlayerId = pool[byeIndex];
    pool.splice(byeIndex, 1);
    result.push({ playerAId: byePlayerId, playerBId: null, isBye: true });
  }

  for (let i = 0; i < pool.length; i += 2) {
    result.push({ playerAId: pool[i], playerBId: pool[i + 1], isBye: false });
  }

  return result;
}

// Emparejamientos de rondas 2+ (suizo basado en standings)
export function generateSwissPairings(
  players: Player[],
  standings: StandingRow[],
  existingMatches: Match[]
): ProposedMatch[] {
  const activeIds = new Set(
    players.filter((p) => !p.dropped && p.id !== undefined).map((p) => p.id!)
  );
  const ordered = standings
    .filter((s) => activeIds.has(s.playerId))
    .map((s) => s.playerId);

  const playedAgainst = new Map<number, Set<number>>();
  for (const id of ordered) playedAgainst.set(id, new Set());
  for (const m of existingMatches) {
    if (m.playerBId !== null) {
      playedAgainst.get(m.playerAId)?.add(m.playerBId);
      playedAgainst.get(m.playerBId)?.add(m.playerAId);
    }
  }

  const playerById = new Map<number, Player>();
  for (const p of players) if (p.id !== undefined) playerById.set(p.id, p);

  const result: ProposedMatch[] = [];
  let pool = [...ordered];

  if (pool.length % 2 === 1) {
    let byeIndex = -1;
    for (let i = pool.length - 1; i >= 0; i--) {
      const p = playerById.get(pool[i]);
      if (p && !p.hadBye) {
        byeIndex = i;
        break;
      }
    }
    if (byeIndex === -1) byeIndex = pool.length - 1;

    const byePlayerId = pool[byeIndex];
    pool.splice(byeIndex, 1);
    result.push({ playerAId: byePlayerId, playerBId: null, isBye: true });
  }

  const pointsByPlayer = new Map<number, number>();
  for (const s of standings) pointsByPlayer.set(s.playerId, s.points);

  const groups = new Map<number, number[]>();
  for (const id of pool) {
    const pts = pointsByPlayer.get(id) ?? 0;
    if (!groups.has(pts)) groups.set(pts, []);
    groups.get(pts)!.push(id);
  }

  const sortedPointValues = Array.from(groups.keys()).sort((a, b) => b - a);
  let floating: number[] = [];

  for (const pts of sortedPointValues) {
    const current = [...floating, ...(groups.get(pts) ?? [])];
    floating = [];

    while (current.length >= 2) {
      const a = current.shift()!;
      let oppIndex = current.findIndex((b) => !playedAgainst.get(a)?.has(b));
      if (oppIndex === -1) oppIndex = 0;
      const b = current.splice(oppIndex, 1)[0];
      result.push({ playerAId: a, playerBId: b, isBye: false });
    }

    if (current.length === 1) {
      floating.push(current[0]);
    }
  }

  return result;
}