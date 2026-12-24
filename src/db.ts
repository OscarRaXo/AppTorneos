import Dexie, { type Table } from 'dexie';
import type { Player, Tournament, Round, Match } from './types';

class TournamentDB extends Dexie {
  tournaments!: Table<Tournament, number>;
  players!: Table<Player, number>;
  rounds!: Table<Round, number>;
  matches!: Table<Match, number>;

  constructor() {
    super('yugioh-tournament-db');
    this.version(1).stores({
      tournaments: '++id, name, status',
      players: '++id, tournamentId, name',
      rounds: '++id, tournamentId, number',
      matches: '++id, roundId, tournamentId, playerAId, playerBId',
    });
  }
}

export const db = new TournamentDB();

/**
 * Borra un torneo y TODOS sus datos asociados (jugadores, rondas y matches)
 * en una única transacción atómica: si algo falla a mitad, no se borra nada.
 */
export async function deleteTournament(tournamentId: number): Promise<void> {
  await db.transaction(
    'rw',
    [db.tournaments, db.players, db.rounds, db.matches],
    async () => {
      await db.matches.where('tournamentId').equals(tournamentId).delete();
      await db.rounds.where('tournamentId').equals(tournamentId).delete();
      await db.players.where('tournamentId').equals(tournamentId).delete();
      await db.tournaments.delete(tournamentId);
    }
  );
}