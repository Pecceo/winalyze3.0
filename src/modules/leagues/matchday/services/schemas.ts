// File: src/modules/leagues/matchday/services/schemas.ts
// Descrizione: Schemi Zod per validare round e fixture del modulo leagues/matchday.
// Responsabilità: Validare dati provenienti da Supabase e fornire tipi sicuri per il modulo.

import { z } from 'zod';
import type { infer as ZInfer } from 'zod';

export const TeamMiniSchema = z.object({
  id: z.union([z.string(), z.number()]).transform(String),
  name: z.string().min(1),
  logo: z.string().url().optional().nullable(),
});
export type TeamMini = ZInfer<typeof TeamMiniSchema>;

// Round come stringa non vuota
export const RoundSchema = z.string().min(1);
export type Round = ZInfer<typeof RoundSchema>;

export const PenaltyShootoutScoreSchema = z.object({
  homeScore: z.number().int().nonnegative(),
  awayScore: z.number().int().nonnegative(),
});
export type PenaltyShootoutScore = ZInfer<typeof PenaltyShootoutScoreSchema>;

export const FixtureSchema = z.object({
  id: z.union([z.string(), z.number()]).transform(String),
  league_id: z.union([z.string(), z.number()]).transform(String),
  season_id: z.union([z.string(), z.number()]).transform(String).optional().nullable(),

  round: RoundSchema,
  stage_id: z.union([z.string(), z.number()]).transform(String).optional().nullable(),
  round_id: z.union([z.string(), z.number()]).transform(String).optional().nullable(),

  date: z
    .union([z.string(), z.date()])
    .transform((v: string | Date) => (v instanceof Date ? v.toISOString() : v)),

  status: z.string().nullable().optional(),

  score_home: z.number().optional().nullable(),
  score_away: z.number().optional().nullable(),
  penaltyShootout: PenaltyShootoutScoreSchema.optional().nullable(),

  home_team: TeamMiniSchema.optional().nullable(),
  away_team: TeamMiniSchema.optional().nullable(),

  referee_id: z.union([z.string(), z.number()]).transform(String).optional().nullable(),
  referee: z
    .object({
      id: z.union([z.string(), z.number()]).transform(String),
      common_name: z.string().optional().nullable(),
    })
    .optional()
    .nullable(),
});

export type Fixture = ZInfer<typeof FixtureSchema>;

export const MatchdayRoundMetadataSchema = z.object({
  stageId: z.string(),
  seasonId: z.string(),
  roundId: z.string(),
  stageLabel: z.string().nullable(),
  roundLabel: z.string(),
  roundOrder: z.number().int().positive().nullable(),
  orderReliable: z.boolean(),
  sequenceComplete: z.boolean(),
  rosterComplete: z.boolean(),
});
export type MatchdayRoundMetadata = ZInfer<typeof MatchdayRoundMetadataSchema>;

export const MatchdayReadModelSchema = z.object({
  rounds: z.array(RoundSchema),
  roundMetadata: z.record(z.string(), MatchdayRoundMetadataSchema).default({}),
  defaultRound: RoundSchema.optional().nullable(),
  selectedRound: RoundSchema.optional().nullable(),
  fixtures: z.array(FixtureSchema),
});
export type MatchdayReadModel = ZInfer<typeof MatchdayReadModelSchema>;

export const ScheduleIndexSchema = z.object({
  league_id: z.number().int().positive(),
  season_id: z.number().int().positive(),
  completeness: z.enum(['complete', 'partial', 'unavailable']),
  snapshot_as_of: z.string().datetime().nullable(),
  unassigned_fixture_count: z.number().int().nonnegative(),
  fixtures: z.array(z.object({
    fixture_id: z.union([z.string(), z.number()]).transform(String),
    stage_id: z.union([z.string(), z.number()]).transform(String).nullable(),
    round_id: z.union([z.string(), z.number()]).transform(String).nullable(),
    kickoff_at: z.string().datetime().nullable(),
    status: z.string().nullable(),
    has_kickoff_at: z.boolean(),
  })),
});
export type ScheduleIndex = ZInfer<typeof ScheduleIndexSchema>;
