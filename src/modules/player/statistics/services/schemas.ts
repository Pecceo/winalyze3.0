// File: src/modules/player/statistics/services/schemas.ts
// Descrizione: Schemi Zod e mapping tabelle per le statistiche giocatore.
// Responsabilità: Validazione runtime dei payload e costanti di supporto.
// Utilizzo: Usato dai servizi e dai tipi del modulo.

import { z } from 'zod';
import type { infer as ZInfer } from 'zod';

export const FilterSchema = z.enum(['all', 'home', 'away']);
export type Filter = ZInfer<typeof FilterSchema>;

// Mappa tabella per filtro
export const TABLE_BY_FILTER = {
  all: 'player_general_stats',
  home: 'player_home_stats',
  away: 'player_away_stats',
} as const;
export type FilterKey = keyof typeof TABLE_BY_FILTER;

// Suffix helper
export const SUFFIX = {
  avg: '_avg',
  per90: '_per90',
} as const;
export type Suffix = (typeof SUFFIX)[keyof typeof SUFFIX];

// Notare i nomi reali con possibili typo (es. dribble_attemps)
export const PlayerStatsRowSchema = z.object({
  player_id: z.union([z.string(), z.number()]),
  league_id: z.number().nullable().optional(),
  season_id: z.number().nullable().optional(),
  matches_played: z.number().nullable().optional(),
  // Offensive
  shots_total_avg: z.number().nullable().optional(),
  shots_on_target_avg: z.number().nullable().optional(),
  shots_off_target_avg: z.number().nullable().optional(),
  key_passes_avg: z.number().nullable().optional(),
  accurate_passes_avg: z.number().nullable().optional(),
  accurate_passes_percentage_avg: z.number().nullable().optional(),
  passes_avg: z.number().nullable().optional(),
  passes_in_final_third_avg: z.number().nullable().optional(),
  dribble_attemps_avg: z.number().nullable().optional(),
  // Alias interno correttivo (UI-only) per gestire il typo "attemps" vs "attempts"
  dribble_attempts_avg: z.number().nullable().optional(),
  successful_dribbles_avg: z.number().nullable().optional(),
  dribbled_past_avg: z.number().nullable().optional(),
  interceptions_avg: z.number().nullable().optional(),
  tackles_avg: z.number().nullable().optional(),
  tackles_won_avg: z.number().nullable().optional(),
  tackles_won_percentage_avg: z.number().nullable().optional(),
  total_duels_avg: z.number().nullable().optional(),
  duels_won_avg: z.number().nullable().optional(),
  duels_lost_avg: z.number().nullable().optional(),
  areals_won_avg: z.number().nullable().optional(),
  areals_lost_avg: z.number().nullable().optional(),
  areals_won_percentage_avg: z.number().nullable().optional(),
  fouls_avg: z.number().nullable().optional(),
  fouls_drawn_avg: z.number().nullable().optional(),
  long_balls_avg: z.number().nullable().optional(),
  long_balls_won_avg: z.number().nullable().optional(),
  long_balls_percentage_avg: z.number().nullable().optional(),
  backward_passes_avg: z.number().nullable().optional(),
  possession_lost_avg: z.number().nullable().optional(),
  ball_recovery_avg: z.number().nullable().optional(),
  saves_avg: z.number().nullable().optional(),
  // per90 counterparts
  shots_total_per90: z.number().nullable().optional(),
  shots_on_target_per90: z.number().nullable().optional(),
  shots_off_target_per90: z.number().nullable().optional(),
  key_passes_per90: z.number().nullable().optional(),
  accurate_passes_per90: z.number().nullable().optional(),
  accurate_passes_percentage_per90: z.number().nullable().optional(),
  passes_per90: z.number().nullable().optional(),
  passes_in_final_third_per90: z.number().nullable().optional(),
  dribble_attemps_per90: z.number().nullable().optional(),
  // Alias interno correttivo (UI-only) per gestire il typo "attemps" vs "attempts"
  dribble_attempts_per90: z.number().nullable().optional(),
  successful_dribbles_per90: z.number().nullable().optional(),
  dribbled_past_per90: z.number().nullable().optional(),
  interceptions_per90: z.number().nullable().optional(),
  tackles_per90: z.number().nullable().optional(),
  tackles_won_per90: z.number().nullable().optional(),
  tackles_won_percentage_per90: z.number().nullable().optional(),
  total_duels_per90: z.number().nullable().optional(),
  duels_won_per90: z.number().nullable().optional(),
  duels_lost_per90: z.number().nullable().optional(),
  areals_won_per90: z.number().nullable().optional(),
  areals_lost_per90: z.number().nullable().optional(),
  areals_won_percentage_per90: z.number().nullable().optional(),
  fouls_per90: z.number().nullable().optional(),
  fouls_drawn_per90: z.number().nullable().optional(),
  long_balls_per90: z.number().nullable().optional(),
  long_balls_won_per90: z.number().nullable().optional(),
  long_balls_percentage_per90: z.number().nullable().optional(),
  backward_passes_per90: z.number().nullable().optional(),
  possession_lost_per90: z.number().nullable().optional(),
  ball_recovery_per90: z.number().nullable().optional(),
  saves_per90: z.number().nullable().optional(),
});

export type PlayerStatsRow = ZInfer<typeof PlayerStatsRowSchema>;

export const PlayerStatHighlightRankFactSchema = z.object({
  player_id: z.union([z.string(), z.number()]).transform((value) => String(value)),
  league_id: z.coerce.number().nullable().optional(),
  season_id: z.coerce.number().nullable().optional(),
  metric_key: z.string(),
  value: z.coerce.number().nullable().optional(),
  rank: z.coerce.number().int().positive(),
  sample_size: z.coerce.number().int().nonnegative().default(0),
  is_goalkeeper_metric: z.boolean().default(false),
  direction: z.enum(['higher', 'lower']),
  scope: z.string().nullable().optional(),
});

export const PlayerStatHighlightRankFactsSchema = z.array(PlayerStatHighlightRankFactSchema);
export type PlayerStatHighlightRankFact = ZInfer<typeof PlayerStatHighlightRankFactSchema>;
