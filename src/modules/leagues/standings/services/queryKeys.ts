// File: src/modules/leagues/standings/services/queryKeys.ts
// Descrizione: Factory per le chiavi di TanStack Query del modulo standings.
// Responsabilità: Centralizzare i nomi delle chiavi per coerenza e invalidation.
// Utilizzo: import { standingsKeys } from './queryKeys';

export const standingsKeys = {
  all: ['leagues', 'standings'] as const,
  league: (leagueId: string, seasonId?: string | number | null) =>
    [...standingsKeys.all, leagueId, seasonId ?? 'all'] as const,
  fixtureStats: (leagueId: string, seasonId?: string | number | null) =>
    [...standingsKeys.all, leagueId, seasonId ?? 'all', 'fixture-stats'] as const,
};
