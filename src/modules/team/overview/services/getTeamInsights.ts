// File: src/modules/team/overview/services/getTeamInsights.ts
// Descrizione: Genera insight statistici basandosi su tabelle stats general/home/away con finestre last10/last5.

// Import helper/utilità
import { logger } from '@/core/logger/logger';
import { getSupabaseClient, type SupabaseClientType } from '@/core/supabase';
import {
  filterRowsByCompetitionScopeWithFallback,
  getCompetitionLeagueIds,
  type TeamCompetitionScope,
} from '@/modules/team/common/competitionScope';

import { to } from '../i18n/register';

import { InsightListSchema, type InsightItem } from './schemas';

type StatConfig = {
  key: string;
  moreKey: string;
  lessKey: string;
  moreFallback: string;
  lessFallback: string;
  moreIsGood: boolean;
};

const STATS_KEYS: StatConfig[] = [
  {
    key: 'avg_shots_for',
    moreKey: 'insights.verbs.shotsFor.more',
    lessKey: 'insights.verbs.shotsFor.less',
    moreFallback: 'effettuato più tiri',
    lessFallback: 'effettuato meno tiri',
    moreIsGood: true,
  },
  {
    key: 'avg_shots_against',
    moreKey: 'insights.verbs.shotsAgainst.more',
    lessKey: 'insights.verbs.shotsAgainst.less',
    moreFallback: 'subito più tiri',
    lessFallback: 'subito meno tiri',
    moreIsGood: false,
  },
  {
    key: 'avg_shots_on_target_for',
    moreKey: 'insights.verbs.shotsOnFor.more',
    lessKey: 'insights.verbs.shotsOnFor.less',
    moreFallback: 'effettuato più tiri in porta',
    lessFallback: 'effettuato meno tiri in porta',
    moreIsGood: true,
  },
  {
    key: 'avg_shots_on_target_against',
    moreKey: 'insights.verbs.shotsOnAgainst.more',
    lessKey: 'insights.verbs.shotsOnAgainst.less',
    moreFallback: 'subito più tiri in porta',
    lessFallback: 'subito meno tiri in porta',
    moreIsGood: false,
  },
  {
    key: 'avg_fouls_for',
    moreKey: 'insights.verbs.foulsFor.more',
    lessKey: 'insights.verbs.foulsFor.less',
    moreFallback: 'commesso più falli',
    lessFallback: 'commesso meno falli',
    moreIsGood: false,
  },
  {
    key: 'avg_fouls_against',
    moreKey: 'insights.verbs.foulsAgainst.more',
    lessKey: 'insights.verbs.foulsAgainst.less',
    moreFallback: 'subito più falli',
    lessFallback: 'subito meno falli',
    moreIsGood: true,
  },
  {
    key: 'avg_offsides_for',
    moreKey: 'insights.verbs.offsidesFor.more',
    lessKey: 'insights.verbs.offsidesFor.less',
    moreFallback: 'effettuato più fuorigioco',
    lessFallback: 'effettuato meno fuorigioco',
    moreIsGood: true,
  },
  {
    key: 'avg_offsides_against',
    moreKey: 'insights.verbs.offsidesAgainst.more',
    lessKey: 'insights.verbs.offsidesAgainst.less',
    moreFallback: 'provocato più fuorigioco',
    lessFallback: 'provocato meno fuorigioco',
    moreIsGood: true,
  },
  {
    key: 'avg_yellow_cards_for',
    moreKey: 'insights.verbs.yellowFor.more',
    lessKey: 'insights.verbs.yellowFor.less',
    moreFallback: 'subito più cartellini gialli',
    lessFallback: 'subito meno cartellini gialli',
    moreIsGood: false,
  },
  {
    key: 'avg_yellow_cards_against',
    moreKey: 'insights.verbs.yellowAgainst.more',
    lessKey: 'insights.verbs.yellowAgainst.less',
    moreFallback: 'provocato più cartellini gialli',
    lessFallback: 'provocato meno cartellini gialli',
    moreIsGood: true,
  },
  {
    key: 'avg_saves_for',
    moreKey: 'insights.verbs.savesFor.more',
    lessKey: 'insights.verbs.savesFor.less',
    moreFallback: 'effettuato più parate',
    lessFallback: 'effettuato meno parate',
    moreIsGood: true,
  },
  {
    key: 'avg_saves_against',
    moreKey: 'insights.verbs.savesAgainst.more',
    lessKey: 'insights.verbs.savesAgainst.less',
    moreFallback: 'subito più parate',
    lessFallback: 'subito meno parate',
    moreIsGood: false,
  },
];

