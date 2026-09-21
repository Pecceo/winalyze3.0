// File: src/modules/match/upcoming/compare/types/teamStats.ts
// Descrizione: Tipi di dominio per le statistiche squadra usate nel confronto pre-match.
// Responsabilità: Esporre interfaccia TeamStats preservando l'assenza dal read model.
// Utilizzo: Tipizzazione dei servizi, hook e componenti del modulo compare.
import type { infer as ZInfer } from 'zod';

import { TeamStatsSchema } from '../schemas/teamStats';

export type TeamStats = ZInfer<typeof TeamStatsSchema>;

export const TEAM_STATS_NUMERIC_FIELDS = [
  'avg_shots_for',
  'avg_shots_against',
  'avg_shots_on_target_for',
  'avg_shots_on_target_against',
  'avg_fouls_for',
  'avg_fouls_against',
  'avg_goals_for',
  'avg_goals_against',
  'avg_tackles_for',
  'avg_tackles_against',
  'avg_offsides_for',
  'avg_offsides_against',
  'avg_corners_for',
  'avg_corners_against',
  'avg_yellow_cards_for',
  'avg_yellow_cards_against',
  'avg_red_cards_for',
  'avg_red_cards_against',
  'avg_saves_for',
  'avg_saves_against',
  'avg_possession',
  'matches_played',
] as const;

type TeamStatsField = (typeof TEAM_STATS_NUMERIC_FIELDS)[number];

const toFiniteNumberOrNull = (value: unknown): number | null => {
  if (value === null || value === undefined) return null;
  const numeric = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(numeric)) return null;
  return numeric;
};

// Fixture esplicita per test: ogni valore è un'osservazione zero, non un fallback no-data.
export const observedZeroTeamStats: TeamStats = {
  avg_shots_for: 0,
  avg_shots_against: 0,
  avg_shots_on_target_for: 0,
  avg_shots_on_target_against: 0,
  avg_fouls_for: 0,
  avg_fouls_against: 0,
  avg_goals_for: 0,
  avg_goals_against: 0,
  avg_tackles_for: 0,
  avg_tackles_against: 0,
  avg_offsides_for: 0,
  avg_offsides_against: 0,
  avg_corners_for: 0,
  avg_corners_against: 0,
  avg_yellow_cards_for: 0,
  avg_yellow_cards_against: 0,
  avg_red_cards_for: 0,
  avg_red_cards_against: 0,
  avg_saves_for: 0,
  avg_saves_against: 0,
  avg_possession: 0,
  matches_played: 0,
};

export function sanitizeTeamStats(stats?: Partial<TeamStats> | null): TeamStats | null {
  if (!stats) return null;

  return TEAM_STATS_NUMERIC_FIELDS.reduce((acc, key) => {
    acc[key] = toFiniteNumberOrNull(stats[key as TeamStatsField]);
    return acc;
  }, {} as TeamStats);
}
