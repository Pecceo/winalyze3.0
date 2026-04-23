// File: src/modules/leagues/predictions/services/schemas.ts
// Description: Zod schemas and mappers for leagues/predictions domain.

import { z } from 'zod';

import type { PredictionFixture } from '../types';

const NumericLikeSchema = z.union([z.number(), z.string()]).nullable().optional();

const TeamMiniSchema = z.object({
  id: z.union([z.string(), z.number()]).transform((value) => Number(value)),
  name: z.string().min(1),
  logo: z.string().nullable().optional(),
});

const RefereeMiniSchema = z.object({
  id: z.union([z.string(), z.number()]).transform((value) => Number(value)),
  common_name: z.string().nullable().optional(),
});

const MatchdayFixtureRowSchema = z.object({
  id: z.union([z.string(), z.number()]).transform((value) => Number(value)),
  league_id: z.union([z.string(), z.number()]).transform((value) => Number(value)),
  round: z.string().nullable().optional(),
  date: z.string().nullable().optional(),
  status: z.string().nullable().optional(),
  score_home: z
    .union([z.string(), z.number()])
    .transform((value) => Number(value))
    .nullable()
    .optional(),
  score_away: z
    .union([z.string(), z.number()])
    .transform((value) => Number(value))
    .nullable()
    .optional(),
  home_team: TeamMiniSchema.nullable().optional(),
  away_team: TeamMiniSchema.nullable().optional(),
  referee: RefereeMiniSchema.nullable().optional(),
});

type MatchdayFixtureRow = z.infer<typeof MatchdayFixtureRowSchema>;

export const PredictionFixtureTeamPacksRpcRowSchema = z.object({
  fixture_id: z.union([z.string(), z.number()]),
  league_id: z.union([z.string(), z.number()]),
  season_id: NumericLikeSchema,
  fixture_date: z.string().nullable().optional(),
  fixture_status: z.string().nullable().optional(),
  home_team_id: z.union([z.string(), z.number()]),
  away_team_id: z.union([z.string(), z.number()]),
  home_prior_sample_matches: NumericLikeSchema,
  home_recent_sample_matches: NumericLikeSchema,
  home_prior_shots: NumericLikeSchema,
  home_prior_shots_on_target: NumericLikeSchema,
  home_prior_corners: NumericLikeSchema,
  home_prior_fouls: NumericLikeSchema,
  home_prior_offsides: NumericLikeSchema,
  home_prior_yellow_cards: NumericLikeSchema,
  home_prior_red_cards: NumericLikeSchema,
  home_prior_tackles: NumericLikeSchema,
  home_prior_xg: NumericLikeSchema,
  home_prior_attacks: NumericLikeSchema,
  home_prior_dangerous_attacks: NumericLikeSchema,
  home_prior_crosses: NumericLikeSchema,
  home_prior_possession_pct: NumericLikeSchema,
  home_recent_shots: NumericLikeSchema,
  home_recent_shots_on_target: NumericLikeSchema,
  home_recent_corners: NumericLikeSchema,
  home_recent_fouls: NumericLikeSchema,
  home_recent_offsides: NumericLikeSchema,
  home_recent_yellow_cards: NumericLikeSchema,
  home_recent_red_cards: NumericLikeSchema,
  home_recent_tackles: NumericLikeSchema,
  home_recent_xg: NumericLikeSchema,
  home_recent_attacks: NumericLikeSchema,
  home_recent_dangerous_attacks: NumericLikeSchema,
  home_recent_crosses: NumericLikeSchema,
  home_recent_possession_pct: NumericLikeSchema,
  away_prior_sample_matches: NumericLikeSchema,
  away_recent_sample_matches: NumericLikeSchema,
  away_prior_shots: NumericLikeSchema,
  away_prior_shots_on_target: NumericLikeSchema,
  away_prior_corners: NumericLikeSchema,
  away_prior_fouls: NumericLikeSchema,
  away_prior_offsides: NumericLikeSchema,
  away_prior_yellow_cards: NumericLikeSchema,
  away_prior_red_cards: NumericLikeSchema,
  away_prior_tackles: NumericLikeSchema,
  away_prior_xg: NumericLikeSchema,
  away_prior_attacks: NumericLikeSchema,
  away_prior_dangerous_attacks: NumericLikeSchema,
  away_prior_crosses: NumericLikeSchema,
  away_prior_possession_pct: NumericLikeSchema,
  away_recent_shots: NumericLikeSchema,
  away_recent_shots_on_target: NumericLikeSchema,
  away_recent_corners: NumericLikeSchema,
  away_recent_fouls: NumericLikeSchema,
  away_recent_offsides: NumericLikeSchema,
  away_recent_yellow_cards: NumericLikeSchema,
  away_recent_red_cards: NumericLikeSchema,
  away_recent_tackles: NumericLikeSchema,
  away_recent_xg: NumericLikeSchema,
  away_recent_attacks: NumericLikeSchema,
  away_recent_dangerous_attacks: NumericLikeSchema,
  away_recent_crosses: NumericLikeSchema,
  away_recent_possession_pct: NumericLikeSchema,
  referee_id: NumericLikeSchema,
  referee_matches_count: NumericLikeSchema,
  referee_base_fouls_total: NumericLikeSchema,
  referee_base_yellow_cards_total: NumericLikeSchema,
  referee_base_red_cards_total: NumericLikeSchema,
  referee_team_adjusted_fouls_total: NumericLikeSchema,
  referee_team_adjusted_yellow_cards_total: NumericLikeSchema,
  referee_team_adjusted_red_cards_total: NumericLikeSchema,
  home_referee_factor_fouls: NumericLikeSchema,
  home_referee_factor_yellow_cards: NumericLikeSchema,
  home_referee_factor_red_cards: NumericLikeSchema,
  away_referee_factor_fouls: NumericLikeSchema,
  away_referee_factor_yellow_cards: NumericLikeSchema,
  away_referee_factor_red_cards: NumericLikeSchema,
});

