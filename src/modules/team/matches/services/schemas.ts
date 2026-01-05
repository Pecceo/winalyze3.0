// File: src/modules/team/matches/services/schemas.ts
// Descrizione: Schemi Zod per validare le partite di una squadra (intera stagione).

import { z } from 'zod';
import type { infer as ZInfer } from 'zod';

// Modelli mini per team e lega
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

const LeagueMiniSchema = z.object({
  id: z.coerce.number(),
  name: z.string().min(1),
  logo: z
    .string()
    .url()
    .optional()
    .nullable()
    .transform((v: string | null | undefined) => v ?? undefined),
});

// Status aperto per evitare rotture su nuovi valori
const StatusSchema = z.union([
  z.literal('FT'),
  z.literal('NS'),
  z.literal('LIVE'),
  z.literal('TBD'),
  z.literal('PST'),
  z.literal('CAN'),
  z.string(),
]);

export const TeamMatchSchema = z.object({
  id: z.coerce.number(),
  date: z.string().min(1), // ISO string
  status: StatusSchema,
  round: z
    .string()
    .optional()
    .nullable()
    .transform((v: string | null | undefined) => v ?? undefined),
  league_id: z
    .coerce
    .number()
    .optional()
    .nullable()
    .transform((v: number | null | undefined) =>
      v === null || v === undefined ? undefined : v,
    ),
  season_id: z
    .coerce
    .number()
    .optional()
    .nullable()
    .transform((v: number | null | undefined) =>
      v === null || v === undefined ? undefined : v,
    ),
  home_team_id: z.coerce.number(),
  away_team_id: z.coerce.number(),
  score_home: z.number().nullable().optional(),
  score_away: z.number().nullable().optional(),
  home_team: TeamMiniSchema,
  away_team: TeamMiniSchema,
  league: LeagueMiniSchema.optional(),
});

export type TeamMatch = ZInfer<typeof TeamMatchSchema>;
export const TeamMatchListSchema = z.array(TeamMatchSchema);
export type TeamMatchList = ZInfer<typeof TeamMatchListSchema>;
