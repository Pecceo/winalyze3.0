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
  toMatchdayReadModel,
  type MapFixturesStats,
} from './adapters';
import { type Fixture, type MatchdayReadModel, type Round } from './schemas';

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
  opt?: { signal?: AbortSignal; client?: SupabaseClientType; mode?: MatchdayRoundMode },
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

  const leagueIdNum = Number(leagueId);
  if (!Number.isFinite(leagueIdNum)) return [];

  const selectColumns = mode === 'domestic_cup' ? 'round,name_round,date' : 'round';
  const roundsQuery = supabase.from('fixtures').select(selectColumns).eq('league_id', leagueIdNum);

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
  const leagueIdNum = Number(leagueId);
  if (!Number.isFinite(leagueIdNum)) {
    return { rounds: [], defaultRound: null, selectedRound: null, fixtures: [] };
  }

  const dayWindow = resolveLocalDayWindow(opt?.nowISO);
  const params = {
    p_league_id: leagueIdNum,
    p_selected_round: opt?.selectedRound?.trim() ? opt.selectedRound.trim() : null,
    p_window_start: dayWindow?.startISO ?? null,
    p_window_end: dayWindow?.nextStartISO ?? null,
    p_mode: mode,
  };

  let request = supabase.rpc('get_league_matchday', params) as RpcRequest<{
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
  const readModel = toMatchdayReadModel(row);

  track('Leagues.Matchday.Fetch.Success', {
    scope: SCOPE,
    what: 'readModel',
    leagueId,
    selectedRound: readModel.selectedRound,
    roundsCount: readModel.rounds.length,
    fixturesCount: readModel.fixtures.length,
    durationMs: Math.round(nowMs() - startedAt),
  });

  return readModel;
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
  opt?: { signal?: AbortSignal; client?: SupabaseClientType; mode?: MatchdayRoundMode },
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

  const leagueIdNum = Number(leagueId);
  if (!Number.isFinite(leagueIdNum)) return [];

  const { data, error } = await supabase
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
    .eq(roundColumn, round)
    .order('date', { ascending: true });

  if (error) {
    logger.error(`${SCOPE}: fixtures fetch error`, error);
    track('Leagues.Matchday.Fetch.Error', {
      scope: SCOPE,
      reason: 'fixtures',
      leagueId,
      round,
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
      roundColumn,
      durationMs: Math.round(nowMs() - startedAt),
      ...(invalidStats?.invalidCount ? { invalidCount: invalidStats.invalidCount } : {}),
    });
  }

  return parsedWithShootouts;
}

/**
 * Trova il round di default:
 * - Se oggi esiste almeno una fixture della lega, usa il round di oggi
 * - Se oggi non esistono fixture, usa il round della prossima fixture successiva
 * - Se non ci sono fixture future → null (normale, non errore)
 */
