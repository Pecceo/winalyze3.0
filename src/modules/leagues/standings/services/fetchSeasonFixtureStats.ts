// File: src/modules/leagues/standings/services/fetchSeasonFixtureStats.ts
// Descrizione: Split casa/trasferta e statistiche gol per squadra derivate dalle fixtures FT
//   della stagione. Validato: i punti derivati coincidono con la classifica ufficiale.
// Responsabilità: Select leggera + compute puro (testabile) per le viste Casa/Trasferta/Gol.
// Utilizzo: alimenta useStandingsViews nel tab Classifica.

import { z } from 'zod';

import { getSupabaseClient, type SupabaseClientType } from '@/core/supabase';
import { logger } from '@/src/core/logger/logger';

const SCOPE = 'leagues.standings.fixtureStats';
const TIMEOUT_MS = 8000;
const FINAL_STATUSES = ['FT', 'FT_PEN', 'AET', 'AWARDED'];

const FixtureRowSchema = z.object({
  home_team_id: z.union([z.number(), z.string()]),
  away_team_id: z.union([z.number(), z.string()]),
  score_home: z.number().nullable(),
  score_away: z.number().nullable(),
});

export type FixtureResultRow = z.infer<typeof FixtureRowSchema>;

export type VenueSplit = {
  played: number;
  won: number;
  draw: number;
  lost: number;
  goalsFor: number;
  goalsAgainst: number;
  points: number;
};

export type TeamGoalsStats = {
  played: number;
  avgTotalGoals: number;
  over25Pct: number;
  bttsPct: number;
};

export type TeamSplits = {
  home: VenueSplit;
  away: VenueSplit;
  goals: TeamGoalsStats;
};

export type SeasonSplitsMap = Record<string, TeamSplits>;

const emptySplit = (): VenueSplit => ({
  played: 0,
  won: 0,
  draw: 0,
  lost: 0,
  goalsFor: 0,
  goalsAgainst: 0,
  points: 0,
});

// Compute puro: da righe fixture FT a split per squadra.
export function computeTeamSplits(rows: FixtureResultRow[]): SeasonSplitsMap {
  const map: Record<
    string,
    { home: VenueSplit; away: VenueSplit; over25: number; btts: number; totalGoals: number }
  > = {};

  const ensure = (teamId: string) =>
    (map[teamId] = map[teamId] ?? {
      home: emptySplit(),
      away: emptySplit(),
      over25: 0,
      btts: 0,
      totalGoals: 0,
    });

  for (const row of rows) {
    if (typeof row.score_home !== 'number' || typeof row.score_away !== 'number') continue;
    const homeId = String(row.home_team_id);
    const awayId = String(row.away_team_id);
    const total = row.score_home + row.score_away;
    const isOver = total > 2.5 ? 1 : 0;
    const isBtts = row.score_home > 0 && row.score_away > 0 ? 1 : 0;

    const home = ensure(homeId);
    home.home.played += 1;
    home.home.goalsFor += row.score_home;
    home.home.goalsAgainst += row.score_away;
    if (row.score_home > row.score_away) home.home.won += 1;
    else if (row.score_home === row.score_away) home.home.draw += 1;
    else home.home.lost += 1;
    home.over25 += isOver;
    home.btts += isBtts;
    home.totalGoals += total;

    const away = ensure(awayId);
    away.away.played += 1;
    away.away.goalsFor += row.score_away;
    away.away.goalsAgainst += row.score_home;
    if (row.score_away > row.score_home) away.away.won += 1;
    else if (row.score_home === row.score_away) away.away.draw += 1;
    else away.away.lost += 1;
    away.over25 += isOver;
    away.btts += isBtts;
    away.totalGoals += total;
  }

  const out: SeasonSplitsMap = {};
  for (const [teamId, agg] of Object.entries(map)) {
    agg.home.points = agg.home.won * 3 + agg.home.draw;
    agg.away.points = agg.away.won * 3 + agg.away.draw;
    const played = agg.home.played + agg.away.played;
    out[teamId] = {
      home: agg.home,
      away: agg.away,
      goals: {
        played,
        avgTotalGoals: played > 0 ? agg.totalGoals / played : 0,
        over25Pct: played > 0 ? Math.round((100 * agg.over25) / played) : 0,
        bttsPct: played > 0 ? Math.round((100 * agg.btts) / played) : 0,
      },
    };
  }
  return out;
}

type UntypedClient = {
  from: (table: string) => {
    select: (cols: string) => {
      eq: (
        col: string,
        v: number,
      ) => {
        eq: (
          col: string,
          v: number,
        ) => {
          in: (
            col: string,
            values: string[],
          ) => { abortSignal: (s: AbortSignal) => Promise<{ data: unknown; error: unknown }> };
        };
        in: (
          col: string,
          values: string[],
        ) => { abortSignal: (s: AbortSignal) => Promise<{ data: unknown; error: unknown }> };
      };
    };
  };
};

export async function fetchSeasonFixtureStats(
  leagueId: string | number,
  seasonId: string | number | null | undefined,
  signal?: AbortSignal,
  client?: SupabaseClientType,
): Promise<SeasonSplitsMap> {
  const leagueIdNum = Number(leagueId);
  const seasonIdNum = Number(seasonId);
  if (!Number.isFinite(leagueIdNum) || !Number.isFinite(seasonIdNum)) return {};

  const supabase = (client ?? getSupabaseClient()) as unknown as UntypedClient;

  const ac = new AbortController();
  const abortFromSignal = () => ac.abort((signal as { reason?: unknown } | undefined)?.reason);
  if (signal?.aborted) return {};
  signal?.addEventListener('abort', abortFromSignal);
  const timeoutId = setTimeout(() => ac.abort(), TIMEOUT_MS);
  const cleanup = () => {
    clearTimeout(timeoutId);
    signal?.removeEventListener('abort', abortFromSignal);
  };

  try {
    const { data, error } = await supabase
      .from('fixtures')
      .select('home_team_id, away_team_id, score_home, score_away')
      .eq('league_id', leagueIdNum)
      .eq('season_id', seasonIdNum)
      .in('status', FINAL_STATUSES)
      .abortSignal(ac.signal);
    cleanup();
    if (error) throw error;

    const parsed = z.array(FixtureRowSchema).safeParse(data ?? []);
    if (!parsed.success) {
      logger.warn(`${SCOPE}.ZodInvalid`, { error: parsed.error.message });
      return {};
    }

    const splits = computeTeamSplits(parsed.data);
    logger.info(`${SCOPE}.Success`, {
      leagueId: leagueIdNum,
      fixtures: parsed.data.length,
      teams: Object.keys(splits).length,
    });
    return splits;
  } catch (err) {
    cleanup();
    if ((err as { name?: string } | null)?.name === 'AbortError') {
      logger.info(`${SCOPE}.Aborted`, { leagueId: leagueIdNum });
      return {};
    }
    const msg = err instanceof Error ? err.message : String(err);
    logger.warn(`${SCOPE}.Error`, { leagueId: leagueIdNum, error: msg });
    return {};
  }
}
