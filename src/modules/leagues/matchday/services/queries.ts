// File: src/modules/leagues/matchday/services/queries.ts
// Descrizione: Funzioni di query verso Supabase per il modulo matchday.
// Responsabilità: Eseguire select, delegare normalizzazione/adattamento agli adapters, tracciare eventi, loggare errori.

import { getSupabaseClient, type SupabaseClientType, type Tables } from '@/core/supabase';
import { isFinalStatus } from '@/shared/utils/matchStatus';
import { track } from '@/src/core/analytics';
import { logger } from '@/src/core/logger/logger';

import {
  normalizeRounds,
  mapFixturesSafe,
  normalizeRoundValue,
  toCanonicalMatchdayReadModel,
  type MapFixturesStats,
} from './adapters';
import {
  ScheduleIndexSchema,
  type Fixture,
  type MatchdayReadModel,
  type Round,
  type ScheduleIndex,
} from './schemas';

export type { SupabaseClientType } from '@/core/supabase';

const SCOPE = 'leagues.matchday';
export type MatchdayRoundMode = 'classic' | 'domestic_cup';
export { isFinalStatus };

const PENALTY_SHOOTOUT_MISS = 22;
const PENALTY_SHOOTOUT_GOAL = 23;

type ShootoutEventRow = Pick<Tables<'events'>, 'fixture_id' | 'minute' | 'participant_id' | 'type'>;
type RpcError = Error | null;
type RpcRequest<T> = PromiseLike<T> & {
  abortSignal?: (signal: AbortSignal) => RpcRequest<T>;
};

type RoundDateRow = { round?: unknown; name_round?: unknown; date?: unknown };
type RoundWindow = {
  firstDateMs: number;
  lastDateMs: number;
  round: string;
};
type SeasonScope = string | number | null | undefined;

function resolveRoundColumn(mode: MatchdayRoundMode): 'round' | 'name_round' {
  return mode === 'domestic_cup' ? 'name_round' : 'round';
}

function resolveRoundFromRow(
  row: { round?: unknown; name_round?: unknown } | undefined,
  mode: MatchdayRoundMode,
): string | null {
  if (!row) return null;

  const primaryColumn = resolveRoundColumn(mode);
  const primaryValue = normalizeRoundValue(row[primaryColumn]);
  if (primaryValue) return primaryValue;

  const secondaryValue = normalizeRoundValue(
    primaryColumn === 'name_round' ? row.round : row.name_round,
  );
  return secondaryValue ?? null;
}

function normalizeRoundsByDate(
  rows: Array<{ round?: unknown; name_round?: unknown; date?: unknown }>,
  mode: MatchdayRoundMode,
): Round[] {
  const orderedRows = [...rows].sort((a, b) => {
    const aMs = a.date ? new Date(String(a.date)).getTime() : Number.NaN;
    const bMs = b.date ? new Date(String(b.date)).getTime() : Number.NaN;
    const aValid = Number.isFinite(aMs);
    const bValid = Number.isFinite(bMs);

    if (aValid && bValid && aMs !== bMs) return aMs - bMs;
    if (aValid && !bValid) return -1;
    if (!aValid && bValid) return 1;
    return 0;
  });

  const seen = new Set<string>();
  const out: Round[] = [];

  orderedRows.forEach((row) => {
    const resolved = resolveRoundFromRow(row, mode);
    if (!resolved) return;
    if (seen.has(resolved)) return;
    seen.add(resolved);
    out.push(resolved);
  });

  return out;
}

function nowMs(): number {
  // RN/JS compat
  if (
    typeof performance !== 'undefined' &&
    typeof (performance as { now?: () => number }).now === 'function'
  ) {
    return performance.now!();
  }
  return Date.now();
}

function attachAbortSignal<T>(request: RpcRequest<T>, signal?: AbortSignal): RpcRequest<T> {
  if (signal && typeof request.abortSignal === 'function') {
    return request.abortSignal(signal);
  }
  return request;
}

function makeAbortError(): DOMException {
  return new DOMException('Aborted', 'AbortError');
}

function toPositiveInteger(value: unknown): number | null {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
}

