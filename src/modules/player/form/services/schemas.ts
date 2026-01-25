// File: src/modules/player/form/services/schemas.ts
// Descrizione: Schemi Zod per fixtures, lineups, sidelined e match arricchiti del form giocatore.

import { z } from 'zod';
import type { infer as ZInfer } from 'zod';

const TeamMiniSchema = z.object({
  id: z.coerce.number(),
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
  id: z.coerce.number(),
  date: z.string().min(1),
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
  fixture_id: z.coerce.number(),
  rating: z.number().nullable().optional(),
  minutes_played: z.number().nullable().optional(),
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

export const AppearanceStatusSchema = z.enum([
  'starter',
  'substitute',
  'bench',
  'sidelined',
  'upcoming',
]);

export const PlayerFormMatch = FixtureRow.extend({
  rating: z.number().nullable().optional(),
  minutes_played: z.number().nullable().optional(),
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
export type TPlayerFormMatch = ZInfer<typeof PlayerFormMatch>;
export type TAppearanceStatus = ZInfer<typeof AppearanceStatusSchema>;
