// File: src/modules/leagues/statistics/services/schemas.ts
// Descrizione: Schemi Zod e tipi TS per categorie e statistiche giocatori.
// Responsabilità: Validazione runtime e contratti di tipo del modulo.
// Utilizzo: Importato da servizi, hook e componenti per tipizzazione/parse.

import { z } from 'zod';
import type { infer as ZInfer } from 'zod';

export const PlayerCategoryFieldSchema = z.union([
  z.literal('total_goals'),
  z.literal('total_assists'),
  z.literal('goal_assist_total'),
  z.literal('rating_avg'),
  z.literal('minutes_played_avg'),
  z.literal('shots_total_avg'),
  z.literal('shots_on_target_avg'),
  z.literal('key_passes_avg'),
  z.literal('successful_dribbles_avg'),
  z.literal('fouls_avg'),
  z.literal('fouls_drawn_avg'),
  z.literal('tackles_avg'),
]);

export type PlayerCategoryField = ZInfer<typeof PlayerCategoryFieldSchema>;

export const TeamCategoryFieldSchema = z.union([
  z.literal('best_attack'),
  z.literal('best_defense'),
  z.literal('shots'),
  z.literal('shots_on_target'),
  z.literal('crosses'),
  z.literal('corners'),
  z.literal('tackles'),
  z.literal('fouls'),
  z.literal('yellow_cards'),
  z.literal('red_cards'),
]);

export type TeamCategoryField = ZInfer<typeof TeamCategoryFieldSchema>;

export const StatisticsModeSchema = z.union([z.literal('teams'), z.literal('players')]);
export type StatisticsMode = ZInfer<typeof StatisticsModeSchema>;

// Backward-compatible alias for existing player-oriented services/tests.
export type CategoryField = PlayerCategoryField;

export const PlayerStatSchema = z.object({
  id: z.string(),
  name: z.string().nullable().optional(),
  display_name: z.string().nullable().optional(),
  country_id: z.number().nullable().optional(),
  photo: z.string(),
  team_name: z.string(),
  team_logo: z.string(),
  // EX-015: coercizione numerica sicura
  value: z.coerce.number(),
});

export type PlayerStat = ZInfer<typeof PlayerStatSchema>;

export const PlayerStatListSchema = z.array(PlayerStatSchema);

export const PlayerStatisticsDatasetRpcRowSchema = z.object({
  category_key: PlayerCategoryFieldSchema,
  row_rank: z.number().int().positive().nullable().optional(),
  player_id: z.number().int().nullable().optional(),
  player_name: z.string().nullable().optional(),
  player_display_name: z.string().nullable().optional(),
  country_id: z.number().int().nullable().optional(),
  player_photo_url: z.string().nullable().optional(),
  team_id: z.number().int().nullable().optional(),
  team_name: z.string().nullable().optional(),
  team_logo_url: z.string().nullable().optional(),
  stat_value: z.number().nullable().optional(),
  matches_played: z.number().int().nullable().optional(),
  category_sample_count: z.number().int().nonnegative().nullable().optional(),
  min_matches_blocked: z.boolean().nullable().optional(),
});

export type PlayerStatisticsDatasetRpcRow = ZInfer<typeof PlayerStatisticsDatasetRpcRowSchema>;
export const PlayerStatisticsDatasetRpcRowsSchema = z.array(PlayerStatisticsDatasetRpcRowSchema);

export const TeamCrossAverageRpcRowSchema = z.object({
  team_id: z.number().int().positive(),
  team_name: z.string().nullable().optional(),
  team_logo_url: z.string().nullable().optional(),
  sample_matches: z.number().int().nonnegative(),
  crosses_avg: z.number(),
});

export type TeamCrossAverageRpcRow = ZInfer<typeof TeamCrossAverageRpcRowSchema>;
export const TeamCrossAverageRpcRowsSchema = z.array(TeamCrossAverageRpcRowSchema);

export const TeamStatSchema = z.object({
  id: z.string(),
  name: z.string(),
  logo: z.string(),
  value: z.coerce.number(),
});

export type TeamStat = ZInfer<typeof TeamStatSchema>;

export const TeamStatListSchema = z.array(TeamStatSchema);

export const CategorySchema = z.object({
  field: PlayerCategoryFieldSchema,
  title: z.string(),
  excludeGoalkeepers: z.boolean().optional().default(false),
});

export type Category = ZInfer<typeof CategorySchema>;

export const TeamCategorySchema = z.object({
  field: TeamCategoryFieldSchema,
  title: z.string(),
});

export type TeamCategory = ZInfer<typeof TeamCategorySchema>;

export type StatisticsEntity = 'player' | 'team';

export type StatisticsListItem = {
  entity: StatisticsEntity;
  id: string;
  imageUri: string;
  label: string;
  secondaryImageUri?: string;
  secondaryLabel?: string;
  value: number;
};
