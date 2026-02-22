// File: src/modules/match/upcoming/analysis/services/schemas.ts
// Descrizione: Schema Zod + tipi per le partite usate nell'analisi pre-match.
// Responsabilità: Validare il payload fixtures + join teams + match_statistics.
// Utilizzo: import { MatchDataSchema, type MatchData } from './schemas';

import { z } from 'zod';
import type { infer as ZInfer } from 'zod';

import { MatchStatisticsRowSchema } from '@/modules/match/completed/statistics/services/schemas';

const TeamRefSchema = z.object({
  name: z.string().nullable().optional(),
  logo: z.string().nullable().optional(),
});

// match_statistics join: può essere singolo oggetto o array, a seconda della relazione.
const MatchStatisticsJoinSchema = z
  .union([MatchStatisticsRowSchema, z.array(MatchStatisticsRowSchema)])
  .nullable()
  .optional();

export const MatchDataSchema = z.object({
  id: z.union([z.number(), z.string()]),
  league_id: z.union([z.number(), z.string()]).nullable().optional(),
  season_id: z.union([z.number(), z.string()]).nullable().optional(),
  home_team_id: z.union([z.number(), z.string()]).nullable().optional(),
  away_team_id: z.union([z.number(), z.string()]).nullable().optional(),
  date: z.string().nullable().optional(),
  status: z.string().nullable().optional(),
  round: z.string().nullable().optional(),
  score_home: z.number().nullable().optional(),
  score_away: z.number().nullable().optional(),
  ht_home: z.number().nullable().optional(),
  ht_away: z.number().nullable().optional(),

  home_team: TeamRefSchema.nullable().optional(),
  away_team: TeamRefSchema.nullable().optional(),

  match_statistics: MatchStatisticsJoinSchema,
});

export type MatchData = ZInfer<typeof MatchDataSchema>;
