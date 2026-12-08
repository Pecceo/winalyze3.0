import { getSupabaseClient } from '@/core/supabase/client';

import {
  STATISTICS_CATALOG,
  type StatisticsMetric,
  type StatisticsMeasure,
} from './statisticsCatalog';
import { rankWithTieBreakers } from './statisticsTieBreakers';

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
  completedTeams?: Record<string, number>;
};
export type StatisticsDataset = {
  facts: StatisticsFact[];
  matchFacts?: StatisticsFact[];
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
  sampleRequirement?: {
    observed: number;
    required: number;
    kind: 'matches' | 'minutes' | 'ratings';
  };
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
const matchColumn = (field: string) =>
  field === 'rating_avg'
    ? 'rating'
    : field === 'total_minutes_played'
      ? 'minutes_played'
      : field.replace(/^total_/, '');
const MATCH_COLUMNS = [
  ...new Set(PLAYER_FIELDS.map(matchColumn).concat('rating', 'minutes_played')),
];

function playerRankingFactsFromRows(
  rows: readonly Raw[],
  aggregateFacts: readonly StatisticsFact[],
): StatisticsFact[] {
  const identities = new Map(aggregateFacts.map((fact) => [`${fact.id}:${fact.clubId}`, fact]));
  return rows.flatMap((row) => {
    const identity = identities.get(`${row.player_id}:${row.player_team_id}`);
    const minutes = numeric(row.minutes_played);
    if (!identity || minutes === null || minutes <= 0) return [];
    const values: Record<string, number | null> = {};
    PLAYER_FIELDS.forEach((field) => {
      values[field] = numeric(row[matchColumn(field)]);
    });
    values.goal_assist =
      numeric(row.goals) !== null && numeric(row.assists) !== null
        ? Number(row.goals) + Number(row.assists)
        : null;
    values.rating_weight = numeric(row.rating) === null ? 0 : 1;
    return [
      {
        ...identity,
        appearances: 1,
        minutes,
        values,
        fixtureId: text(row.fixture_id),
      },
    ];
  });
}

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
  const completedStatuses = ['FT', 'AET', 'FTP', 'PEN'];
  const completedFixtures: Raw[] =
    area === 'teams' ? rows.filter((row) => completedStatuses.includes(text(row.status))) : [];
  const playerFixtures: Raw[] = [];
  if (area === 'players') {
    for (let offset = 0; ; offset += 1000) {
      const request = client
        .from('fixtures')
        .select('id,status,home_team_id,away_team_id')
        .eq('league_id', Number(leagueId))
        .eq('season_id', Number(seasonId))
        .order('id')
        .range(offset, offset + 999);
      const { data, error } = await (signal ? request.abortSignal(signal) : request);
      if (error) throw new Error(error.message);
      const page = (data ?? []) as unknown as Raw[];
      playerFixtures.push(...page);
      if (page.length < 1000) break;
    }
    completedFixtures.push(
      ...playerFixtures.filter((row) => completedStatuses.includes(text(row.status))),
    );
  }
  const schedule: TeamSchedule = {
    scheduled: area === 'teams' ? rows.length : playerFixtures.length,
    completed: completedFixtures.length,
    teams: {},
    ...(area === 'players' ? { completedTeams: {} } : {}),
  };
  (area === 'teams' ? rows : playerFixtures).forEach((row) => {
    (['home', 'away'] as const).forEach((venue) => {
      const id = text(row[`${venue}_team_id`]);
      if (!id) return;
      const counts = schedule.teams[id] ?? { all: 0, home: 0, away: 0 };
      counts.all++;
      counts[venue]++;
      schedule.teams[id] = counts;
      if (schedule.completedTeams) {
        schedule.completedTeams[id] =
          (schedule.completedTeams[id] ?? 0) +
          (completedStatuses.includes(text(row.status)) ? 1 : 0);
      }
    });
  });
  let matchFacts: StatisticsFact[] | undefined;
  if (area === 'players') {
    const matchRows: Raw[] = [];
    const fixtureIds = completedFixtures.map((row) => Number(row.id)).filter(Number.isSafeInteger);
    // fixture_id is indexed. Batch the league's completed fixtures and page
    // every response; never rely on the Data API's implicit row cap.
    for (let batch = 0; batch < fixtureIds.length; batch += 50) {
      const ids = fixtureIds.slice(batch, batch + 50);
      for (let offset = 0; ; offset += 1000) {
        const request = client
          .from('player_stats_match')
          .select(`fixture_id,player_id,player_team_id,${MATCH_COLUMNS.join(',')}`)
          .in('fixture_id', ids)
          .order('fixture_id')
          .order('player_id')
          .range(offset, offset + 999);
        const { data, error } = await (signal ? request.abortSignal(signal) : request);
        if (error) throw new Error(error.message);
        const page = (data ?? []) as unknown as Raw[];
        matchRows.push(...page);
        if (page.length < 1000) break;
      }
    }
    // Preserve the existing rating contract: one vote per rated match, by
    // player and historical club. Never average pre-rounded club averages.
    const ratings = new Map<string, { sum: number; count: number }>();
    matchRows.forEach((row) => {
      const rating = numeric(row.rating);
      if (rating === null) return;
      const key = `${row.player_id}:${row.player_team_id}`;
      const value = ratings.get(key) ?? { sum: 0, count: 0 };
      value.sum += rating;
      value.count++;
      ratings.set(key, value);
    });
    if (rows.some((row) => numeric(row.rating_avg) !== null))
      rows.forEach((row) => {
        const rating = ratings.get(`${row.player_id}:${row.team_id}`);
        row.rating_avg = rating ? rating.sum / rating.count : null;
        row.rating_weight = rating?.count ?? 0;
      });
    matchFacts = playerRankingFactsFromRows(matchRows, playerFactsFromRows(rows));
  }
  return {
    facts: area === 'teams' ? teamFactsFromRows(rows) : playerFactsFromRows(rows),
    ...(matchFacts ? { matchFacts } : {}),
    loadedAt: new Date().toISOString(),
    schedule,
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
  matchFacts: readonly StatisticsFact[] = [],
): StatisticsRow[] {
  const completedGames =
    metric.area === 'players'
      ? Object.values(schedule?.completedTeams ?? schedule?.teams ?? {})
          .map((team) => (typeof team === 'number' ? team : team.all))
          .sort((a, b) => a - b)
      : [];
  const middle = Math.floor(completedGames.length / 2);
  const leagueProgress = completedGames.length
    ? completedGames.length % 2
      ? completedGames[middle]!
      : (completedGames[middle - 1]! + completedGames[middle]!) / 2
    : 0;
  const playerMinimum = leagueProgress > 0 ? Math.max(3, Math.ceil(leagueProgress * 0.25)) : 0;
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
    const sampleRequirement: StatisticsRow['sampleRequirement'] =
      requiredMatches > 0
        ? { observed: appearances, required: requiredMatches, kind: 'matches' }
        : metric.area === 'players' && playerMinimum > 0 && metric.kind !== 'percent'
          ? metric.kind === 'rating'
            ? { observed: denominator, required: playerMinimum, kind: 'ratings' }
            : measure === 'per90'
              ? { observed: minutes, required: playerMinimum * 45, kind: 'minutes' }
              : measure === 'average'
                ? { observed: appearances, required: playerMinimum, kind: 'matches' }
                : undefined
          : undefined;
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
      ...(sampleRequirement ? { sampleRequirement } : {}),
      facts: list,
      clubName: [...new Set(list.map((f) => f.clubName).filter(Boolean))].join(' · '),
    });
  });
  return rankWithTieBreakers(result, metric, measure, direction, matchFacts);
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
