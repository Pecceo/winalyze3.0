// File: src/modules/team/statistics/services/queryKeys.ts
// Descrizione: Factory per le query keys di TanStack Query.
// Responsabilità: Evitare stringhe magiche per chiavi delle query.

import type { Filter, ShotHeatmapMode } from './schemas';

export const teamStatisticsKeys = {
  root: ['team', 'statistics'] as const,
  stats: (teamId: string, filter: Filter, scopeKey: string) =>
    [...teamStatisticsKeys.root, 'stats', teamId, filter, scopeKey] as const,
  leagueStats: (leagueId: number | string, seasonId: number | string, filter: Filter) =>
    [...teamStatisticsKeys.root, 'league-stats', leagueId, seasonId, filter] as const,
  heatmap: (teamId: string, scopeKey: string, mode: ShotHeatmapMode = 'for') =>
    [...teamStatisticsKeys.root, 'heatmap', teamId, scopeKey, mode] as const,
};
