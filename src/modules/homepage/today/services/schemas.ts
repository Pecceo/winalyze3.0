// File: src/modules/homepage/today/services/schemas.ts
// Descrizione: Zod schemas per validare Match e raggruppamenti per league.

// Import librerie di base
import { z } from 'zod';
import type { infer as ZInfer } from 'zod';

export const TeamSchema = z.object({
  id: z.string(),
  name: z.string(),
  logo: z.string().nullable().optional(),
});

export const LeagueSchema = z.object({
  id: z.string(),
  name: z.string(),
  logo: z.string().nullable().optional(),
  countryFlag: z.string().nullable().optional(),
  countryName: z.string().nullable().optional(),
});

export const MatchSchema = z.object({
  id: z.string(),
  date: z.string().nullable().optional(),
  status: z.string().nullable().optional(),
  score_home: z.number().nullable().optional(),
  score_away: z.number().nullable().optional(),
  home_team: TeamSchema.nullable().optional(),
  away_team: TeamSchema.nullable().optional(),
  league: LeagueSchema.nullable().optional(),
});

export const MatchListSchema = z.array(MatchSchema);

// Tipi derivati via Zod infer per allineamento automatico agli schemi
export type Team = ZInfer<typeof TeamSchema>;
export type League = ZInfer<typeof LeagueSchema>;
export type Match = ZInfer<typeof MatchSchema>;
