// File: src/modules/leagues/quotes/services/queryKeys.ts
// Descrizione: Factory di chiavi per TanStack Query del modulo quotes.
// Responsabilità: Creare chiavi stabili e prevedibili.
// Utilizzo: queryKeys.matches.byLeague(leagueId, seasonId)

const seasonKey = (seasonId?: string | number | null) => seasonId ?? 'all';

export const queryKeys = {
  base: ['leagues', 'quotes'] as const,
  matches: {
    byLeague: (leagueId: string, seasonId?: string | number | null) =>
      [...queryKeys.base, 'matches', leagueId, seasonKey(seasonId)] as const,
  },
  markets: {
    byFixtureCategory: (fixtureId: string, category: string) =>
      [...queryKeys.base, 'markets', fixtureId, category] as const,
  },
  odds: {
    byFixtureMarket: (fixtureId: string, marketId: string) =>
      [...queryKeys.base, 'odds', fixtureId, marketId] as const,
  },
  // Legacy keys mantenute per retrocompatibilità interna.
  teams: {
    byLeague: (leagueId: string) => [...queryKeys.base, 'teams', leagueId] as const,
  },
  players: {
    byTeam: (teamId: string) => [...queryKeys.base, 'players', teamId] as const,
  },
  bookmakers: {
    current: (scope: string) => [...queryKeys.base, 'bookmakers', scope] as const,
  },
};
