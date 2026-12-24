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

/**
 * Empareja una lista de jugadores evitando revanchas mediante backtracking.
 * Si allowRematch es false, nunca empareja a dos jugadores que ya jugaron.
 */
function pairGroup(
  list: number[],
  playedAgainst: Map<number, Set<number>>,
  allowRematch: boolean
): ProposedMatch[] | null {
  if (list.length === 0) return [];
  if (list.length % 2 === 1) return null;

  const [a, ...rest] = list;

  for (let i = 0; i < rest.length; i++) {
    const b = rest[i];
    const hasPlayed = playedAgainst.get(a)?.has(b) ?? false;
    if (hasPlayed && !allowRematch) continue;

    const nextRest = [...rest.slice(0, i), ...rest.slice(i + 1)];
    const sub = pairGroup(nextRest, playedAgainst, allowRematch);
    if (sub !== null) {
      return [{ playerAId: a, playerBId: b, isBye: false }, ...sub];
    }
  }

  return null;
}

function pairGroupWithFallback(
  list: number[],
  playedAgainst: Map<number, Set<number>>
): ProposedMatch[] {
  // Primero intentamos evitar todas las revanchas
  const strict = pairGroup(list, playedAgainst, false);
  if (strict !== null) return strict;

  // Si es imposible (por ejemplo, solo quedan 2 jugadores que ya jugaron),
  // permitimos revanchas como último recurso.
  const relaxed = pairGroup(list, playedAgainst, true);
  return relaxed ?? [];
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

  // Bye si el número de jugadores activos es impar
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

    if (current.length % 2 === 0) {
      result.push(...pairGroupWithFallback(current, playedAgainst));
    } else {
      // Si el grupo es impar, el último (peor clasificado del pool actual) flota.
      const floater = current[current.length - 1];
      const rest = current.slice(0, -1);

      const strict = pairGroup(rest, playedAgainst, false);
      if (strict !== null) {
        result.push(...strict);
        floating.push(floater);
      } else {
        // Probamos si otro jugador puede flotar para evitar revanchas
        let found = false;
        for (let i = current.length - 1; i >= 0; i--) {
          const candidateFloater = current[i];
          const candidateRest = [
            ...current.slice(0, i),
            ...current.slice(i + 1),
          ];
          const sub = pairGroup(candidateRest, playedAgainst, false);
          if (sub !== null) {
            result.push(...sub);
            floating.push(candidateFloater);
            found = true;
            break;
          }
        }

        if (!found) {
          // Último recurso: permitimos revanchas y flotamos al último
          result.push(...pairGroupWithFallback(rest, playedAgainst));
          floating.push(floater);
        }
      }
    }
  }

  return result;
}