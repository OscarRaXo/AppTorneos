// Un jugador dentro de un torneo
export interface Player {
  id?: number;            // Dexie lo genera automático (autoincremental)
  tournamentId: number;   // A qué torneo pertenece
  name: string;           // Nombre del duelista
  dropped: boolean;       // Si abandonó el torneo
  hadBye: boolean;        // Si ya recibió un pase de ronda (bye)
  createdAt: number;      // Timestamp de registro
}

// Configuración del torneo
export interface Tournament {
  id?: number;
  name: string;
  totalRounds: number;    // Cuántas rondas suizas hay
  topCutSize: number;     // Tamaño del Top Cut (0, 4, 8, 16...)
  currentRound: number;   // 0 = aún no empieza; 1, 2, 3...
  status: 'setup' | 'swiss' | 'topcut' | 'finished';
  createdAt: number;
}

// Una ronda del torneo
export interface Round {
  id?: number;
  tournamentId: number;
  number: number;
  type: 'swiss' | 'topcut';
}

// Un enfrentamiento (Match) entre dos jugadores
export interface Match {
  id?: number;
  roundId: number;
  tournamentId: number;
  playerAId: number;
  playerBId: number | null; // null si es un BYE (pase de ronda)
  gamesA: number;           // Juegos ganados por A (ej. 2)
  gamesB: number;           // Juegos ganados por B (ej. 1)
  isBye: boolean;
  isDoubleLoss: boolean;    // true si terminó en Double Loss (tiempo agotado)
  completed: boolean;
}