function toOptionalPositiveInteger(value: SeasonScope): number | null {
  return value === undefined || value === null ? null : toPositiveInteger(value);
}

function hasInvalidSeasonScope(value: SeasonScope, parsed: number | null): boolean {
  return value !== undefined && value !== null && parsed === null;
}

function resolveLocalDayWindow(nowISO?: string): { startISO: string; nextStartISO: string } | null {
  const reference = nowISO ? new Date(nowISO) : new Date();
  if (Number.isNaN(reference.getTime())) return null;

  const start = new Date(reference);
  start.setHours(0, 0, 0, 0);

  const nextStart = new Date(start);
  nextStart.setDate(nextStart.getDate() + 1);

  return {
    startISO: start.toISOString(),
    nextStartISO: nextStart.toISOString(),
  };
}

function parseDateMs(value: unknown): number | null {
  if (typeof value !== 'string' && typeof value !== 'number' && !(value instanceof Date)) {
    return null;
  }

  const ms = new Date(value).getTime();
  return Number.isFinite(ms) ? ms : null;
}

function buildRoundWindows(rows: RoundDateRow[], mode: MatchdayRoundMode): RoundWindow[] {
  const windowsByRound = new Map<string, RoundWindow>();

  rows.forEach((row) => {
    const round = resolveRoundFromRow(row, mode);
    const dateMs = parseDateMs(row.date);
    if (!round || dateMs === null) return;

    const existing = windowsByRound.get(round);
    if (!existing) {
      windowsByRound.set(round, {
        firstDateMs: dateMs,
        lastDateMs: dateMs,
        round,
      });
      return;
    }

    existing.firstDateMs = Math.min(existing.firstDateMs, dateMs);
    existing.lastDateMs = Math.max(existing.lastDateMs, dateMs);
  });

  return [...windowsByRound.values()].sort((a, b) => {
    if (a.firstDateMs !== b.firstDateMs) return a.firstDateMs - b.firstDateMs;
    return a.round.localeCompare(b.round);
  });
}

function trackDefaultRoundResolved(
  leagueId: string,
  round: string,
  source: 'current-day' | 'active-round' | 'next-fixture' | 'last-round',
  roundColumn: string,
  startedAt: number,
) {
  track('Leagues.Matchday.DefaultRound.Resolved', {
    leagueId,
    round,
    source,
    roundColumn,
    durationMs: Math.round(nowMs() - startedAt),
  });
}

function trackDefaultRoundMissed(leagueId: string, reason: string, startedAt: number) {
  track('Leagues.Matchday.DefaultRound.Missed', {
    leagueId,
    reason,
    durationMs: Math.round(nowMs() - startedAt),
  });
}

// Garantisce che il client Supabase esista
function getClientOrThrow(client?: SupabaseClientType) {
  const resolved = client ?? getSupabaseClient();
  if (!resolved) {
    const message = `${SCOPE}: Supabase client non inizializzato`;
    logger.error(message);
    track('Leagues.Matchday.Fetch.Error', {
      scope: SCOPE,
      reason: 'no-client',
    });
    throw new Error(message);
  }
  return resolved;
}

