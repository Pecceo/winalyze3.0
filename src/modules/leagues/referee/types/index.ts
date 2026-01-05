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
};

export type LeagueAverages = {
  fouls: number;
  yellowCards: number;
  redCards: number;
};

export type SortColumn =
  | 'matchesCount'
  | 'avgFoulsPerMatch'
  | 'avgYellowCardsPerMatch'
  | 'avgRedCardsPerMatch';

export type SortDirection = 'asc' | 'desc';
