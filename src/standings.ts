import type { Player, Match } from './types';

export interface StandingRow {
  playerId: number;
  name: string;
  dropped: boolean;
  points: number;       // 3 victoria, 0 derrota o double loss
  matchWins: number;
  matchLosses: number;  // Incluye derrotas normales y double losses
  byes: number;
  mwPercent: number;    // % de victorias en matches
  omwPercent: number;   // promedio del mwPercent de los oponentes
  oomwPercent: number;  // promedio del omwPercent de los oponentes
  gamePoints: number;   // juegos individuales ganados (desempate final)
}

export function calculateStandings(players: Player[], matches: Match[]): StandingRow[] {
  const completed = matches.filter((m) => m.completed);

  // 1. Inicializar estadísticas básicas por jugador
  const stats = new Map<number, StandingRow>();
  for (const p of players) {
    if (p.id === undefined) continue;
    stats.set(p.id, {
      playerId: p.id,
      name: p.name,
      dropped: p.dropped,
      points: 0,
      matchWins: 0,
      matchLosses: 0,
      byes: 0,
      mwPercent: 0,
      omwPercent: 0,
      oomwPercent: 0,
      gamePoints: 0,
    });
  }

  const opponents = new Map<number, number[]>();
  for (const p of players) {
    if (p.id !== undefined) opponents.set(p.id, []);
  }

  // 2. Recorrer cada match completado y acumular
  for (const m of completed) {
    const a = stats.get(m.playerAId);
    if (!a) continue;

    // Caso BYE (pase de ronda)
    if (m.isBye || m.playerBId === null) {
      a.points += 3;
      a.matchWins += 1;
      a.byes += 1;
      a.gamePoints += 2; // el bye cuenta como 2-0
      continue;
    }

    const b = stats.get(m.playerBId);
    if (!b) continue;

    // Registrar oponentes (para OMW/OOMW)
    opponents.get(m.playerAId)?.push(m.playerBId);
    opponents.get(m.playerBId)?.push(m.playerAId);

    // Caso DOUBLE LOSS: ambos reciben derrota, 0 puntos, 0 game points
    if (m.isDoubleLoss) {
      a.matchLosses += 1;
      b.matchLosses += 1;
      continue;
    }

    // Victoria / derrota normal
    a.gamePoints += m.gamesA;
    b.gamePoints += m.gamesB;

    if (m.gamesA > m.gamesB) {
      a.points += 3;
      a.matchWins += 1;
      b.matchLosses += 1;
    } else {
      b.points += 3;
      b.matchWins += 1;
      a.matchLosses += 1;
    }
  }

  // 3. MW% de cada jugador: victorias / partidas jugadas
  for (const row of stats.values()) {
    const played = row.matchWins + row.matchLosses;
    row.mwPercent = played === 0 ? 0 : row.matchWins / played;
  }

  // 4. OMW%: promedio del MW% de los oponentes
  for (const [playerId, row] of stats) {
    const opps = opponents.get(playerId) ?? [];
    if (opps.length === 0) {
      row.omwPercent = 0;
    } else {
      let sum = 0;
      for (const oppId of opps) {
        sum += stats.get(oppId)?.mwPercent ?? 0;
      }
      row.omwPercent = sum / opps.length;
    }
  }

  // 5. OOMW%: promedio del OMW% de los oponentes
  for (const [playerId, row] of stats) {
    const opps = opponents.get(playerId) ?? [];
    if (opps.length === 0) {
      row.oomwPercent = 0;
    } else {
      let sum = 0;
      for (const oppId of opps) {
        sum += stats.get(oppId)?.omwPercent ?? 0;
      }
      row.oomwPercent = sum / opps.length;
    }
  }

  // 6. Orden final: Puntos → OMW% → OOMW% → Game Points → ID
  return Array.from(stats.values()).sort((x, y) => {
    if (y.points !== x.points) return y.points - x.points;
    if (y.omwPercent !== x.omwPercent) return y.omwPercent - x.omwPercent;
    if (y.oomwPercent !== x.oomwPercent) return y.oomwPercent - x.oomwPercent;
    if (y.gamePoints !== x.gamePoints) return y.gamePoints - x.gamePoints;
    return x.playerId - y.playerId;
  });
}