async function attachPenaltyShootoutScores(
  fixtures: Fixture[],
  supabase: SupabaseClientType,
): Promise<Fixture[]> {
  const fixtureIds = fixtures
    .map((fixture) => Number(fixture.id))
    .filter((id) => Number.isFinite(id));

  if (fixtureIds.length === 0) return fixtures;

  const { data, error } = await supabase
    .from('events')
    .select('fixture_id,participant_id,type,minute')
    .in('fixture_id', fixtureIds)
    .in('type', [PENALTY_SHOOTOUT_MISS, PENALTY_SHOOTOUT_GOAL])
    .order('minute', { ascending: true });

  if (error) {
    logger.warn(`${SCOPE}: shootout events fetch failed`, error);
    return fixtures;
  }

  const fixtureById = new Map(fixtures.map((fixture) => [String(fixture.id), fixture]));
  const shootoutByFixture = new Map<string, { homeScore: number; awayScore: number }>();
  const rows = ((data ?? []) as ShootoutEventRow[]).sort((a, b) => {
    if (a.fixture_id !== b.fixture_id) return a.fixture_id - b.fixture_id;
    return (a.minute ?? 0) - (b.minute ?? 0);
  });

  rows.forEach((event) => {
    const fixture = fixtureById.get(String(event.fixture_id));
    if (!fixture || event.participant_id === null) return;

    const side =
      String(event.participant_id) === String(fixture.home_team?.id)
        ? 'home'
        : String(event.participant_id) === String(fixture.away_team?.id)
          ? 'away'
          : null;

    if (!side) return;

    const key = String(event.fixture_id);
    const shootout = shootoutByFixture.get(key) ?? { homeScore: 0, awayScore: 0 };
    if (event.type === PENALTY_SHOOTOUT_GOAL) {
      if (side === 'home') shootout.homeScore += 1;
      else shootout.awayScore += 1;
    }
    shootoutByFixture.set(key, shootout);
  });

  if (shootoutByFixture.size === 0) return fixtures;

  return fixtures.map((fixture) => {
    const shootout = shootoutByFixture.get(String(fixture.id));
    return shootout ? { ...fixture, penaltyShootout: shootout } : fixture;
  });
}

/**
 * Restituisce tutti i round unici per una lega.
 * - Filtra round nulli/sbagliati
 * - Ordina in base al numero contenuto nella stringa
 */
export async function getRoundsByLeague(
  leagueId: string,
  opt?: {
    signal?: AbortSignal;
    client?: SupabaseClientType;
    mode?: MatchdayRoundMode;
    seasonId?: SeasonScope;
  },
): Promise<Round[]> {
  const startedAt = nowMs();
  const mode = opt?.mode ?? 'classic';
  const roundColumn = resolveRoundColumn(mode);
  if (opt?.signal?.aborted) {
    track('Leagues.Matchday.Fetch.Timeout', {
      scope: SCOPE,
      what: 'rounds',
      leagueId,
      phase: 'start',
      durationMs: Math.round(nowMs() - startedAt),
    });
    throw new DOMException('Aborted', 'AbortError');
  }
  const supabase = getClientOrThrow(opt?.client);

  const leagueIdNum = toPositiveInteger(leagueId);
  if (!leagueIdNum) return [];
  const seasonIdNum = toOptionalPositiveInteger(opt?.seasonId);
  if (hasInvalidSeasonScope(opt?.seasonId, seasonIdNum)) return [];

  const selectColumns = mode === 'domestic_cup' ? 'round,name_round,date' : 'round';
  let roundsQuery = supabase.from('fixtures').select(selectColumns).eq('league_id', leagueIdNum);
  if (seasonIdNum) {
    roundsQuery = roundsQuery.eq('season_id', seasonIdNum);
  }

  const { data, error } =
    mode === 'domestic_cup'
      ? await roundsQuery.order('date', { ascending: true })
      : await roundsQuery;

  if (error) {
    logger.error(`${SCOPE}: rounds fetch error`, error);
    track('Leagues.Matchday.Fetch.Error', {
      scope: SCOPE,
      reason: 'rounds',
      leagueId,
      durationMs: Math.round(nowMs() - startedAt),
    });
    throw error;
  }

  if (opt?.signal?.aborted) {
    track('Leagues.Matchday.Fetch.Timeout', {
      scope: SCOPE,
      what: 'rounds',
      leagueId,
      phase: 'after-fetch',
      durationMs: Math.round(nowMs() - startedAt),
    });
    throw new DOMException('Aborted', 'AbortError');
  }
  const rows = (data ?? []) as Array<{ round?: unknown; name_round?: unknown; date?: unknown }>;
  const out =
    mode === 'domestic_cup'
      ? normalizeRoundsByDate(rows, mode)
      : normalizeRounds(rows as Array<{ round: unknown }>);
  track('Leagues.Matchday.Fetch.Success', {
    scope: SCOPE,
    what: 'rounds',
    leagueId,
    seasonId: seasonIdNum,
    roundColumn,
    count: out.length,
    durationMs: Math.round(nowMs() - startedAt),
  });
  return out;
}

