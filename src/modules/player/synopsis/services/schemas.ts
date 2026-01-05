// File: src/modules/player/synopsis/services/schemas.ts
// Zod schemas per validare payload runtime dal DB (Supabase)

import { z } from 'zod';
import type { infer as ZInfer } from 'zod';

export const OverviewStatsSchema = z.object({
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
  total_goals: z.number().int().nonnegative().default(0),
  total_assists: z.number().int().nonnegative().default(0),
  total_yellow_cards: z.number().int().nonnegative().default(0),
  total_red_cards: z.number().int().nonnegative().default(0),
});
export type OverviewStats = ZInfer<typeof OverviewStatsSchema>;

export const DetailedStatsSchema = z.object({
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

export const LineupRowSchema = z.object({
  formation_field: z.string().regex(/^[1-9][0-9]*:[1-9][0-9]*$/),
  fixture_id: z.union([z.string(), z.number()]).transform((v: string | number) => String(v)),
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

export const SuperpowerListSchema = z.array(z.string());
