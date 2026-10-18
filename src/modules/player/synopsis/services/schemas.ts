// File: src/modules/player/synopsis/services/schemas.ts
// Zod schemas per validare payload runtime dal DB (Supabase)

import { z } from 'zod';
import type { infer as ZInfer } from 'zod';

export const OverviewStatsSchema = z.object({
  league_id: z.number().nullable().optional(),
  season_id: z.number().nullable().optional(),
  matches_played: z.number().int().nonnegative().default(0),
  minutes_played_avg: z.number().nonnegative().default(0),
  rating_avg: z
    .number()
    .nullable()
    .default(0)
    .transform((v: number | null) => v ?? 0),
  goals_avg: z
    .number()
    .nullable()
    .default(0)
    .transform((v: number | null) => v ?? 0),
  assists_avg: z
    .number()
    .nullable()
    .default(0)
    .transform((v: number | null) => v ?? 0),
  saves_avg: z
    .number()
    .nullable()
    .default(0)
    .transform((v: number | null) => v ?? 0),
  total_saves: z.number().int().nonnegative().nullable().optional(),
  total_cleansheets: z.number().int().nonnegative().nullable().optional(),
  total_starts: z.number().int().nonnegative().nullable().optional(),
  total_goals: z.number().int().nonnegative().default(0),
  total_assists: z.number().int().nonnegative().default(0),
  total_yellow_cards: z.number().int().nonnegative().default(0),
  total_red_cards: z.number().int().nonnegative().default(0),
});
export type OverviewStats = ZInfer<typeof OverviewStatsSchema>;

export const SeasonStatsSchema = z.object({
  league_id: z.number().nullable().optional(),
  season_id: z.number().nullable().optional(),
  matches_played: z.number().int().nonnegative().default(0),
  total_goals: z.number().int().nonnegative().default(0),
  total_assists: z.number().int().nonnegative().default(0),
  total_saves: z.number().int().nonnegative().nullable().optional(),
  total_cleansheets: z.number().int().nonnegative().nullable().optional(),
  total_starts: z.number().int().nonnegative().nullable().optional(),
  total_yellow_cards: z.number().int().nonnegative().default(0),
  total_red_cards: z.number().int().nonnegative().default(0),
});
export type SeasonStats = ZInfer<typeof SeasonStatsSchema>;

export const SuperpowersBaseStatsSchema = z.object({
  player_id: z.union([z.string(), z.number()]).transform((v: string | number) => String(v)),
  league_id: z.number().nullable().optional(),
  season_id: z.number().nullable().optional(),
  matches_played: z.number().nullable().optional(),
  total_goals: z
    .number()
    .nullable()
    .default(0)
    .transform((v: number | null) => v ?? 0),
  total_assists: z
    .number()
    .nullable()
    .default(0)
    .transform((v: number | null) => v ?? 0),
  shots_total_avg: z
    .number()
    .nullable()
    .default(0)
    .transform((v: number | null) => v ?? 0),
  shots_on_target_avg: z
    .number()
    .nullable()
    .default(0)
    .transform((v: number | null) => v ?? 0),
  key_passes_avg: z
    .number()
    .nullable()
    .default(0)
    .transform((v: number | null) => v ?? 0),
  successful_dribbles_avg: z
    .number()
    .nullable()
    .default(0)
    .transform((v: number | null) => v ?? 0),
  fouls_avg: z
    .number()
    .nullable()
    .default(0)
    .transform((v: number | null) => v ?? 0),
  fouls_drawn_avg: z
    .number()
    .nullable()
    .default(0)
    .transform((v: number | null) => v ?? 0),
  tackles_avg: z
    .number()
    .nullable()
    .default(0)
    .transform((v: number | null) => v ?? 0),
});
export type SuperpowersBaseStats = ZInfer<typeof SuperpowersBaseStatsSchema>;

