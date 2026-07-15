// File: src/modules/team/overview/services/getTeamInsights.ts
// Descrizione: Genera insight statistici basandosi su tabelle stats general/home/away con finestre last10/last5.

// Import helper/utilità
import { logger } from '@/core/logger/logger';
import { getSupabaseClient, type SupabaseClientType } from '@/core/supabase';
import {
  filterRowsByExactTeamCompetitionScope,
  getCompetitionLeagueIds,
  type TeamCompetitionScope,
} from '@/modules/team/common/competitionScope';

import { InsightListSchema, type InsightItem } from './schemas';
import {
  buildInsightMessage,
  getInsightContextLabel,
  getInsightStatConfigs,
  getInsightWindowLabel,
  resolveInsightVerb,
  type InsightContextKey,
} from './teamOverviewFacts';

type NumMap = Record<string, number | null | undefined>;

type RawStatsRow = {
  league_id?: number | null;
  season_id?: number | null;
  matches_played?: number | null;
  total_matches?: number | null;
  [key: string]: unknown;
};

type GroupResponses = { season: NumMap | null; last10: NumMap | null; last5: NumMap | null };

async function fetchStatsGroup(
  teamId: string,
  group: InsightContextKey,
  competitionScope?: TeamCompetitionScope,
  client?: SupabaseClientType | null,
): Promise<GroupResponses> {
  const supabase = client ?? getSupabaseClient();
  if (!supabase) {
    return { season: null, last10: null, last5: null };
  }
  const seasonTable = group === 'general' ? 'team_general_stats' : `team_${group}_stats`;
  const recentGroup = group === 'general' ? 'general' : group;

  const teamIdNum = Number(teamId);
  if (!Number.isFinite(teamIdNum)) {
    return { season: null, last10: null, last5: null };
  }

  const singlePair = competitionScope?.mode === 'single' ? competitionScope.pairs[0] : null;
  const scopeLeagueIds = getCompetitionLeagueIds(competitionScope);

  type StatsQuery = {
    select: (cols: string) => StatsQuery;
    eq: (col: string, value: number) => StatsQuery;
    in: (col: string, values: number[]) => StatsQuery;
    then: (
      resolve: (value: { data: RawStatsRow[] | null; error: unknown | null }) => unknown,
      reject?: (reason: unknown) => unknown,
    ) => unknown;
  };
  const fromUntyped = (table: string): StatsQuery =>
    (supabase as unknown as { from: (t: string) => StatsQuery }).from(table);

  const withScope = (query: StatsQuery): StatsQuery => {
    if (singlePair?.leagueId) {
      query = query.eq('league_id', singlePair.leagueId);
      if (singlePair.seasonId) {
        query = query.eq('season_id', singlePair.seasonId);
      }
    } else if (scopeLeagueIds.length > 0) {
      query = query.in('league_id', scopeLeagueIds);
    }
    return query;
  };

  const [seasonRes, last10Res, last5Res] = (await Promise.all([
    withScope(fromUntyped(seasonTable).select('*').eq('team_id', teamIdNum)),
    withScope(fromUntyped(`team_last10_${recentGroup}_stats`).select('*').eq('team_id', teamIdNum)),
    withScope(fromUntyped(`team_last5_${recentGroup}_stats`).select('*').eq('team_id', teamIdNum)),
  ])) as [
    { data: RawStatsRow[] | null; error: unknown | null },
    { data: RawStatsRow[] | null; error: unknown | null },
    { data: RawStatsRow[] | null; error: unknown | null },
  ];

  if (seasonRes.error || last10Res.error || last5Res.error) {
    return { season: null, last10: null, last5: null };
  }

  const aggregateRows = (rows: RawStatsRow[] | null | undefined): NumMap | null => {
    const scopedRows = filterRowsByExactTeamCompetitionScope(
      rows ?? [],
      competitionScope,
      (row) => row,
    ).rows;
    if (!scopedRows.length) return null;

    const out: NumMap = {};

    for (const stat of getInsightStatConfigs()) {
      let numerator = 0;
      let denominator = 0;
      for (const row of scopedRows) {
        const valueNum = Number(row[stat.key]);
        if (!Number.isFinite(valueNum)) continue;
        const matchesPlayed = Number(row.matches_played ?? row.total_matches);
        const weight = Number.isFinite(matchesPlayed) && matchesPlayed > 0 ? matchesPlayed : 1;
        numerator += valueNum * weight;
        denominator += weight;
      }
      out[stat.key] = denominator > 0 ? numerator / denominator : null;
    }

    return out;
  };

  return {
    season: aggregateRows(seasonRes.data),
    last10: aggregateRows(last10Res.data),
    last5: aggregateRows(last5Res.data),
  };
}

export async function getTeamInsights(
  teamId: string,
  teamName?: string,
  competitionScope?: TeamCompetitionScope,
  client?: SupabaseClientType,
): Promise<InsightItem[]> {
  try {
    const supabase = client ?? getSupabaseClient();
    if (!teamId || !supabase) return [];

    const contexts: Array<[group: 'general' | 'home' | 'away', label: string]> = [
      ['general', getInsightContextLabel('general')],
      ['home', getInsightContextLabel('home')],
      ['away', getInsightContextLabel('away')],
    ];

    const results = await Promise.all(
      contexts.map(async ([group, label]) => {
        const { season, last10, last5 } = await fetchStatsGroup(
          teamId,
          group,
          competitionScope,
          supabase,
        );
        if (!season || !last10 || !last5) return [] as InsightItem[];

        const seasonData = season;
        const last10Data = last10;
        const last5Data = last5;

        const insights: InsightItem[] = [];

        getInsightStatConfigs().forEach((stat) => {
          const seasonVal = seasonData[stat.key];
          const last10Val = last10Data[stat.key];
          const last5Val = last5Data[stat.key];
          if (
            seasonVal === null ||
            seasonVal === undefined ||
            last10Val === null ||
            last10Val === undefined ||
            last5Val === null ||
            last5Val === undefined
          )
            return;

          const s = seasonVal as number;
          const l10 = last10Val as number;
          const l5 = last5Val as number;
          const diff10 = Math.abs(l10 - s);
          if (diff10 >= 2) {
            const isIncrease = l10 > s;
            const polarity = isIncrease === stat.moreIsGood ? 'positive' : 'negative';
            insights.push({
              message: buildInsightMessage({
                teamName,
                verb: resolveInsightVerb(stat, isIncrease ? 'increase' : 'decrease'),
                contextLabel: label,
                windowLabel: getInsightWindowLabel('last10'),
                sample: l10,
                season: s,
              }),
              type: isIncrease ? 'increase' : 'decrease',
              polarity,
              period: 'last10',
              context: label,
            });
          }

          const diff5 = Math.abs(l5 - s);
          if (diff5 >= 2) {
            const isIncrease = l5 > s;
            const polarity = isIncrease === stat.moreIsGood ? 'positive' : 'negative';
            insights.push({
              message: buildInsightMessage({
                teamName,
                verb: resolveInsightVerb(stat, isIncrease ? 'increase' : 'decrease'),
                contextLabel: label,
                windowLabel: getInsightWindowLabel('last5'),
                sample: l5,
                season: s,
              }),
              type: isIncrease ? 'increase' : 'decrease',
              polarity,
              period: 'last5',
              context: label,
            });
          }
        });

        return insights;
      }),
    );

    const flat = results.flat();
    return InsightListSchema.parse(flat);
  } catch (err) {
    logger.error('[team.overview.getTeamInsights] error', err);
    return [];
  }
}
