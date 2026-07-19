// File: src/modules/team/statistics/services/schemas.ts
// Descrizione: Schemi Zod per validazione response stats e coordinate tiri.
// Responsabilità: Garantire shape tipizzate e fallback sicuri in caso di dati non validi.
// Utilizzo: import { TeamStatsRowSchema, ShotCoordinateSchema, FilterSchema } from './schemas';

import { z } from 'zod';
import type { infer as ZInfer } from 'zod';

export const FilterSchema = z.enum(['all', 'home', 'away']);
export type Filter = ZInfer<typeof FilterSchema>;

export const TeamStatsRowSchema = z.object({
  avg_possession: z.number().nullable().optional(),
  avg_goals_for: z.number().nullable().optional(),
  avg_goals_against: z.number().nullable().optional(),
  avg_goals_for_1h: z.number().nullable().optional(),
  avg_goals_against_1h: z.number().nullable().optional(),
  avg_goals_for_2h: z.number().nullable().optional(),
  avg_goals_against_2h: z.number().nullable().optional(),
  avg_shots_for: z.number().nullable().optional(),
  avg_shots_against: z.number().nullable().optional(),
  avg_shots_on_target_for: z.number().nullable().optional(),
  avg_shots_on_target_against: z.number().nullable().optional(),
  avg_shots_off_for: z.number().nullable().optional(),
  avg_shots_off_against: z.number().nullable().optional(),
  avg_shots_inside_for: z.number().nullable().optional(),
  avg_shots_inside_against: z.number().nullable().optional(),
  avg_shots_outside_for: z.number().nullable().optional(),
  avg_shots_outside_against: z.number().nullable().optional(),
  avg_shots_blocked_for: z.number().nullable().optional(),
  avg_shots_blocked_against: z.number().nullable().optional(),
  avg_corners_for: z.number().nullable().optional(),
  avg_corners_against: z.number().nullable().optional(),
  avg_fouls_for: z.number().nullable().optional(),
  avg_fouls_against: z.number().nullable().optional(),
  avg_offsides_for: z.number().nullable().optional(),
  avg_offsides_against: z.number().nullable().optional(),
  avg_yellow_cards_for: z.number().nullable().optional(),
  avg_yellow_cards_against: z.number().nullable().optional(),
  avg_red_cards_for: z.number().nullable().optional(),
  avg_red_cards_against: z.number().nullable().optional(),
  avg_saves_for: z.number().nullable().optional(),
  avg_saves_against: z.number().nullable().optional(),
  avg_tackles_for: z.number().nullable().optional(),
  avg_tackles_against: z.number().nullable().optional(),
  avg_interceptions_for: z.number().nullable().optional(),
  avg_interceptions_against: z.number().nullable().optional(),
  avg_throwins_for: z.number().nullable().optional(),
  avg_throwins_against: z.number().nullable().optional(),
  avg_attacks_for: z.number().nullable().optional(),
  avg_attacks_against: z.number().nullable().optional(),
  avg_dangerous_attacks_for: z.number().nullable().optional(),
  avg_dangerous_attacks_against: z.number().nullable().optional(),
  avg_passes_for: z.number().nullable().optional(),
  avg_passes_against: z.number().nullable().optional(),
  avg_accurate_passes_for: z.number().nullable().optional(),
  avg_accurate_passes_against: z.number().nullable().optional(),
  pass_accuracy_for_pct: z.number().nullable().optional(),
  pass_accuracy_against_pct: z.number().nullable().optional(),
  avg_crosses_for: z.number().nullable().optional(),
  avg_crosses_against: z.number().nullable().optional(),
  avg_accurate_crosses_for: z.number().nullable().optional(),
  avg_accurate_crosses_against: z.number().nullable().optional(),
  cross_accuracy_for_pct: z.number().nullable().optional(),
  cross_accuracy_against_pct: z.number().nullable().optional(),
  avg_big_chances_for: z.number().nullable().optional(),
  avg_big_chances_against: z.number().nullable().optional(),
  avg_big_chances_missed_for: z.number().nullable().optional(),
  avg_big_chances_missed_against: z.number().nullable().optional(),
  avg_xg_for: z.number().nullable().optional(),
  avg_xg_against: z.number().nullable().optional(),
  avg_xgot_for: z.number().nullable().optional(),
  avg_xgot_against: z.number().nullable().optional(),
  shot_accuracy_for_pct: z.number().nullable().optional(),
  shot_accuracy_against_pct: z.number().nullable().optional(),
  shot_conversion_for_pct: z.number().nullable().optional(),
  shot_conversion_against_pct: z.number().nullable().optional(),
  shot_differential: z.number().nullable().optional(),
  shots_on_target_differential: z.number().nullable().optional(),
  goal_differential: z.number().nullable().optional(),
  big_chance_differential: z.number().nullable().optional(),
  xg_differential: z.number().nullable().optional(),
  xgot_differential: z.number().nullable().optional(),
  goals_minus_xg_for: z.number().nullable().optional(),
  goals_against_minus_xg_against: z.number().nullable().optional(),
});
export type TeamStatsRow = ZInfer<typeof TeamStatsRowSchema>;
export type OptionalSourceStatus = 'available' | 'empty' | 'error';

export type TeamStatsResult = {
  stats: TeamStatsRow | null;
  optionalSources: {
    xg: OptionalSourceStatus;
  };
};

export type LeagueTeamStatsRow = TeamStatsRow & {
  team_id: string;
  league_id?: number | null;
  season_id?: number | null;
};

// TS-017: Normalizzazione sicura per UI
export function normalizeTeamStatsRow(row: TeamStatsRow): TeamStatsRow {
  const coerce = (v: unknown): number | null => {
    if (v === null || v === undefined) return null;
    const n = typeof v === 'number' ? v : Number(v);
    if (!Number.isFinite(n)) return null;
    return n;
  };
  const keys = Object.keys(row) as Array<keyof TeamStatsRow>;
  const out: TeamStatsRow = {};
  for (const k of keys) {
    out[k] = coerce(row[k] as unknown);
  }
  return out;
}

export const ShotCoordinateSchema = z.object({
  playercoordinates_x: z.number().nullable(),
  playercoordinates_y: z.number().nullable(),
  shottype: z.string().nullable().optional(),
  xg: z.number().nullable().optional(),
  is_goal: z.boolean().nullable().optional(),
});
export type ShotCoordinate = ZInfer<typeof ShotCoordinateSchema>;

export const ShotCoordinateListSchema = z.array(ShotCoordinateSchema);

export const ShotHeatmapModeSchema = z.enum(['for', 'against']);
export type ShotHeatmapMode = ZInfer<typeof ShotHeatmapModeSchema>;

export const TeamShotHeatmapCoordinateSchema = ShotCoordinateSchema.extend({
  fixture_id: z.number().nullable().optional(),
  is_against: z.boolean().nullable().optional(),
  league_id: z.number().nullable().optional(),
  season_id: z.number().nullable().optional(),
  shooting_team_id: z.number().nullable().optional(),
  shot_id: z.number().nullable().optional(),
  used_season_fallback: z.boolean().nullable().optional(),
});
export type TeamShotHeatmapCoordinate = ZInfer<typeof TeamShotHeatmapCoordinateSchema>;

export const TeamShotHeatmapCoordinateListSchema = z.array(TeamShotHeatmapCoordinateSchema);
