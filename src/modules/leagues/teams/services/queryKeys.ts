// File: src/modules/leagues/teams/services/queryKeys.ts
// Descrizione: Factory di query keys per il modulo Leagues/Teams.
// Responsabilità: Esporre chiavi consistenti per TanStack Query.
// Utilizzo: Usate dagli hook useTeams.

export const leaguesTeamsQueryKeys = {
  teams: {
    all: ['leagues', 'teams'] as const,
    byLeague: (leagueId: string) => ['leagues', 'teams', 'byLeague', leagueId] as const,
  },
} as const;