export async function getLeagueMatchday(
  leagueId: string,
  opt?: {
    selectedRound?: string;
    signal?: AbortSignal;
    nowISO?: string;
    client?: SupabaseClientType;
    mode?: MatchdayRoundMode;
    seasonId?: SeasonScope;
  },
): Promise<MatchdayReadModel> {
  const startedAt = nowMs();
  const mode = opt?.mode ?? 'classic';
  if (opt?.signal?.aborted) {
    track('Leagues.Matchday.Fetch.Timeout', {
      scope: SCOPE,
      what: 'readModel',
      leagueId,
      phase: 'start',
      durationMs: Math.round(nowMs() - startedAt),
    });
    throw makeAbortError();
  }

  const supabase = getClientOrThrow(opt?.client);
  const leagueIdNum = toPositiveInteger(leagueId);
  if (!leagueIdNum) {
    return { rounds: [], roundMetadata: {}, defaultRound: null, selectedRound: null, fixtures: [] };
  }
  const seasonIdNum = toOptionalPositiveInteger(opt?.seasonId);
  if (hasInvalidSeasonScope(opt?.seasonId, seasonIdNum)) {
    return { rounds: [], roundMetadata: {}, defaultRound: null, selectedRound: null, fixtures: [] };
  }

  const selectedRound = opt?.selectedRound?.trim();
  const selectedIdentity = selectedRound?.match(/^(\d+):(\d+):(\d+)$/);
  if (selectedRound && !selectedIdentity) {
    throw new RangeError('Selected matchday must use the canonical seasonId:stageId:roundId key');
  }
  if (seasonIdNum !== null && selectedIdentity && Number(selectedIdentity[1]) !== seasonIdNum) {
    throw new RangeError('Selected matchday season must match the active season scope');
  }
  const now = opt?.nowISO ? new Date(opt.nowISO) : new Date();
  if (!Number.isFinite(now.getTime())) {
    throw new RangeError('Matchday reference time is invalid');
  }
  const dayWindow = resolveLocalDayWindow(now.toISOString());
  const params = {
    p_league_id: leagueIdNum,
    p_mode: mode,
    p_now: now.toISOString(),
    ...(dayWindow
      ? { p_window_start: dayWindow.startISO, p_window_end: dayWindow.nextStartISO }
      : {}),
    ...(seasonIdNum !== null ? { p_season_id: seasonIdNum } : {}),
    ...(selectedIdentity
      ? {
          p_selected_season_id: Number(selectedIdentity[1]),
          p_stage_id: Number(selectedIdentity[2]),
          p_round_id: Number(selectedIdentity[3]),
        }
      : {}),
  };

  let request = supabase.rpc('get_league_matchday_v2', params) as RpcRequest<{
    data: unknown;
    error: RpcError;
  }>;
  request = attachAbortSignal(request, opt?.signal);
  const { data, error } = await request;

  if (opt?.signal?.aborted) {
    track('Leagues.Matchday.Fetch.Timeout', {
      scope: SCOPE,
      what: 'readModel',
      leagueId,
      phase: 'after-fetch',
      durationMs: Math.round(nowMs() - startedAt),
    });
    throw makeAbortError();
  }

  if (error) {
    logger.error(`${SCOPE}: read model rpc error`, error);
    track('Leagues.Matchday.Fetch.Error', {
      scope: SCOPE,
      reason: 'readModel',
      leagueId,
      durationMs: Math.round(nowMs() - startedAt),
    });
    throw error;
  }

  const row = Array.isArray(data) ? data[0] : data;
  const readModel = toCanonicalMatchdayReadModel(row);

  track('Leagues.Matchday.Fetch.Success', {
    scope: SCOPE,
    what: 'readModel',
    leagueId,
    seasonId: seasonIdNum,
    selectedRound: readModel.selectedRound,
    roundsCount: readModel.rounds.length,
    fixturesCount: readModel.fixtures.length,
    durationMs: Math.round(nowMs() - startedAt),
  });

  return readModel;
}

