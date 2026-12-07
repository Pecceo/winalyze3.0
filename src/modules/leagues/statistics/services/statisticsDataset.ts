import { getSupabaseClient } from '@/core/supabase/client';

import {
  STATISTICS_CATALOG,
  type StatisticsMetric,
  type StatisticsMeasure,
} from './statisticsCatalog';

export type StatisticsFact = {
  id: string;
  name: string;
  image: string | null;
  clubId: string;
  clubName: string;
  clubImage: string | null;
  role: number | null;
  appearances: number;
  minutes: number | null;
  values: Record<string, number | null>;
  fixtureId?: string;
  date?: string;
  opponent?: string;
  opponentImage?: string | null;
  venue?: 'home' | 'away';
};
export type TeamSchedule = {
  scheduled: number;
  completed: number;
  teams: Record<string, { all: number; home: number; away: number }>;
};
export type StatisticsDataset = {
  facts: StatisticsFact[];
  loadedAt: string;
  schedule?: TeamSchedule;
};
export type StatisticsRow = Omit<StatisticsFact, 'values'> & {
  value: number;
  total: number;
  denominator: number;
  rank: number;
  observations: number;
  expectedObservations: number;
  requiredMatches: number;
  facts: StatisticsFact[];
};
type Raw = Record<string, unknown>;
const one = (value: unknown): Raw =>
  Array.isArray(value) ? one(value[0]) : value && typeof value === 'object' ? (value as Raw) : {};
export const numeric = (value: unknown): number | null =>
  typeof value === 'number' && Number.isFinite(value) ? value : null;
const text = (value: unknown): string =>
  typeof value === 'string' || typeof value === 'number' ? String(value) : '';
const TEAM_FIELDS = [
  ...new Set(
    STATISTICS_CATALOG.filter((m) => m.area === 'teams')
      .map((m) => m.field.replace(/^against_/, ''))
      .filter((f) => f !== 'goals'),
  ),
];
const PLAYER_FIELDS = [
  ...new Set(
    STATISTICS_CATALOG.filter((m) => m.area === 'players')
      .flatMap((m) => [m.field, ...(m.denominator ? [m.denominator] : [])])
      .filter((f) => f !== 'goal_assist'),
  ),
];

export function teamFactsFromRows(rows: readonly Raw[]): StatisticsFact[] {
  return rows
    .filter((row) => ['FT', 'AET', 'FTP', 'PEN'].includes(text(row.status)))
    .flatMap((row) =>
      (['home', 'away'] as const).map((venue) => {
        const opposite = venue === 'home' ? 'away' : 'home';
        const meta = one(row[venue]);
        const stats = one(row.stats);
        const values: Record<string, number | null> = {};
        TEAM_FIELDS.forEach((field) => {
          values[field] = numeric(stats[`${field}_${venue}`]);
          values[`against_${field}`] = numeric(stats[`${field}_${opposite}`]);
        });
        values.goals = numeric(row[`score_${venue}`]);
        values.against_goals = numeric(row[`score_${opposite}`]);
        return {
          id: text(row[`${venue}_team_id`]),
          name: text(meta.name) || 'Squadra',
          image: text(meta.logo) || null,
          clubId: text(row[`${venue}_team_id`]),
          clubName: text(meta.name),
          clubImage: text(meta.logo) || null,
          role: null,
          appearances: 1,
          minutes: null,
          values,
          fixtureId: text(row.id),
          date: text(row.date),
          opponent: text(one(row[opposite]).name),
          opponentImage: text(one(row[opposite]).logo) || null,
          venue,
        };
      }),
    );
}

export function playerFactsFromRows(rows: readonly Raw[]): StatisticsFact[] {
  return rows.map((row) => {
    const meta = one(row.player);
    const club = one(row.club);
    const values: Record<string, number | null> = {};
    PLAYER_FIELDS.forEach((field) => {
      values[field] = numeric(row[field]);
    });
    values.rating_weight = numeric(row.rating_weight);
    values.goal_assist =
      numeric(row.total_goals) !== null && numeric(row.total_assists) !== null
        ? Number(row.total_goals) + Number(row.total_assists)
        : null;
    return {
      id: text(row.player_id),
      name: text(meta.display_name) || text(meta.name) || 'Giocatore',
      image: text(meta.image_path) || null,
      clubId: text(row.team_id),
      clubName: text(club.name),
      clubImage: text(club.logo) || null,
      role: numeric(meta.position_id),
      appearances: numeric(row.matches_played) ?? 0,
      minutes: numeric(row.total_minutes_played),
      values,
    };
  });
}