type NumMap = Record<string, number | null | undefined>;

type RawStatsRow = {
  league_id?: number | null;
  season_id?: number | null;
  matches_played?: number | null;
  total_matches?: number | null;
  [key: string]: unknown;
};

type GroupResponses = { season: NumMap | null; last10: NumMap | null; last5: NumMap | null };

function buildMsg(
  teamName: string | undefined,
  verb: string,
  context: string,
  windowLabel: string,
  sample: number,
  season: number,
) {
  const subject = teamName || to('insights.subject', 'La squadra');
  const contextSuffix = context ? ` ${context}` : '';
  return to(
    'insights.template',
    '{{subject}} ha {{verb}} {{window}}{{context}} ({{sample}} vs {{season}} di media stagionale)',
    {
      subject,
      verb,
      window: windowLabel,
      context: contextSuffix,
      sample: sample.toFixed(2),
      season: season.toFixed(2),
    },
  );
}

async function fetchStatsGroup(
  teamId: string,
  group: 'general' | 'home' | 'away',
  competitionScope?: TeamCompetitionScope,
  client?: SupabaseClientType | null,
): Promise<GroupResponses> {
  const supabase = client ?? getSupabaseClient();
  if (!supabase) {
    return { season: null, last10: null, last5: null };
  }
  // Tables: team_general_stats / team_home_stats / team_away_stats and their last10/5 counterparts
  const base = group === 'general' ? 'team' : `team_${group}`;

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
    } else if (scopeLeagueIds.length > 0) {
      query = query.in('league_id', scopeLeagueIds);
    }
    return query;
  };

  const [seasonRes, last10Res, last5Res] = (await Promise.all([
    withScope(fromUntyped(`${base}_stats`).select('*').eq('team_id', teamIdNum)),
    withScope(fromUntyped(`team_last10_${group}_stats`).select('*').eq('team_id', teamIdNum)),
    withScope(fromUntyped(`team_last5_${group}_stats`).select('*').eq('team_id', teamIdNum)),
  ])) as Array<{ data: RawStatsRow[] | null; error: unknown | null }>;

  if (seasonRes.error || last10Res.error || last5Res.error) {
    return { season: null, last10: null, last5: null };
  }

  const aggregateRows = (rows: RawStatsRow[] | null | undefined): NumMap | null => {
    const scopedRows = filterRowsByCompetitionScopeWithFallback(
      rows ?? [],
      competitionScope,
      (row) => row,
    ).rows;
    if (!scopedRows.length) return null;

    const out: NumMap = {};

    for (const stat of STATS_KEYS) {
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
      ['general', to('insights.context.general', 'generale')],
      ['home', to('insights.context.home', 'in casa')],
      ['away', to('insights.context.away', 'in trasferta')],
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

        STATS_KEYS.forEach((stat) => {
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
          const verbMore = to(stat.moreKey, stat.moreFallback);
          const verbLess = to(stat.lessKey, stat.lessFallback);

          const diff10 = Math.abs(l10 - s);
          if (diff10 >= 2) {
            const isIncrease = l10 > s;
            const polarity = isIncrease === stat.moreIsGood ? 'positive' : 'negative';
            insights.push({
              message: buildMsg(
                teamName,
                isIncrease ? verbMore : verbLess,
                label,
                to('insights.window.last10', 'nelle ultime 10 partite'),
                l10,
                s,
              ),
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
              message: buildMsg(
                teamName,
                isIncrease ? verbMore : verbLess,
                label,
                to('insights.window.last5', 'nelle ultime 5 partite'),
                l5,
                s,
              ),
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