export async function getLeagueScheduleIndex(
  leagueId: string,
  seasonId: SeasonScope,
  opt?: { signal?: AbortSignal; client?: SupabaseClientType },
): Promise<ScheduleIndex> {
  if (opt?.signal?.aborted) throw makeAbortError();
  const leagueIdNum = toPositiveInteger(leagueId);
  const seasonIdNum = toOptionalPositiveInteger(seasonId);
  if (!leagueIdNum || seasonIdNum === null || hasInvalidSeasonScope(seasonId, seasonIdNum)) {
    throw new RangeError('Schedule index requires valid league and season IDs');
  }
  const supabase = getClientOrThrow(opt?.client);
  const request = supabase.rpc('get_league_schedule_index_v1', {
    p_league_id: leagueIdNum,
    p_season_id: seasonIdNum,
  }) as RpcRequest<{ data: unknown; error: RpcError }>;
  const { data, error } = await attachAbortSignal(request, opt?.signal);
  if (opt?.signal?.aborted) throw makeAbortError();
  if (error) throw error;
  const row = Array.isArray(data) ? data[0] : data;
  try {
    return ScheduleIndexSchema.parse(row);
  } catch (error) {
    logger.warn(`${SCOPE}: invalid schedule index response`, error);
    return {
      league_id: leagueIdNum,
      season_id: seasonIdNum,
      completeness: 'unavailable',
      snapshot_as_of: null,
      unassigned_fixture_count: 0,
      fixtures: [],
    };
  }
}

/**
 * Restituisce tutte le fixture per lega + round.
 * - Join con teams (home/away) e referee
 * - Valida ogni riga con Zod
 * - Logga righe non valide, ma non rompe tutta la lista
 */
export async function getFixturesByLeagueAndRound(
  leagueId: string,
  round: string,
  opt?: {
    signal?: AbortSignal;
    client?: SupabaseClientType;
    mode?: MatchdayRoundMode;
    seasonId?: SeasonScope;
  },
): Promise<Fixture[]> {
  const startedAt = nowMs();
  const mode = opt?.mode ?? 'classic';
  const roundColumn = resolveRoundColumn(mode);
  if (opt?.signal?.aborted) {
    track('Leagues.Matchday.Fetch.Timeout', {
      scope: SCOPE,
      what: 'fixtures',
      leagueId,
      round,
      phase: 'start',
      durationMs: Math.round(nowMs() - startedAt),
    });
    throw new DOMException('Aborted', 'AbortError');
  }
  const supabase = getClientOrThrow(opt?.client);

  const leagueIdNum = toPositiveInteger(leagueId);
  if (!leagueIdNum) return [];
  const seasonIdNum = toOptionalPositiveInteger(opt?.seasonId);
  if (hasInvalidSeasonScope(opt?.seasonId, seasonIdNum)) return [];

  let fixturesQuery = supabase
    .from('fixtures')
    .select(
      `
      id, league_id, round, name_round, date, status, score_home, score_away, home_team_id, away_team_id, referee_id,
      home_team:teams!home_team_id(id, name, logo),
      away_team:teams!away_team_id(id, name, logo),
      referee:referees(id, common_name)
    `,
    )
    .eq('league_id', leagueIdNum)
    .eq(roundColumn, round);
  if (seasonIdNum) {
    fixturesQuery = fixturesQuery.eq('season_id', seasonIdNum);
  }
  const { data, error } = await fixturesQuery.order('date', { ascending: true });

  if (error) {
    logger.error(`${SCOPE}: fixtures fetch error`, error);
    track('Leagues.Matchday.Fetch.Error', {
      scope: SCOPE,
      reason: 'fixtures',
      leagueId,
      round,
      seasonId: seasonIdNum,
      durationMs: Math.round(nowMs() - startedAt),
    });
    throw error;
  }

  if (opt?.signal?.aborted) {
    track('Leagues.Matchday.Fetch.Timeout', {
      scope: SCOPE,
      what: 'fixtures',
      leagueId,
      round,
      phase: 'after-fetch',
      durationMs: Math.round(nowMs() - startedAt),
    });
    throw new DOMException('Aborted', 'AbortError');
  }
  const normalizedRows = ((data ?? []) as Array<{ round?: unknown; name_round?: unknown }>).map(
    (row) => {
      const resolvedRound = resolveRoundFromRow(row, mode);
      return {
        ...row,
        round: resolvedRound ?? row.round ?? row.name_round ?? null,
      };
    },
  );

  let invalidStats: MapFixturesStats | undefined;
  const parsed: Fixture[] = mapFixturesSafe(normalizedRows as unknown[], {
    context: { leagueId, round },
    onStats: (stats) => {
      invalidStats = stats;
      if (stats.invalidCount > 0) {
        track('Leagues.Matchday.Fixtures.InvalidRow', {
          scope: SCOPE,
          leagueId,
          round,
          invalidCount: stats.invalidCount,
          validCount: stats.validCount,
          reasons: stats.reasons,
        });
      }
    },
  });

  const parsedWithShootouts =
    parsed.length > 0 ? await attachPenaltyShootoutScores(parsed, supabase) : parsed;

  if (parsedWithShootouts.length === 0) {
    track('Leagues.Matchday.Fetch.Empty', {
      scope: SCOPE,
      leagueId,
      round,
      durationMs: Math.round(nowMs() - startedAt),
    });
  } else {
    track('Leagues.Matchday.Fetch.Success', {
      scope: SCOPE,
      count: parsedWithShootouts.length,
      leagueId,
      round,
      seasonId: seasonIdNum,
      roundColumn,
      durationMs: Math.round(nowMs() - startedAt),
      ...(invalidStats?.invalidCount ? { invalidCount: invalidStats.invalidCount } : {}),
    });
  }

  return parsedWithShootouts;
}

