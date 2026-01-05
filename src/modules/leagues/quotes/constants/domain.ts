// File: src/modules/leagues/quotes/constants/domain.ts
// Descrizione: Costanti di dominio per il flusso Quotes.
// Responsabilità: Centralizzare valori letterali (categorie, bet types, stats, buckets).
// Utilizzo: import { QUOTES_CATEGORIES, MATCH_STATUS_UPCOMING, getStatsForCategory } from '@/modules/leagues/quotes/constants/domain';

export const MATCH_STATUS_UPCOMING = 'DA GIOCARE' as const;

export const QUOTES_CATEGORIES = ['Partita', 'Squadra', 'Giocatore'] as const;
export type Category = (typeof QUOTES_CATEGORIES)[number];

export const QUOTES_BET_TYPES = ['1X2', 'Under/Over'] as const;
export type BetType = (typeof QUOTES_BET_TYPES)[number];

export const POSITION_BUCKETS = ['PORTIERI', 'DIFENSORI', 'CENTROCAMPISTI', 'ATTACCANTI'] as const;
export type PositionBucket = (typeof POSITION_BUCKETS)[number];

export const QUOTES_STATS_PLAYER = [
  'tiri',
  'tiriInPorta',
  'falliCommessi',
  'falliSubiti',
  'cartellini',
  'fuorigioco',
  'parate',
  'contrasti',
] as const;

export const QUOTES_STATS_TEAM = [
  'tiri',
  'tiriInPorta',
  'falli',
  'calciDAngolo',
  'cartellini',
  'fuorigioco',
  'parate',
  'contrasti',
] as const;

export type PlayerStatKey = (typeof QUOTES_STATS_PLAYER)[number];
export type TeamStatKey = (typeof QUOTES_STATS_TEAM)[number];
export type QuotesStatKey = PlayerStatKey | TeamStatKey;

export function getStatsForCategory(category: Category | null): readonly string[] {
  return category === 'Giocatore' ? QUOTES_STATS_PLAYER : QUOTES_STATS_TEAM;
}