export const PredictionFixtureTeamPacksRpcRowsSchema = z.array(
  PredictionFixtureTeamPacksRpcRowSchema,
);

export type PredictionFixtureTeamPacksRpcRow = z.infer<
  typeof PredictionFixtureTeamPacksRpcRowSchema
>;

const PlayerCandidateSourceSchema = z.enum(['lineup', 'fallback']);
const PlayerPositionGroupSchema = z.enum(['gk', 'def', 'mid', 'att', 'unknown']);

export const PredictionFixturePlayerPacksRpcRowSchema = z.object({
  fixture_id: z.union([z.string(), z.number()]),
  league_id: z.union([z.string(), z.number()]),
  season_id: NumericLikeSchema,
  home_team_id: z.union([z.string(), z.number()]),
  away_team_id: z.union([z.string(), z.number()]),
  player_id: z.union([z.string(), z.number()]),
  team_id: z.union([z.string(), z.number()]),
  candidate_source: PlayerCandidateSourceSchema,
  is_starter: z.boolean(),
  is_goalkeeper: z.boolean(),
  position_group: PlayerPositionGroupSchema,
  player_name: z.string().min(1),
  player_image_path: z.string().nullable().optional(),
  recent_sample_matches: NumericLikeSchema,
  prior_sample_matches: NumericLikeSchema,
  recent_expected_minutes: NumericLikeSchema,
  prior_shots_per90: NumericLikeSchema,
  prior_shots_on_target_per90: NumericLikeSchema,
  prior_key_passes_per90: NumericLikeSchema,
  prior_tackles_per90: NumericLikeSchema,
  prior_fouls_per90: NumericLikeSchema,
  prior_fouls_drawn_per90: NumericLikeSchema,
  prior_interceptions_per90: NumericLikeSchema,
  prior_passes_per90: NumericLikeSchema,
  prior_successful_dribbles_per90: NumericLikeSchema,
  prior_duels_won_per90: NumericLikeSchema,
  prior_aerials_won_per90: NumericLikeSchema,
  prior_offsides_per90: NumericLikeSchema,
  prior_yellow_cards_per90: NumericLikeSchema,
  prior_saves_per90: NumericLikeSchema,
  prior_xg_per90: NumericLikeSchema,
  prior_xa_per90: NumericLikeSchema,
  prior_accurate_pass_pct: NumericLikeSchema,
  recent_shots_per90: NumericLikeSchema,
  recent_shots_on_target_per90: NumericLikeSchema,
  recent_key_passes_per90: NumericLikeSchema,
  recent_tackles_per90: NumericLikeSchema,
  recent_fouls_per90: NumericLikeSchema,
  recent_fouls_drawn_per90: NumericLikeSchema,
  recent_interceptions_per90: NumericLikeSchema,
  recent_passes_per90: NumericLikeSchema,
  recent_successful_dribbles_per90: NumericLikeSchema,
  recent_duels_won_per90: NumericLikeSchema,
  recent_aerials_won_per90: NumericLikeSchema,
  recent_offsides_per90: NumericLikeSchema,
  recent_yellow_cards_per90: NumericLikeSchema,
  recent_saves_per90: NumericLikeSchema,
  recent_xg_per90: NumericLikeSchema,
  recent_xa_per90: NumericLikeSchema,
  recent_accurate_pass_pct: NumericLikeSchema,
});

