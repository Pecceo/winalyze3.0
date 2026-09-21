// File: src/modules/leagues/teams/services/queryKeys.ts
// Descrizione: Factory di query keys per il modulo Leagues/Teams.
// Responsabilità: Esporre chiavi consistenti per TanStack Query.
// Utilizzo: Usate dagli hook useTeams.

export const leaguesTeamsQueryKeys = {
  teams: {
    all: ['leagues', 'teams'] as const,
    byLeague: (leagueId: string, seasonId?: string | number | null) =>
      ['leagues', 'teams', 'byLeague', leagueId, 'season', seasonId ?? 'all'] as const,
  },
  nextFixtures: (leagueId: string, seasonId?: string | number | null) =>
    ['leagues', 'teams', 'nextFixtures', leagueId, 'season', seasonId ?? 'all'] as const,
} as const;