/** Fetches the small, explicitly identified fixture set used by D-05's recovery panel. */
export async function getFixturesByIds(
  leagueId: string,
  seasonId: string | number,
  fixtureIds: string[],
  opt?: { signal?: AbortSignal; client?: SupabaseClientType },
): Promise<Fixture[]> {
  if (opt?.signal?.aborted) throw makeAbortError();
  const leagueIdNum = toPositiveInteger(leagueId);
  const seasonIdNum = toPositiveInteger(seasonId);
  const ids = [...new Set(fixtureIds.map(toPositiveInteger).filter((id): id is number => id !== null))];
  if (!leagueIdNum || !seasonIdNum || ids.length === 0) return [];

  const supabase = getClientOrThrow(opt?.client);
  let request = supabase
    .from('fixtures')
    .select(`
      id, league_id, season_id, stage_id, round_id, round, name_round, date, status,
      score_home, score_away, home_team_id, away_team_id, referee_id,
      home_team:teams!home_team_id(id, name, logo),
      away_team:teams!away_team_id(id, name, logo),
      referee:referees(id, common_name)
    `)
    .eq('league_id', leagueIdNum)
    .eq('season_id', seasonIdNum)
    .in('id', ids)
    .order('date', { ascending: true }) as RpcRequest<{ data: unknown; error: RpcError }>;
  request = attachAbortSignal(request, opt?.signal);
  const { data, error } = await request;
  if (opt?.signal?.aborted) throw makeAbortError();
  if (error) throw error;

  const rows = (Array.isArray(data) ? data : []).map((row) => {
    const value = row as { round?: unknown; name_round?: unknown };
    return {
      ...(row as Record<string, unknown>),
      round: normalizeRoundValue(value.round) ?? normalizeRoundValue(value.name_round) ?? null,
    };
  });
  const fixtures = mapFixturesSafe(rows, { context: { leagueId, round: 'cross-round-recovery' } });
  return fixtures.length > 0 ? attachPenaltyShootoutScores(fixtures, supabase) : fixtures;
}

/**
 * Trova il round di default:
 * - Se il giorno locale corrente ha fixture, usa il loro round.
 * - Se oggi cade fra la prima e l'ultima fixture di un round, usa quel round.
 * - Se oggi è in un buco fra giornate, usa il prossimo round futuro.
 * - Se la stagione è finita, usa l'ultimo round disponibile.
 */