// Read one bounded league/season. Range paging avoids the API's implicit 1,000-row cap.
// Keep the returned dataset in the screen until the user explicitly refreshes.
export async function fetchStatisticsDataset(
  area: 'teams' | 'players',
  leagueId: string,
  seasonId: string,
  signal?: AbortSignal,
): Promise<StatisticsDataset> {
  if (!/^\d+$/.test(leagueId) || !/^\d+$/.test(seasonId))
    throw new Error('Campionato o stagione non validi');
  const client = getSupabaseClient();
  const rows: Raw[] = [];
  for (let offset = 0; ; offset += 1000) {
    const query =
      area === 'teams'
        ? client
            .from('fixtures')
            .select(
              `id,date,status,score_home,score_away,home_team_id,away_team_id,home:teams!fixtures_home_team_id_fkey(name,logo),away:teams!fixtures_away_team_id_fkey(name,logo),stats:match_statistics(${TEAM_FIELDS.flatMap((f) => [`${f}_home`, `${f}_away`]).join(',')})`,
            )
            .eq('league_id', Number(leagueId))
            .eq('season_id', Number(seasonId))
            .order('id')
            .range(offset, offset + 999)
        : client
            .from('player_general_stats')
            .select(
              `player_id,team_id,matches_played,total_minutes_played,${PLAYER_FIELDS.filter((f) => f !== 'total_minutes_played').join(',')},player:players(name,display_name,image_path,position_id),club:teams(name,logo)`,
            )
            .eq('league_id', Number(leagueId))
            .eq('season_id', Number(seasonId))
            .order('player_id')
            .order('team_id')
            .range(offset, offset + 999);
    const { data, error } = await (signal ? query.abortSignal(signal) : query);
    if (error) throw new Error(error.message);
    const page = (data ?? []) as unknown as Raw[];
    rows.push(...page);
    if (page.length < 1000) break;
  }
  const schedule: TeamSchedule = {
    scheduled: rows.length,
    completed: rows.filter((row) => ['FT', 'AET', 'FTP', 'PEN'].includes(text(row.status))).length,
    teams: {},
  };
  if (area === 'teams')
    rows.forEach((row) => {
      (['home', 'away'] as const).forEach((venue) => {
        const id = text(row[`${venue}_team_id`]);
        if (!id) return;
        const counts = schedule.teams[id] ?? { all: 0, home: 0, away: 0 };
        counts.all++;
        counts[venue]++;
        schedule.teams[id] = counts;
      });
    });
  // Weight ratings by actual rated matches, including single-club players.
  if (area === 'players') {
    if (rows.some((row) => numeric(row.rating_avg) !== null)) {
      const ratings = new Map<string, { sum: number; count: number }>();
      const ids = [...new Set(rows.map((row) => Number(row.player_id)))];
      // Bound the indexed player scan as well as each response page. A season
      // filter on the joined fixture alone can scan the entire match-stat table.
      for (let batch = 0; batch < ids.length; batch += 50) {
        for (let offset = 0; ; offset += 1000) {
          const request = client
            .from('player_stats_match')
            .select(
              'player_id,player_team_id,fixture_id,rating,fixture:fixtures!inner(league_id,season_id,status)',
            )
            .in('player_id', ids.slice(batch, batch + 50))
            .eq('fixture.league_id', Number(leagueId))
            .eq('fixture.season_id', Number(seasonId))
            .in('fixture.status', ['FT', 'AET', 'FTP', 'PEN'])
            .not('rating', 'is', null)
            .order('fixture_id')
            .order('player_id')
            .range(offset, offset + 999);
          const { data, error } = await (signal ? request.abortSignal(signal) : request);
          if (error) throw new Error(error.message);
          const page = (data ?? []) as unknown as Raw[];
          page.forEach((row) => {
            const rating = numeric(row.rating);
            if (rating === null) return;
            const key = `${row.player_id}:${row.player_team_id}`;
            const value = ratings.get(key) ?? { sum: 0, count: 0 };
            value.sum += rating;
            value.count++;
            ratings.set(key, value);
          });
          if (page.length < 1000) break;
        }
      }
      rows.forEach((row) => {
        const rating = ratings.get(`${row.player_id}:${row.team_id}`);
        row.rating_avg = rating ? rating.sum / rating.count : null;
        row.rating_weight = rating?.count ?? 0;
      });
    }
  }
  return {
    facts: area === 'teams' ? teamFactsFromRows(rows) : playerFactsFromRows(rows),
    loadedAt: new Date().toISOString(),
    ...(area === 'teams' ? { schedule } : {}),
  };
}

