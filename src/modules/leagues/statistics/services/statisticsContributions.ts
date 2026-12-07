import { getSupabaseClient } from '@/core/supabase/client';

import {
  STATISTICS_CATALOG,
  type StatisticsMetric,
  type StatisticsMeasure,
} from './statisticsCatalog';
import {
  numeric,
  rankStatistics,
  type StatisticsFact,
  type StatisticsRow,
} from './statisticsDataset';

type Raw = Record<string, unknown>;
const object = (v: unknown): Raw =>
  Array.isArray(v) ? object(v[0]) : v && typeof v === 'object' ? (v as Raw) : {};
const string = (v: unknown) => (v === null || v === undefined ? '' : String(v));
export const playerMatchField = (field: string) =>
  field === 'rating_avg'
    ? 'rating'
    : field === 'total_minutes_played'
      ? 'minutes_played'
      : field.replace(/^total_/, '');
const fields = [
  ...new Set(
    STATISTICS_CATALOG.filter((m) => m.area === 'players').flatMap((m) => [
      m.field,
      ...(m.denominator ? [m.denominator] : []),
    ]),
  ),
];
const columns = [...new Set(fields.filter((f) => f !== 'goal_assist').map(playerMatchField))];

export function playerMatchFacts(rows: readonly Raw[], identity: StatisticsRow): StatisticsFact[] {
  return rows.flatMap((row) => {
    const fixture = object(row.fixture);
    const clubId = string(row.player_team_id);
    if (
      !['FT', 'AET', 'FTP', 'PEN'].includes(string(fixture.status)) ||
      !clubId ||
      ![string(fixture.home_team_id), string(fixture.away_team_id)].includes(clubId)
    )
      return [];
    const venue = clubId === string(fixture.home_team_id) ? 'home' : 'away';
    const club = object(fixture[venue]);
    const opponent = object(fixture[venue === 'home' ? 'away' : 'home']);
    const values: Record<string, number | null> = {};
    fields.forEach((field) => {
      values[field] =
        field === 'goal_assist'
          ? numeric(row.goals) !== null && numeric(row.assists) !== null
            ? Number(row.goals) + Number(row.assists)
            : null
          : numeric(row[playerMatchField(field)]);
    });
    values.rating_weight = numeric(row.rating) === null ? 0 : 1;
    return [
      {
        id: identity.id,
        name: identity.name,
        image: identity.image,
        clubId,
        clubName: string(club.name),
        clubImage: string(club.logo) || null,
        role: identity.role,
        appearances: 1,
        minutes: numeric(row.minutes_played),
        values,
        fixtureId: string(row.fixture_id),
        date: string(fixture.date),
        opponent: string(opponent.name) || 'Avversario',
        opponentImage: string(opponent.logo) || null,
        venue,
      },
    ];
  });
}

export async function fetchPlayerStatisticMatches(
  leagueId: string,
  seasonId: string,
  identity: StatisticsRow,
  signal?: AbortSignal,
): Promise<StatisticsFact[]> {
  if (![leagueId, seasonId, identity.id].every((id) => /^\d+$/.test(id)))
    throw new Error('Selezione non valida');
  const clubs = [...new Set(identity.facts.map((f) => f.clubId))].filter((id) => /^\d+$/.test(id));
  if (!clubs.length) return [];
  const client = getSupabaseClient();
  const rows: Raw[] = [];
  for (let offset = 0; ; offset += 1000) {
    const query = client
      .from('player_stats_match')
      .select(
        `player_id,player_team_id,fixture_id,${columns.join(',')},fixture:fixtures!inner(id,date,status,league_id,season_id,home_team_id,away_team_id,home:teams!fixtures_home_team_id_fkey(name,logo),away:teams!fixtures_away_team_id_fkey(name,logo))`,
      )
      .eq('player_id', Number(identity.id))
      .in('player_team_id', clubs.map(Number))
      .eq('fixture.league_id', Number(leagueId))
      .eq('fixture.season_id', Number(seasonId))
      .in('fixture.status', ['FT', 'AET', 'FTP', 'PEN'])
      .order('fixture_id')
      .range(offset, offset + 999);
    const { data, error } = await (signal ? query.abortSignal(signal) : query);
    if (error) throw new Error(error.message);
    const page = (data ?? []) as unknown as Raw[];
    rows.push(...page);
    if (page.length < 1000) break;
  }
  return playerMatchFacts(rows, identity);
}

export function contributionValue(fact: StatisticsFact, metric: StatisticsMetric): number | null {
  const value = fact.values[metric.field];
  if (value === null || value === undefined) return null;
  if (!metric.denominator) return value;
  const denominator = fact.values[metric.denominator];
  return denominator !== null && denominator !== undefined && denominator > 0
    ? (100 * value) / denominator
    : null;
}

export function reconcileContributions(
  row: StatisticsRow,
  facts: readonly StatisticsFact[],
  metric: StatisticsMetric,
  measure: StatisticsMeasure,
): boolean {
  const rebuilt = rankStatistics(facts, metric, measure, 'desc', {}, undefined, true)[0];
  // Compare both the value and the underlying evidence: a matching average alone
  // does not establish that all contributing matches have been acquired.
  return Boolean(
    rebuilt &&
    Math.abs(rebuilt.value - row.value) < 1e-8 &&
    Math.abs(rebuilt.total - row.total) < 1e-8 &&
    rebuilt.denominator === row.denominator &&
    rebuilt.observations === row.observations &&
    facts.length === row.expectedObservations,
  );
}
