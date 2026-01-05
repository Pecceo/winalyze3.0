// File: src/modules/team/overview/services/getTeamInsights.ts
// Descrizione: Genera insight statistici basandosi su tabelle stats general/home/away con finestre last10/last5.

// Import helper/utilità
import { logger } from '@/core/logger/logger';
import { getSupabaseClient, type SupabaseClientType } from '@/core/supabase';

import { InsightListSchema, type InsightItem } from './schemas';

const STATS_KEYS = [
  ['avg_shots_for', 'effettuato più tiri', 'effettuato meno tiri'],
  ['avg_shots_against', 'subito più tiri', 'subito meno tiri'],
  ['avg_shots_on_target_for', 'effettuato più tiri in porta', 'effettuato meno tiri in porta'],
  ['avg_shots_on_target_against', 'subito più tiri in porta', 'subito meno tiri in porta'],
  ['avg_fouls_for', 'commesso più falli', 'commesso meno falli'],
  ['avg_fouls_against', 'subito più falli', 'subito meno falli'],
  ['avg_offsides_for', 'effettuato più fuorigioco', 'effettuato meno fuorigioco'],
  ['avg_offsides_against', 'provocato più fuorigioco', 'provocato meno fuorigioco'],
  ['avg_yellow_cards_for', 'subito più cartellini gialli', 'subito meno cartellini gialli'],
  [
    'avg_yellow_cards_against',
    'provocato più cartellini gialli',
    'provocato meno cartellini gialli',
  ],
  ['avg_saves_for', 'effettuato più parate', 'effettuato meno parate'],
  ['avg_saves_against', 'subito più parate', 'subito meno parate'],
] as const;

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
  const subject = teamName || 'La squadra';
  return `${subject} ha ${verb} ${windowLabel}${context ? ` ${context}` : ''} (${sample.toFixed(
    2,
  )} vs ${season.toFixed(2)} media stagionale)`;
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
  const q3 = fromUntyped(`team_last5_${group}_stats`).select('*').eq('team_id', teamIdNum).maybeSingle();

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
      ['general', 'generale'],
      ['home', 'in casa'],
      ['away', 'in trasferta'],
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

        STATS_KEYS.forEach(([key, increaseVerb, decreaseVerb]) => {
          const seasonVal = seasonData[key];
          const last10Val = last10Data[key];
          const last5Val = last5Data[key];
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
            insights.push({
              message: buildMsg(
                teamName,
                l10 > s ? increaseVerb : decreaseVerb,
                label,
                'nelle ultime 10 partite',
                l10,
                s,
              ),
              type: l10 > s ? 'increase' : 'decrease',
              period: 'last10',
              context: label,
            });
          }

          const diff5 = Math.abs(l5 - s);
          if (diff5 >= 2) {
            insights.push({
              message: buildMsg(
                teamName,
                l5 > s ? increaseVerb : decreaseVerb,
                label,
                'nelle ultime 5 partite',
                l5,
                s,
              ),
              type: l5 > s ? 'increase' : 'decrease',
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
