// File: src/modules/player/form/services/schemas.ts
// Descrizione: Schemi Zod per il read model player/form e i match arricchiti del form giocatore.

import { z } from 'zod';
import type { infer as ZInfer } from 'zod';

import { isFinalStatus } from '@/shared/utils/matchStatus';

const DateLikeString = z
  .union([z.string(), z.date()])
  .transform((v: string | Date) => (v instanceof Date ? v.toISOString() : v))
  .refine((value) => Number.isFinite(Date.parse(value)), {
    message: 'Expected a valid date string',
  });

const RatingSchema = z.coerce.number().min(0).max(10).nullable().optional();
const NonNegativeIntSchema = z.coerce.number().int().min(0).nullable().optional();
const FinalFixtureStatusSchema = z.string().refine(isFinalStatus, {
  message: 'Expected a canonical final fixture status',
});

const TeamMiniSchema = z.object({
  id: z.coerce.number().int().positive(),
  name: z.string().nullable().optional(),
  logo: z.string().nullable().optional(),
});

const StatusSchema = z.union([
  z.literal('FT'),
  z.literal('NS'),
  z.literal('LIVE'),
  z.literal('TBD'),
  z.literal('PST'),
  z.literal('CAN'),
  z.string(),
]);

export const FixtureRow = z.object({
  id: z.coerce.number().int().positive(),
  date: DateLikeString,
  status: StatusSchema,
  round: z
    .string()
    .optional()
    .nullable()
    .transform((v) => v ?? undefined),
  league_id: z.coerce
    .number()
    .optional()
    .nullable()
    .transform((v) => (v === null ? undefined : v)),
  season_id: z.coerce
    .number()
    .optional()
    .nullable()
    .transform((v) => (v === null ? undefined : v)),
  home_team_id: z.coerce.number(),
  away_team_id: z.coerce.number(),
  player_team_id: z.coerce.number().optional().nullable(),
  score_home: z.number().nullable().optional(),
  score_away: z.number().nullable().optional(),
  home_team: TeamMiniSchema,
  away_team: TeamMiniSchema,
});

export const LineupRow = z.object({
  fixture_id: z.coerce.number(),
  type_id: z.coerce.number().nullable().optional(),
});

export const PlayerMatchStatsRow = z.object({
  fixture_id: z.coerce.number().int().positive(),
  rating: RatingSchema,
  minutes_played: NonNegativeIntSchema,
});

export const SidelinedRow = z.object({
  fixture_id: z.coerce.number(),
  category: z.string().nullable().optional(),
  type_id: z.coerce.number().nullable().optional(),
  type: z
    .object({
      name: z.string().nullable().optional(),
    })
    .nullable()
    .optional(),
});

export const PlayerFormMatchRpcRow = z.object({
  id: z.coerce.number().int().positive(),
  date: DateLikeString,
  status: FinalFixtureStatusSchema,
  round: z
    .union([z.string(), z.number()])
    .nullable()
    .optional()
    .transform((v) => (v === null || v === undefined ? undefined : String(v))),
  league_id: z.coerce
    .number()
    .nullable()
    .optional()
    .transform((v) => (v === null || v === undefined ? undefined : v)),
  season_id: z.coerce
    .number()
    .nullable()
    .optional()
    .transform((v) => (v === null || v === undefined ? undefined : v)),
  home_team_id: z.coerce.number().int().positive(),
  away_team_id: z.coerce.number().int().positive(),
  player_team_id: z.coerce.number().int().positive().nullable().optional(),
  score_home: z.number().nullable().optional(),
  score_away: z.number().nullable().optional(),
  home_team_name: z.string().nullable().optional(),
  home_team_logo: z.string().nullable().optional(),
  away_team_name: z.string().nullable().optional(),
  away_team_logo: z.string().nullable().optional(),
  lineup_type_id: z.coerce.number().int().nullable().optional(),
  rating: RatingSchema,
  minutes_played: NonNegativeIntSchema,
  sidelined_category: z.string().nullable().optional(),
  sidelined_type_id: z.coerce.number().int().nullable().optional(),
  sidelined_type_name: z.string().nullable().optional(),
});

export const PlayerFormMatchRpcRowsSchema = z.array(PlayerFormMatchRpcRow);

export const AppearanceStatusSchema = z.enum([
  'starter',
  'substitute',
  'bench',
  'sidelined',
  'upcoming',
]);

export const PlayerFormMatch = FixtureRow.extend({
  rating: RatingSchema,
  minutes_played: NonNegativeIntSchema,
  appearance: z.object({
    status: AppearanceStatusSchema,
    label: z.string().nullable().optional(),
    category: z.string().nullable().optional(),
    isRedCard: z.boolean().optional(),
  }),
});

export type TTeamMini = ZInfer<typeof TeamMiniSchema>;
export type TFixtureRow = ZInfer<typeof FixtureRow>;
export type TLineupRow = ZInfer<typeof LineupRow>;
export type TPlayerMatchStatsRow = ZInfer<typeof PlayerMatchStatsRow>;
export type TSidelinedRow = ZInfer<typeof SidelinedRow>;
export type TPlayerFormMatchRpcRow = ZInfer<typeof PlayerFormMatchRpcRow>;
export type TPlayerFormMatch = ZInfer<typeof PlayerFormMatch>;
export type TAppearanceStatus = ZInfer<typeof AppearanceStatusSchema>;