export const DetailedStatsSchema = z.object({
  league_id: z.number().nullable().optional(),
  season_id: z.number().nullable().optional(),
  matches_played: z.number().nullable().optional(),
  tackles_avg: z
    .number()
    .nullable()
    .default(0)
    .transform((v: number | null) => v ?? 0),
  fouls_avg: z
    .number()
    .nullable()
    .default(0)
    .transform((v: number | null) => v ?? 0),
  duels_won_avg: z
    .number()
    .nullable()
    .default(0)
    .transform((v: number | null) => v ?? 0),
  duels_lost_avg: z
    .number()
    .nullable()
    .default(0)
    .transform((v: number | null) => v ?? 0),
  total_duels_avg: z
    .number()
    .nullable()
    .default(0)
    .transform((v: number | null) => v ?? 0),
  aerials_won_avg: z
    .number()
    .nullable()
    .default(0)
    .transform((v: number | null) => v ?? 0),
  aerials_lost_avg: z
    .number()
    .nullable()
    .default(0)
    .transform((v: number | null) => v ?? 0),
  successful_dribbles_avg: z
    .number()
    .nullable()
    .default(0)
    .transform((v: number | null) => v ?? 0),
  dribble_attempts_avg: z
    .number()
    .nullable()
    .default(0)
    .transform((v: number | null) => v ?? 0),
  accurate_passes_percentage_avg: z
    .number()
    .nullable()
    .default(0)
    .transform((v: number | null) => v ?? 0),
  passes_avg: z
    .number()
    .nullable()
    .default(0)
    .transform((v: number | null) => v ?? 0),
  ball_recovery_avg: z
    .number()
    .nullable()
    .default(0)
    .transform((v: number | null) => v ?? 0),
  possession_lost_avg: z
    .number()
    .nullable()
    .default(0)
    .transform((v: number | null) => v ?? 0),
});
export type DetailedStats = ZInfer<typeof DetailedStatsSchema>;

export const GeneralStatsSchema = z.object({
  league_id: z.number().nullable().optional(),
  season_id: z.number().nullable().optional(),
  matches_played: z.number().int().nonnegative().default(0),
  minutes_played_avg: z.number().nullable().optional(),
  goals_avg: z.number().nullable().optional(),
  expected_goals_avg: z.number().nullable().optional(),
  assists_avg: z.number().nullable().optional(),
  expected_assists_avg: z.number().nullable().optional(),
  shots_total_avg: z.number().nullable().optional(),
  shots_on_target_avg: z.number().nullable().optional(),
  shots_off_target_avg: z.number().nullable().optional(),
  key_passes_avg: z.number().nullable().optional(),
  big_chances_created_avg: z.number().nullable().optional(),
  big_chances_missed_avg: z.number().nullable().optional(),
  accurate_passes_percentage_avg: z.number().nullable().optional(),
  passes_avg: z.number().nullable().optional(),
  passes_in_final_third_avg: z.number().nullable().optional(),
  dribble_attempts_avg: z.number().nullable().optional(),
  successful_dribbles_avg: z.number().nullable().optional(),
  interceptions_avg: z.number().nullable().optional(),
  tackles_avg: z.number().nullable().optional(),
  tackles_won_avg: z.number().nullable().optional(),
  duels_won_avg: z.number().nullable().optional(),
  duels_lost_avg: z.number().nullable().optional(),
  total_duels_avg: z.number().nullable().optional(),
  aerials_won_avg: z.number().nullable().optional(),
  aerials_lost_avg: z.number().nullable().optional(),
  fouls_avg: z.number().nullable().optional(),
  fouls_drawn_avg: z.number().nullable().optional(),
  dribbled_past_avg: z.number().nullable().optional(),
  clearances_avg: z.number().nullable().optional(),
  long_balls_avg: z.number().nullable().optional(),
  long_balls_won_avg: z.number().nullable().optional(),
  backward_passes_avg: z.number().nullable().optional(),
  dispossessed_avg: z.number().nullable().optional(),
  possession_lost_avg: z.number().nullable().optional(),
  ball_recovery_avg: z.number().nullable().optional(),
  saves_avg: z.number().nullable().optional(),
  cleansheets_avg: z.number().nullable().optional(),
  goals_conceded_avg: z.number().nullable().optional(),
  expected_goals_prevented_avg: z.number().nullable().optional(),
  total_saves: z.number().int().nonnegative().optional(),
  total_cleansheets: z.number().int().nonnegative().optional(),
  total_starts: z.number().int().nonnegative().optional(),
  total_yellow_cards: z.number().int().nonnegative().optional(),
  total_red_cards: z.number().int().nonnegative().optional(),
});
export type GeneralStats = ZInfer<typeof GeneralStatsSchema>;

const parseObjectOrNull = (value: unknown) =>
  value && typeof value === 'object' && !Array.isArray(value) ? value : null;
const parseObjectOrUndefined = (value: unknown) =>
  value && typeof value === 'object' && !Array.isArray(value) ? value : undefined;

export const PlayerSynopsisSummaryMissingFlagsSchema = z.object({
  overview: z.boolean().optional().default(false),
  general_stats: z.boolean().optional().default(false),
  season_stats: z.boolean().optional().default(false),
});
export type PlayerSynopsisSummaryMissingFlags = ZInfer<
  typeof PlayerSynopsisSummaryMissingFlagsSchema
>;

