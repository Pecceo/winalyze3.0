// File: src/modules/homepage/duels/services/queryKeys.ts
// Descrizione: Factory di query keys per il modulo Duels.
// Responsabilità: Esporre chiavi consistenti e riutilizzabili per TanStack Query.
// Utilizzo: Usate dagli hooks useLeaguesList, useTeamsByLeague.

// NOTE: Immutabilità: Questo factory espone solo string literal arrays (as const) per garantire
// stabilità referenziale e assenza di collisioni; NON modificare ordine degli elementi senza
// aggiornare i consumer (invalidateQueries, setQueryData) nel modulo.
export const duelsQueryKeys = {
  leagues: {
    all: ['duels', 'leagues'] as const,
    list: (side: 'home' | 'away') => ['duels', 'leagues', 'list', side] as const,
  },
  teams: {
    all: ['duels', 'teams'] as const,
    byLeague: (
      leagueId: string | undefined,
      seasonId: string | number | null | undefined,
      side: 'home' | 'away',
    ) => ['duels', 'teams', 'byLeague', side, leagueId ?? 'none', seasonId ?? 'none'] as const,
  },
  fixture: {
    all: ['duels', 'fixture'] as const,
    resolve: (
      homeTeamId: string | number,
      awayTeamId: string | number,
      leagueId: string | number | 'any',
      seasonId: string | number | 'any',
    ) =>
      [
        'duels',
        'fixture',
        'resolve',
        String(homeTeamId),
        String(awayTeamId),
        String(leagueId),
        String(seasonId),
      ] as const,
  },
} as const;
