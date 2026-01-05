// File: src/modules/team/statistics/services/queryKeys.ts
// Descrizione: Factory per le query keys di TanStack Query.
// Responsabilità: Evitare stringhe magiche per chiavi delle query.

import type { Filter } from './schemas';

export const teamStatisticsKeys = {
  root: ['team', 'statistics'] as const,
  stats: (teamId: string, filter: Filter) =>
    [...teamStatisticsKeys.root, 'stats', teamId, filter] as const,
  heatmap: (teamId: string) => [...teamStatisticsKeys.root, 'heatmap', teamId] as const,
};