export const PlayerSynopsisSummaryRpcRowSchema = z.object({
  overview: z.preprocess(parseObjectOrNull, OverviewStatsSchema.nullable()),
  general_stats: z.preprocess(parseObjectOrNull, GeneralStatsSchema.nullable()),
  season_stats: z.preprocess(parseObjectOrNull, SeasonStatsSchema.nullable()),
  sidelined_count: z.coerce.number().int().nonnegative().default(0),
  used_season_fallback: z.boolean().optional().default(false),
  missing_flags: z.preprocess(
    parseObjectOrUndefined,
    PlayerSynopsisSummaryMissingFlagsSchema.optional().default({
      overview: false,
      general_stats: false,
      season_stats: false,
    }),
  ),
});
export type PlayerSynopsisSummaryRpcRow = ZInfer<typeof PlayerSynopsisSummaryRpcRowSchema>;
export const PlayerSynopsisSummaryRpcRowsSchema = z.array(PlayerSynopsisSummaryRpcRowSchema);

const LineupFixtureTeamSchema = z.object({
  id: z.coerce.number(),
  name: z
    .string()
    .nullable()
    .optional()
    .transform((v) => v ?? ''),
  logo: z.string().nullable().optional(),
});

const LineupFixtureLeagueSchema = z.object({
  id: z.coerce.number(),
  name: z
    .string()
    .nullable()
    .optional()
    .transform((v) => v ?? ''),
  logo: z.string().nullable().optional(),
});

export const LineupRowSchema = z.object({
  formation_field: z
    .string()
    .regex(/^([1-9][0-9]*:[1-9][0-9]*|.+#[1-9][0-9]*-[1-9][0-9]*)$/)
    .nullable()
    .optional(),
  fixture_id: z.union([z.string(), z.number()]).transform((v: string | number) => String(v)),
  team_id: z.coerce
    .number()
    .refine((v) => !Number.isNaN(v), { message: 'team_id must be a valid number' }),
  type_id: z.coerce
    .number()
    .refine((v) => !Number.isNaN(v), { message: 'type_id must be a valid number' }),
  fixture: z
    .object({
      id: z.number().nullable().optional(),
      date: z.string().nullable().optional(),
      status: z.string().nullable().optional(),
      round: z.string().nullable().optional(),
      home_team_id: z.number().nullable().optional(),
      away_team_id: z.number().nullable().optional(),
      score_home: z.number().nullable().optional(),
      score_away: z.number().nullable().optional(),
      lineups_home: z.string().nullable().optional(),
      lineups_away: z.string().nullable().optional(),
      league_id: z.number().nullable().optional(),
      season_id: z.number().nullable().optional(),
      home_team: LineupFixtureTeamSchema.nullable().optional(),
      away_team: LineupFixtureTeamSchema.nullable().optional(),
      league: LineupFixtureLeagueSchema.nullable().optional(),
    })
    .nullable()
    .optional(),
});
export type LineupRow = ZInfer<typeof LineupRowSchema>;

export const MatchRatingRowSchema = z.object({
  fixture_id: z.union([z.string(), z.number()]).transform((v: string | number) => String(v)),
  rating: z
    .number()
    .refine((v: number) => Number.isFinite(v), { message: 'rating must be finite number' })
    .refine((v: number) => v > 0, { message: 'rating must be > 0' }),
});
export type MatchRatingRow = ZInfer<typeof MatchRatingRowSchema>;

export const SuperpowerRankFactSchema = z.object({
  player_id: z.union([z.string(), z.number()]).transform((v: string | number) => String(v)),
  league_id: z.coerce.number().nullable().optional(),
  season_id: z.coerce.number().nullable().optional(),
  league_name: z.string().nullable().optional(),
  position_id: z.coerce.number().nullable().optional(),
  position_name: z.string().nullable().optional(),
  metric_key: z.string(),
  value: z.coerce.number(),
  league_rank: z.coerce.number().int().positive().nullable().optional(),
  euro_rank: z.coerce.number().int().positive().nullable().optional(),
  league_sample_size: z.coerce.number().int().nonnegative().default(0),
  euro_sample_size: z.coerce.number().int().nonnegative().default(0),
  is_goalkeeper_metric: z.boolean().default(false),
  scope: z.string().nullable().optional(),
});
export const SuperpowerRankFactsSchema = z.array(SuperpowerRankFactSchema);
export type SuperpowerRankFact = ZInfer<typeof SuperpowerRankFactSchema>;

export const SuperpowerItemSchema = z.object({
  metricKey: z.string(),
  statLabel: z.string(),
  leagueRank: z.number().int().positive(),
  leagueName: z.string().nullable(),
  euroRank: z.number().int().positive().nullable(),
});
export type SuperpowerItem = ZInfer<typeof SuperpowerItemSchema>;
export const SuperpowerListSchema = z.array(SuperpowerItemSchema);
