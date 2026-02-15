// File: src/modules/leagues/predictions/services/schemas.ts
// Description: Zod schemas and mappers for leagues/predictions domain.

import { z } from 'zod';

import type { PredictionFixture } from '../types';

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
