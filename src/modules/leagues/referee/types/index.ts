// File: src/modules/leagues/referee/types/index.ts
// Descrizione: Tipi dominio per il modulo Arbitri.
// Responsabilità: Esporre shape tipizzati per UI e servizi.
// Utilizzo: import type { Referee, LeagueAverages, SortColumn, SortDirection } from '@/src/modules/leagues/referee/types';

export type Referee = {
  id: string;
  name: string;
  matchesCount: number;
  avgFoulsPerMatch: number;
  avgYellowCardsPerMatch: number;
  avgRedCardsPerMatch: number;
  // Split casa/trasferta (per partita): somma casa+trasferta ≈ media totale.
  foulsHome: number;
  foulsAway: number;
  yellowHome: number;
  yellowAway: number;
  redHome: number;
  redAway: number;
};

export type LeagueAverages = {
  fouls: number;
  yellowCards: number;
  redCards: number;
};

export type RefereeResults = {
  homeWinPct: number;
  drawPct: number;
  awayWinPct: number;
};

export type RefereeResultsMap = Record<string, RefereeResults>;

export type RefereeViewMode = 'discipline' | 'results';

export type SortColumn =
  | 'matchesCount'
  | 'avgFoulsPerMatch'
  | 'avgYellowCardsPerMatch'
  | 'avgRedCardsPerMatch'
  | 'homeWinPct'
  | 'drawPct'
  | 'awayWinPct';

export type SortDirection = 'asc' | 'desc';