export const PredictionFixturePlayerPacksRpcRowsSchema = z.array(
  PredictionFixturePlayerPacksRpcRowSchema,
);

export type PredictionFixturePlayerPacksRpcRow = z.infer<
  typeof PredictionFixturePlayerPacksRpcRowSchema
>;

function toPredictionFixture(row: MatchdayFixtureRow): PredictionFixture | null {
  if (!Number.isFinite(row.id) || !Number.isFinite(row.league_id)) return null;
  if (!row.home_team || !row.away_team) return null;
  if (!Number.isFinite(row.home_team.id) || !Number.isFinite(row.away_team.id)) return null;

  return {
    id: row.id,
    leagueId: row.league_id,
    round: String(row.round ?? '').trim(),
    date: String(row.date ?? '').trim(),
    status: String(row.status ?? 'NS').trim() || 'NS',
    scoreHome:
      typeof row.score_home === 'number' && Number.isFinite(row.score_home) ? row.score_home : null,
    scoreAway:
      typeof row.score_away === 'number' && Number.isFinite(row.score_away) ? row.score_away : null,
    homeTeam: {
      id: row.home_team.id,
      name: row.home_team.name,
      logo: row.home_team.logo ?? null,
    },
    awayTeam: {
      id: row.away_team.id,
      name: row.away_team.name,
      logo: row.away_team.logo ?? null,
    },
    referee: row.referee
      ? {
          id: Number.isFinite(Number(row.referee.id)) ? Number(row.referee.id) : null,
          commonName: row.referee.common_name ?? null,
        }
      : null,
  };
}

export function mapPredictionFixtures(rows: unknown[]): PredictionFixture[] {
  if (!Array.isArray(rows)) return [];

  return rows
    .map((row) => MatchdayFixtureRowSchema.safeParse(row))
    .filter((result): result is { success: true; data: MatchdayFixtureRow } => result.success)
    .map((result) => toPredictionFixture(result.data))
    .filter((fixture): fixture is PredictionFixture => fixture !== null)
    .sort((a, b) => {
      const aParsed = a.date ? Date.parse(a.date) : Number.NaN;
      const bParsed = b.date ? Date.parse(b.date) : Number.NaN;
      const aTs = Number.isFinite(aParsed) ? aParsed : Number.MAX_SAFE_INTEGER;
      const bTs = Number.isFinite(bParsed) ? bParsed : Number.MAX_SAFE_INTEGER;
      return aTs - bTs;
    });
}
