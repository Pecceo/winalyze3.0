// File: src/modules/team/overview/services/schemas.ts
// Descrizione: Zod schemas per validare payload Supabase relativi a fixtures e insights Team Overview.
// Responsabilità: Garantire typed-safe runtime sugli array/oggetti esterni.
// Utilizzo: import { FixtureRowSchema, InsightItemSchema } from './schemas'

import { z } from 'zod';
import type { infer as ZInfer } from 'zod';

import type {
  InsightContextKey,
  InsightPeriodKey,
  InsightStatKey,
  PerformanceStatKey,
} from './teamOverviewFacts';

// Team sub object
const TeamMiniSchema = z.object({
  id: z.coerce.number(),
  name: z.string().min(1),
  logo: z
    .string()
    .url()
    .optional()
    .nullable()
    .transform((v: string | null | undefined) => v ?? undefined),
});

// Status union kept open with fallback to string to avoid hard failures on new values
const StatusSchema = z.union([z.literal('FT'), z.literal('NS'), z.literal('LIVE'), z.string()]);

export const FixtureRowSchema = z.object({
  id: z.coerce.number(),
  date: z.string().min(1), // ISO string expected
  status: StatusSchema,
  league_id: z.number().nullable().optional(),
  season_id: z.number().nullable().optional(),
  score_home: z.number().nullable().optional(),
  score_away: z.number().nullable().optional(),
  home_team_id: z.coerce.number(),
  away_team_id: z.coerce.number(),
  home_team: TeamMiniSchema,
  away_team: TeamMiniSchema,
});

export type FixtureRow = ZInfer<typeof FixtureRowSchema>;

export const InsightItemSchema = z.object({
  message: z.string().min(1),
  type: z.enum(['increase', 'decrease']),
  polarity: z.enum(['positive', 'negative']),
  period: z.enum(['last10', 'last5']),
  context: z.string().min(1),
});

export type InsightItem = ZInfer<typeof InsightItemSchema>;

export const FixtureListSchema = z.array(FixtureRowSchema);
export const InsightListSchema = z.array(InsightItemSchema);

export const PlayerLeaderSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  displayName: z
    .string()
    .nullable()
    .optional()
    .transform((v) => v ?? undefined),
  photo: z
    .string()
    .nullable()
    .optional()
    .transform((v) => v ?? undefined),
  metric: z.enum(['goals', 'assists', 'rating']),
  value: z.number(),
  matchesPlayed: z.number().int().nonnegative(),
});

export type PlayerLeader = ZInfer<typeof PlayerLeaderSchema>;
export const PlayerLeaderListSchema = z.array(PlayerLeaderSchema);

const PerformanceStatKeySchema = z.custom<PerformanceStatKey>((value) =>
  [
    'avg_possession',
    'avg_shots_for',
    'avg_shots_against',
    'avg_shots_on_target_for',
    'avg_corners_for',
    'avg_fouls_for',
    'avg_yellow_cards_for',
    'avg_red_cards_for',
  ].includes(String(value)),
);

const InsightStatKeySchema = z.custom<InsightStatKey>((value) =>
  [
    'avg_shots_for',
    'avg_shots_against',
    'avg_shots_on_target_for',
    'avg_shots_on_target_against',
    'avg_fouls_for',
    'avg_fouls_against',
    'avg_offsides_for',
    'avg_offsides_against',
    'avg_yellow_cards_for',
    'avg_yellow_cards_against',
    'avg_saves_for',
    'avg_saves_against',
  ].includes(String(value)),
);

const InsightContextKeySchema = z.custom<InsightContextKey>((value) =>
  ['general', 'home', 'away'].includes(String(value)),
);

const InsightPeriodKeySchema = z.custom<InsightPeriodKey>((value) =>
  ['last10', 'last5'].includes(String(value)),
);

export const TeamOverviewPerformanceFactRpcItemSchema = z.object({
  key: PerformanceStatKeySchema,
  position: z.number().int().positive(),
  total: z.number().int().positive(),
  value: z.number(),
  direction: z.enum(['top', 'bottom']),
});

export type TeamOverviewPerformanceFactRpcItem = ZInfer<
  typeof TeamOverviewPerformanceFactRpcItemSchema
>;
export const TeamOverviewPerformanceFactRpcItemListSchema = z.array(
  TeamOverviewPerformanceFactRpcItemSchema,
);

export const TeamOverviewLeaderRpcItemSchema = z.object({
  id: z.union([z.string(), z.number()]).transform(String),
  name: z.string().nullable().optional(),
  display_name: z.string().nullable().optional(),
  photo: z.string().nullable().optional(),
  metric: z.enum(['goals', 'assists', 'rating']),
  value: z.number(),
  matches_played: z.number().int().nonnegative(),
});

export type TeamOverviewLeaderRpcItem = ZInfer<typeof TeamOverviewLeaderRpcItemSchema>;
export const TeamOverviewLeaderRpcItemListSchema = z.array(TeamOverviewLeaderRpcItemSchema);

export const TeamOverviewInsightFactRpcItemSchema = z.object({
  key: InsightStatKeySchema,
  type: z.enum(['increase', 'decrease']),
  polarity: z.enum(['positive', 'negative']),
  period: InsightPeriodKeySchema,
  context: InsightContextKeySchema,
  sample: z.number(),
  season: z.number(),
});

export type TeamOverviewInsightFactRpcItem = ZInfer<typeof TeamOverviewInsightFactRpcItemSchema>;
export const TeamOverviewInsightFactRpcItemListSchema = z.array(
  TeamOverviewInsightFactRpcItemSchema,
);

const parseArrayInput = (value: unknown) => (Array.isArray(value) ? value : []);

export const TeamOverviewRpcRowSchema = z.object({
  recent_matches: z.preprocess(parseArrayInput, FixtureListSchema),
  performance_highlights: z.preprocess(
    parseArrayInput,
    TeamOverviewPerformanceFactRpcItemListSchema,
  ),
  leaders: z.preprocess(parseArrayInput, TeamOverviewLeaderRpcItemListSchema),
  insight_facts: z.preprocess(parseArrayInput, TeamOverviewInsightFactRpcItemListSchema),
  used_season_fallback: z.boolean().optional().default(false),
});

export type TeamOverviewRpcRow = ZInfer<typeof TeamOverviewRpcRowSchema>;
export const TeamOverviewRpcRowsSchema = z.array(TeamOverviewRpcRowSchema);
