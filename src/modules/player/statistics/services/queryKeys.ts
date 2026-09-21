// File: src/modules/player/statistics/services/queryKeys.ts
// Descrizione: Chiavi di cache per TanStack Query del modulo Statistiche giocatore.
// Responsabilità: Fornire fabbrica di chiavi coerenti e stabili.
// Utilizzo: Usato in usePlayerStatistics.

export const queryKeys = {
  root: ['player', 'statistics'] as const,
  stats: (
    playerId: string | number,
    filter: 'all' | 'home' | 'away',
    per90: boolean,
    scopeKey: string,
  ) =>
    [...queryKeys.root, 'stats', { playerId: String(playerId), filter, per90, scopeKey }] as const,
  heatmap: (playerId: string | number, scopeKey: string) =>
    [...queryKeys.root, 'heatmap', { playerId: String(playerId), scopeKey }] as const,
};
