// File: src/modules/leagues/performance/services/queryKeys.ts
// Descrizione: Factory di query keys TanStack per il modulo Performance (chiavi stabili e tipizzate).
// Responsabilità: Fornire generazione coerente di chiavi per cache/query invalidation evitando duplicazioni stringhe.
// Utilizzo: Usato nei servizi (queries) e hook (useTeamPerformance) per costruire queryKey.
// Note: Nome segmenti segue pattern ['leagues','performance','stats', ...].

export const performanceQueryKeys = {
  // Chiavi sezione stats
  stats: {
    // Tutte le statistiche (base per invalidation)
    all: ['leagues', 'performance', 'stats'] as const,
    // Per league + view mode
    byLeague: (
      leagueId: string,
      viewMode: 'generale' | 'casa' | 'trasferta',
      seasonId?: string | number | null,
    ) =>
      ['leagues', 'performance', 'stats', leagueId, viewMode, 'season', seasonId ?? 'all'] as const,
  },
} as const;

// Esportazioni: named export performanceQueryKeys.
