// File: src/modules/match/upcoming/analysis/types/index.ts
// Tipi e schemi Zod per il modulo PreMatch Analysis

import { z } from 'zod';
import type { infer as ZInfer } from 'zod';

export const AnalysisModeSchema = z.enum(['U/O Squadra', 'U/O Partita', '1X2']);
export type AnalysisMode = ZInfer<typeof AnalysisModeSchema>;

export const LocationFilterSchema = z.enum(['Tutte', 'Casa/Trasferta']);
export type LocationFilter = ZInfer<typeof LocationFilterSchema>;

export const StatTypeSchema = z.enum([
  'Tiri Totali',
  'Tiri In Porta',
  'Falli',
  'Contrasti',
  'Fuorigioco',
  "Calci d'Angolo",
  'Cartellini Gialli',
  'Cartellini Rossi',
  'Parate',
  'Possesso Palla',
]);
export type StatType = ZInfer<typeof StatTypeSchema>;

export const MatchStatisticsSchema = z
  .object({
    shots_home: z.number().nullable().optional(),
    shots_away: z.number().nullable().optional(),
    shots_on_target_home: z.number().nullable().optional(),
    shots_on_target_away: z.number().nullable().optional(),
    fouls_home: z.number().nullable().optional(),
    fouls_away: z.number().nullable().optional(),
    tackles_home: z.number().nullable().optional(),
    tackles_away: z.number().nullable().optional(),
    offsides_home: z.number().nullable().optional(),
    offsides_away: z.number().nullable().optional(),
    corners_home: z.number().nullable().optional(),
    corners_away: z.number().nullable().optional(),
    yellow_cards_home: z.number().nullable().optional(),
    yellow_cards_away: z.number().nullable().optional(),
    red_cards_home: z.number().nullable().optional(),
    red_cards_away: z.number().nullable().optional(),
    saves_home: z.number().nullable().optional(),
    saves_away: z.number().nullable().optional(),
    possession_home: z.number().nullable().optional(),
    possession_away: z.number().nullable().optional(),
  })
  .partial();
export type MatchStatistics = ZInfer<typeof MatchStatisticsSchema>;


export const TeamSchema = z.object({ id: z.string(), name: z.string(), logo: z.string() });
export type Team = ZInfer<typeof TeamSchema>;

export const MatchTeamSchema = z.object({ name: z.string(), logo: z.string() });

export const MatchDataSchema = z.object({
  id: z.number(),
  date: z.string(),
  home_team_id: z.number(),
  away_team_id: z.number(),
  home_team: MatchTeamSchema,
  away_team: MatchTeamSchema,
  match_statistics: MatchStatisticsSchema.optional(),
});
export type MatchData = ZInfer<typeof MatchDataSchema>;

export const FiltersSchema = z.object({
  analysisMode: AnalysisModeSchema,
  locationFilter: LocationFilterSchema,
  selectedStat: StatTypeSchema,
});
export type Filters = ZInfer<typeof FiltersSchema>;