export async function getNextFixtureRoundForLeague(
  leagueId: string,
  opt?: {
    signal?: AbortSignal;
    nowISO?: string;
    client?: SupabaseClientType;
    mode?: MatchdayRoundMode;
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

  const leagueIdNum = Number(leagueId);
  if (!Number.isFinite(leagueIdNum)) return null;

  const dayWindow = resolveLocalDayWindow(opt?.nowISO);
  if (!dayWindow) {
    track('Leagues.Matchday.DefaultRound.Missed', {
      leagueId,
      reason: 'invalid-now',
      durationMs: Math.round(nowMs() - startedAt),
    });
    return null;
  }

  const { startISO, nextStartISO } = dayWindow;

  // 1) Se esistono partite nel giorno locale corrente scegli il loro round
  const { data: todayData, error: todayError } = await supabase
    .from('fixtures')
    .select('round,name_round,date')
    .eq('league_id', leagueIdNum)
    .gte('date', startISO)
    .lt('date', nextStartISO)
    .order('date', { ascending: true })
    .limit(20);

  if (todayError) {
    logger.warn(`${SCOPE}: default round current-day resolve failed`, todayError);
    track('Leagues.Matchday.DefaultRound.Error', {
      leagueId,
      stage: 'current-day',
      durationMs: Math.round(nowMs() - startedAt),
    });
    throw todayError;
  }

  if (opt?.signal?.aborted) {
    track('Leagues.Matchday.Fetch.Timeout', {
      scope: SCOPE,
      what: 'defaultRound',
      leagueId,
      phase: 'after-current-day',
      durationMs: Math.round(nowMs() - startedAt),
    });
    throw new DOMException('Aborted', 'AbortError');
  }

  const todayRows = (Array.isArray(todayData) ? todayData : []) as Array<{
    round?: unknown;
    name_round?: unknown;
    date?: unknown;
  }>;
  const todayRound = todayRows
    .map((row) => resolveRoundFromRow(row, mode))
    .find((candidate): candidate is string => Boolean(normalizeRoundValue(candidate)));

  if (todayRound) {
    const roundValid = normalizeRoundValue(todayRound);
    if (roundValid) {
      track('Leagues.Matchday.DefaultRound.Resolved', {
        leagueId,
        round: roundValid,
        source: 'current-day',
        roundColumn,
        durationMs: Math.round(nowMs() - startedAt),
      });
      return roundValid;
    }
  }

  if (todayRows.length > 0) {
    track('Leagues.Matchday.DefaultRound.Missed', {
      leagueId,
      reason: 'invalid-round-format',
      durationMs: Math.round(nowMs() - startedAt),
    });
    return null;
  }

  // 2) Fallback: prossimo round futuro dopo la fine del giorno corrente
  const { data, error } = await supabase
    .from('fixtures')
    .select('round,name_round,date')
    .eq('league_id', leagueIdNum)
    .gte('date', nextStartISO)
    .order('date', { ascending: true })
    .limit(1);

  if (error) {
    logger.warn(`${SCOPE}: next fixture round resolve failed`, error);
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
      leagueId,
      phase: 'after-next-fixture',
      durationMs: Math.round(nowMs() - startedAt),
    });
    throw new DOMException('Aborted', 'AbortError');
  }
  const row = (Array.isArray(data) ? data[0] : undefined) as
    | { round?: unknown; name_round?: unknown; date?: unknown; status?: unknown }
    | undefined;

  const candidateRound = resolveRoundFromRow(row, mode);
  if (!row || !candidateRound) {
    track('Leagues.Matchday.DefaultRound.Missed', {
      leagueId,
      reason: 'no-upcoming-fixture',
      durationMs: Math.round(nowMs() - startedAt),
    });
    return null;
  }

  const dateValid = row.date ? !Number.isNaN(new Date(row.date as string).getTime()) : false;
  if (!dateValid) {
    track('Leagues.Matchday.DefaultRound.Missed', {
      leagueId,
      reason: 'invalid-date',
      durationMs: Math.round(nowMs() - startedAt),
    });
    return null;
  }

  try {
    const roundValid = normalizeRoundValue(candidateRound);
    if (!roundValid) {
      track('Leagues.Matchday.DefaultRound.Missed', {
        leagueId,
        reason: 'invalid-round-format',
        durationMs: Math.round(nowMs() - startedAt),
      });
      return null;
    }

    track('Leagues.Matchday.DefaultRound.Resolved', {
      leagueId,
      round: roundValid,
      source: 'next-fixture',
      roundColumn,
      durationMs: Math.round(nowMs() - startedAt),
    });

    return roundValid;
  } catch (err) {
    logger.warn(`${SCOPE}: invalid round for next fixture`, {
      value: row.round,
      error: err,
    });
    track('Leagues.Matchday.DefaultRound.Missed', {
      leagueId,
      reason: 'invalid-round-format',
      durationMs: Math.round(nowMs() - startedAt),
    });
    return null;
  }
}
