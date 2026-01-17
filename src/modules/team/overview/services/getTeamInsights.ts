// File: src/modules/team/overview/services/getTeamInsights.ts
// Descrizione: Genera insight statistici basandosi su tabelle stats general/home/away con finestre last10/last5.

// Import helper/utilità
import { logger } from '@/core/logger/logger';
import { getSupabaseClient, type SupabaseClientType } from '@/core/supabase';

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
    moreIsGood: false,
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

type SingleResponse = { data: Record<string, unknown> | null; error: unknown | null };

type NumMap = Record<string, number | null | undefined>;

type GroupResponses = { season: SingleResponse; last10: SingleResponse; last5: SingleResponse };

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
  client?: SupabaseClientType | null,
): Promise<GroupResponses> {
  const supabase = client ?? getSupabaseClient();
  if (!supabase) {
    const empty: GroupResponses = {
      season: { data: null, error: 'no-supabase' },
      last10: { data: null, error: 'no-supabase' },
      last5: { data: null, error: 'no-supabase' },
    };
    return empty;
  }
  // Tables: team_general_stats / team_home_stats / team_away_stats and their last10/5 counterparts
  const base = group === 'general' ? 'team' : `team_${group}`;

  const teamIdNum = Number(teamId);
  if (!Number.isFinite(teamIdNum)) {
    const empty: GroupResponses = {
      season: { data: null, error: 'invalid-team-id' },
      last10: { data: null, error: 'invalid-team-id' },
      last5: { data: null, error: 'invalid-team-id' },
    };
    return empty;
  }

  type StatsQuery = {
    select: (cols: string) => StatsQuery;
    eq: (col: string, value: number) => StatsQuery;
    maybeSingle: () => Promise<SingleResponse>;
  };
  const fromUntyped = (table: string): StatsQuery =>
    (supabase as unknown as { from: (t: string) => StatsQuery }).from(table);

  const q1 = fromUntyped(`${base}_stats`).select('*').eq('team_id', teamIdNum).maybeSingle();
  const q2 = fromUntyped(`team_last10_${group}_stats`)
    .select('*')
    .eq('team_id', teamIdNum)
    .maybeSingle();
  const q3 = fromUntyped(`team_last5_${group}_stats`)
    .select('*')
    .eq('team_id', teamIdNum)
    .maybeSingle();

  const [season, last10, last5] = (await Promise.all([q1, q2, q3])) as unknown as [
    SingleResponse,
    SingleResponse,
    SingleResponse,
  ];
  return { season, last10, last5 };
}

export async function getTeamInsights(
  teamId: string,
  teamName?: string,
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
        const { season, last10, last5 } = await fetchStatsGroup(teamId, group, supabase);
        if (season.error || last10.error || last5.error) return [] as InsightItem[];
        if (!season.data || !last10.data || !last5.data) return [] as InsightItem[];

        const seasonData = season.data as unknown as NumMap;
        const last10Data = last10.data as unknown as NumMap;
        const last5Data = last5.data as unknown as NumMap;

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
