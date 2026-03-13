// File: src/modules/team/overview/services/schemas.ts
// Descrizione: Zod schemas per validare payload Supabase relativi a fixtures e insights Team Overview.
// Responsabilità: Garantire typed-safe runtime sugli array/oggetti esterni.
// Utilizzo: import { FixtureRowSchema, InsightItemSchema } from './schemas'

import { z } from 'zod';
import type { infer as ZInfer } from 'zod';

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
