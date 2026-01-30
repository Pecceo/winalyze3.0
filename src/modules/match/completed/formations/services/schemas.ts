// File: src/modules/match/completed/formations/services/schemas.ts
// Descrizione: Zod schemas per validare le tabelle usate dal modulo
// Responsabilità: Validazione runtime e tipi derivati

// Import librerie di base
import { z } from 'zod';
import type { infer as ZInfer } from 'zod';

export const PlayerRefSchema = z.object({
  id: z.number().or(z.string()),
  display_name: z.string().nullable().optional(),
  jersey: z.number().or(z.string()).nullable().optional(),
  image_path: z.string().url().nullable().optional(),
  team_id: z.number().or(z.string()).nullable().optional(),
});

export const LineupRow = z.object({
  fixture_id: z.number().or(z.string()),
  team_id: z.number().or(z.string()),
  player_id: z.number().or(z.string()),
  formation_field: z.string().nullable().optional(),
  captain: z.boolean().optional().nullable(),
  player: PlayerRefSchema.optional().nullable(),
});

export const PlayerMatchStatsRow = z.object({
  fixture_id: z.number().or(z.string()),
  player_id: z.number().or(z.string()),
  minutes_played: z.number().nullable().optional(),
  shots_total: z.number().nullable().optional(),
  shots_on_target: z.number().nullable().optional(),
  shots_off_target: z.number().nullable().optional(),
  key_passes: z.number().nullable().optional(),
  accurate_passes: z.number().nullable().optional(),
  accurate_passes_percentage: z.number().nullable().optional(),
  passes: z.number().nullable().optional(),
  passes_in_final_third: z.number().nullable().optional(),
  dribble_attemps: z.number().nullable().optional(),
  successful_dribbles: z.number().nullable().optional(),
  dribbled_past: z.number().nullable().optional(),
  interceptions: z.number().nullable().optional(),
  tackles: z.number().nullable().optional(),
  tackles_won: z.number().nullable().optional(),
  tackles_won_percentage: z.number().nullable().optional(),
  total_duels: z.number().nullable().optional(),
  duels_won: z.number().nullable().optional(),
  duels_lost: z.number().nullable().optional(),
  areals_won: z.number().nullable().optional(),
  areals_lost: z.number().nullable().optional(),
  areals_won_percentage: z.number().nullable().optional(),
  fouls: z.number().nullable().optional(),
  fouls_drawn: z.number().nullable().optional(),
  long_balls: z.number().nullable().optional(),
  long_balls_won: z.number().nullable().optional(),
  long_balls_percentage: z.number().nullable().optional(),
  backward_passes: z.number().nullable().optional(),
  possession_lost: z.number().nullable().optional(),
  ball_recovery: z.number().nullable().optional(),
  saves: z.number().nullable().optional(),
  rating: z.number().nullable().optional(),
  goals: z.number().nullable().optional(),
  assist: z.number().nullable().optional(),
});

export const SubEventRow = z.object({
  id: z.number().or(z.string()),
  fixture_id: z.number().or(z.string()),
  minute: z.union([z.string(), z.number()]),
  team_id: z.number().or(z.string()).nullable().optional(),
  player: PlayerRefSchema.nullable().optional(), // player IN
  related_player: PlayerRefSchema.nullable().optional(), // player OUT
});

export const GoalEventRow = z.object({
  player_id: z.number().or(z.string()).nullable().optional(),
  related_player_id: z.number().or(z.string()).nullable().optional(),
  minute: z.union([z.string(), z.number()]).nullable().optional(),
  type: z.number().or(z.string()).nullable().optional(),
});

export const CardEventRow = z.object({
  player_id: z.number().or(z.string()).nullable().optional(),
  minute: z.union([z.string(), z.number()]).nullable().optional(),
  type: z.number().or(z.string()).nullable().optional(),
});

export type TLineupRow = ZInfer<typeof LineupRow>;
export type TPlayerMatchStatsRow = ZInfer<typeof PlayerMatchStatsRow>;
export type TSubEventRow = ZInfer<typeof SubEventRow>;
export type TGoalEventRow = ZInfer<typeof GoalEventRow>;
export type TCardEventRow = ZInfer<typeof CardEventRow>;