export async function getNextFixtureRoundForLeague(
  leagueId: string,
  opt?: {
    signal?: AbortSignal;
    nowISO?: string;
    client?: SupabaseClientType;
    mode?: MatchdayRoundMode;
    seasonId?: SeasonScope;
  },
): Promise<string | null> {
  const startedAt = nowMs();
  const mode = opt?.mode ?? 'classic';
  const roundColumn = resolveRoundColumn(mode);
  if (opt?.signal?.aborted) {
    track('Leagues.Matchday.Fetch.Timeout', {
      scope: SCOPE,
      what: 'defaultRound',
      leagueId,
      phase: 'start',
      durationMs: Math.round(nowMs() - startedAt),
    });
    throw new DOMException('Aborted', 'AbortError');
  }
  const supabase = getClientOrThrow(opt?.client);

  const leagueIdNum = toPositiveInteger(leagueId);
  if (!leagueIdNum) return null;
  const seasonIdNum = toOptionalPositiveInteger(opt?.seasonId);
  if (hasInvalidSeasonScope(opt?.seasonId, seasonIdNum)) return null;

  const dayWindow = resolveLocalDayWindow(opt?.nowISO);
  if (!dayWindow) {
    trackDefaultRoundMissed(leagueId, 'invalid-now', startedAt);
    return null;
  }

  const { startISO, nextStartISO } = dayWindow;
  const dayStartMs = parseDateMs(startISO);
  const nextDayStartMs = parseDateMs(nextStartISO);
  if (dayStartMs === null || nextDayStartMs === null) {
    trackDefaultRoundMissed(leagueId, 'invalid-now', startedAt);
    return null;
  }

  let roundQuery = supabase
    .from('fixtures')
    .select('round,name_round,date')
    .eq('league_id', leagueIdNum);
  if (seasonIdNum) {
    roundQuery = roundQuery.eq('season_id', seasonIdNum);
  }
  const { data, error } = await roundQuery.order('date', { ascending: true });

  if (error) {
    logger.warn(`${SCOPE}: default round resolve failed`, error);
    track('Leagues.Matchday.DefaultRound.Error', {
      leagueId,
      durationMs: Math.round(nowMs() - startedAt),
    });
    throw error;
  }

  if (opt?.signal?.aborted) {
    track('Leagues.Matchday.Fetch.Timeout', {
      scope: SCOPE,
      what: 'defaultRound',
      phase: 'after-fetch',
      leagueId,
      durationMs: Math.round(nowMs() - startedAt),
    });
    throw new DOMException('Aborted', 'AbortError');
  }

  const rows = (Array.isArray(data) ? data : []) as RoundDateRow[];
  const currentDayRows = rows.filter((row) => {
    const dateMs = parseDateMs(row.date);
    return dateMs !== null && dateMs >= dayStartMs && dateMs < nextDayStartMs;
  });
  const currentDayRound = currentDayRows
    .map((row) => resolveRoundFromRow(row, mode))
    .find((candidate): candidate is string => Boolean(normalizeRoundValue(candidate)));

  if (currentDayRound) {
    const roundValid = normalizeRoundValue(currentDayRound);
    if (roundValid) {
      trackDefaultRoundResolved(leagueId, roundValid, 'current-day', roundColumn, startedAt);
      return roundValid;
    }
  }

  const windows = buildRoundWindows(rows, mode);
  const activeRound = windows.find(
    (window) => window.firstDateMs < nextDayStartMs && window.lastDateMs >= dayStartMs,
  );

  if (activeRound) {
    trackDefaultRoundResolved(leagueId, activeRound.round, 'active-round', roundColumn, startedAt);
    return activeRound.round;
  }

  const nextRound = windows.find((window) => window.firstDateMs >= nextDayStartMs);
  if (nextRound) {
    trackDefaultRoundResolved(leagueId, nextRound.round, 'next-fixture', roundColumn, startedAt);
    return nextRound.round;
  }

  const lastRound = windows[windows.length - 1];
  if (lastRound) {
    trackDefaultRoundResolved(leagueId, lastRound.round, 'last-round', roundColumn, startedAt);
    return lastRound.round;
  }

  const hasResolvedRound = rows.some((row) => Boolean(resolveRoundFromRow(row, mode)));
  trackDefaultRoundMissed(
    leagueId,
    hasResolvedRound ? 'invalid-date' : rows.length > 0 ? 'invalid-round-format' : 'no-fixtures',
    startedAt,
  );
  return null;
}