export function rankStatistics(
  facts: readonly StatisticsFact[],
  metric: StatisticsMetric,
  measure: StatisticsMeasure,
  direction: 'asc' | 'desc',
  filters: { venue?: string; club?: string; role?: string } = {},
  schedule?: TeamSchedule,
  includeZero = false,
): StatisticsRow[] {
  const groups = new Map<string, StatisticsFact[]>();
  facts.forEach((fact) => {
    if (metric.id === 'player_saves' && fact.role !== 24) return;
    if (filters.venue && filters.venue !== 'all' && fact.venue !== filters.venue) return;
    if (filters.club && filters.club !== 'all' && fact.clubId !== filters.club) return;
    if (filters.role && filters.role !== 'all' && String(fact.role) !== filters.role) return;
    const list = groups.get(fact.id) ?? [];
    list.push(fact);
    groups.set(fact.id, list);
  });
  const result: StatisticsRow[] = [];
  groups.forEach((list) => {
    const usable = list.filter(
      (f) =>
        f.values[metric.field] !== null &&
        f.values[metric.field] !== undefined &&
        (!metric.denominator ||
          (f.values[metric.denominator] !== null && f.values[metric.denominator] !== undefined)) &&
        (measure !== 'per90' || f.minutes !== null),
    );
    if (!usable.length) return;
    const appearances = usable.reduce((n, f) => n + f.appearances, 0);
    const minutes = usable.reduce((n, f) => n + (f.minutes ?? 0), 0);
    const weighted = metric.kind === 'rating' || (metric.kind === 'percent' && !metric.denominator);
    const weight = (f: StatisticsFact) =>
      metric.kind === 'rating' ? (f.values.rating_weight ?? f.appearances) : f.appearances;
    const total = usable.reduce(
      (n, f) => n + Number(f.values[metric.field]) * (weighted ? weight(f) : 1),
      0,
    );
    const denominator = metric.denominator
      ? usable.reduce((n, f) => n + Number(f.values[metric.denominator!]), 0)
      : measure === 'per90'
        ? minutes
        : measure === 'average'
          ? metric.kind === 'rating'
            ? usable.reduce((n, f) => n + weight(f), 0)
            : appearances
          : 1;
    if (denominator <= 0) return;
    const value = (total / denominator) * (metric.denominator ? 100 : measure === 'per90' ? 90 : 1);
    if (!Number.isFinite(value) || (!includeZero && value <= 0)) return;
    const identity = list[0];
    if (!identity) return;
    const expected = schedule?.teams[identity.id];
    const expectedCount = expected
      ? expected[filters.venue === 'home' ? 'home' : filters.venue === 'away' ? 'away' : 'all']
      : 0;
    const requiredMatches =
      metric.area === 'teams' &&
      (metric.id === 'team_goals_for' || metric.id === 'team_goals_against') &&
      measure === 'average' &&
      schedule &&
      schedule.scheduled > 0
        ? Math.max(3, Math.ceil((expectedCount * schedule.completed) / (5 * schedule.scheduled)))
        : 0;
    result.push({
      ...identity,
      appearances,
      minutes,
      value,
      total,
      denominator,
      rank: 0,
      observations: usable.reduce(
        (n, f) => n + (metric.kind === 'rating' ? weight(f) : f.appearances),
        0,
      ),
      expectedObservations: list.reduce((n, f) => n + f.appearances, 0),
      requiredMatches,
      facts: list,
      clubName: [...new Set(list.map((f) => f.clubName).filter(Boolean))].join(' · '),
    });
  });
  result.sort(
    (a, b) =>
      Number(b.appearances >= b.requiredMatches) - Number(a.appearances >= a.requiredMatches) ||
      (direction === 'desc' ? b.value - a.value : a.value - b.value) ||
      a.name.localeCompare(b.name) ||
      a.id.localeCompare(b.id),
  );
  result.forEach((row, i) => {
    const previous = result[i - 1];
    row.rank =
      row.appearances < row.requiredMatches
        ? 0
        : previous && row.value === previous.value
          ? previous.rank
          : i + 1;
  });
  return result;
}

export function formatStatistic(
  value: number,
  metric: StatisticsMetric,
  measure: StatisticsMeasure,
  locale = 'it-IT',
): string {
  const digits =
    measure === 'total' &&
    metric.kind !== 'percent' &&
    metric.kind !== 'rating' &&
    !metric.field.includes('expected')
      ? 0
      : 2;
  if (digits && value > 0 && value < 0.01)
    return (
      `<${(0.01).toLocaleString(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` +
      (metric.kind === 'percent' ? '%' : '')
    );
  return (
    value.toLocaleString(locale, {
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
    }) + (metric.kind === 'percent' ? '%' : '')
  );
}

export function statisticsBenchmark(
  rows: readonly StatisticsRow[],
  metric: StatisticsMetric,
  measure: StatisticsMeasure,
) {
  const denominator = rows.reduce((n, row) => n + row.denominator, 0);
  return denominator > 0
    ? (rows.reduce((n, row) => n + row.total, 0) / denominator) *
        (metric.denominator ? 100 : measure === 'per90' ? 90 : 1)
    : null;
}

export function benchmarkLabel(metric: StatisticsMetric, measure: StatisticsMeasure): string {
  if (metric.kind === 'rating') return 'Voto medio';
  if (metric.kind === 'percent')
    return metric.denominator ? 'Media campionato' : 'Possesso medio per partita';
  if (measure === 'total')
    return `Media stagionale per ${metric.area === 'teams' ? 'squadra' : 'giocatore'}`;
  return measure === 'per90'
    ? 'Media per 90 min'
    : metric.area === 'teams'
      ? 'Media per partita'
      : 'Media per presenza';
}
