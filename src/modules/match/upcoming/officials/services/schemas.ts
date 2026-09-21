// File: src/modules/match/upcoming/officials/services/schemas.ts
// Descrizione: Zod schemas e tipi per il modulo Match Upcoming / Officials.

import { z } from 'zod';
import type { infer as ZInfer } from 'zod';

const IdSchema = z.union([z.string(), z.number()]).transform((v: string | number) => String(v));

export const PlayerRefSchema = z
  .object({
    id: IdSchema,
    display_name: z.string().nullable().optional(),
    jersey: z.union([z.string(), z.number()]).nullable().optional(),
    image_path: z.string().nullable().optional(),
    team_id: IdSchema.nullable().optional(),
  })
  .passthrough();

export type PlayerRef = ZInfer<typeof PlayerRefSchema>;

export const FrequentLineupRowSchema = z
  .object({
    team_id: IdSchema,
    player_id: IdSchema,
    formation_field: z.string().nullable().optional(),
    player: PlayerRefSchema.nullable().optional(),
  })
  .passthrough();

export type FrequentLineupRow = ZInfer<typeof FrequentLineupRowSchema>;

export const LineupRowSchema = z
  .object({
    fixture_id: IdSchema,
    team_id: IdSchema,
    player_id: IdSchema,
    formation_field: z.string().nullable().optional(),
    last_updated: z.string().nullable().optional(),
    player: PlayerRefSchema.nullable().optional(),
  })
  .passthrough();

export type LineupRow = ZInfer<typeof LineupRowSchema>;

export const PlayerStatsRowSchema = z
  .object({
    fixture_id: IdSchema,
    player_id: IdSchema,
    minutes_played: z.number().nullable().optional(),
    goals: z.number().nullable().optional(),
    assist: z.number().nullable().optional(),
    rating: z.number().nullable().optional(),
  })
  .passthrough();

export type PlayerStatsRow = ZInfer<typeof PlayerStatsRowSchema>;

export const SidelinedRowSchema = z
  .object({
    id: IdSchema.optional(),
    fixture_id: IdSchema,
    team_id: IdSchema.nullable().optional(),
    player_id: IdSchema.nullable().optional(),
    type_id: z.union([z.number(), z.string()]).nullable().optional(),
    category: z.string().nullable().optional(),
    player: PlayerRefSchema.nullable().optional(),
    type: z
      .object({
        id: z.union([z.number(), z.string()]).nullable().optional(),
        name: z.string().nullable().optional(),
      })
      .nullable()
      .optional(),
  })
  .passthrough();

export type SidelinedRow = ZInfer<typeof SidelinedRowSchema>;
