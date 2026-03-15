// File: src/modules/leagues/matchday/services/queries.ts
// Descrizione: Funzioni di query verso Supabase per il modulo matchday.
// Responsabilità: Eseguire select, delegare normalizzazione/adattamento agli adapters, tracciare eventi, loggare errori.

import { getSupabaseClient, type SupabaseClientType } from '@/core/supabase';
import { track } from '@/src/core/analytics';
import { logger } from '@/src/core/logger/logger';

import {
  normalizeRounds,
  mapFixturesSafe,
  normalizeRoundValue,
  type MapFixturesStats,
} from './adapters';
import { type Fixture, type Round } from './schemas';

export type { SupabaseClientType } from '@/core/supabase';

const SCOPE = 'leagues.matchday';
const FINAL_STATUSES = new Set(['FT', 'AET', 'PEN']);
export type MatchdayRoundMode = 'classic' | 'domestic_cup';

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

function normalizeStatus(status: unknown): string {
  return String(status ?? '')
    .trim()
    .toUpperCase();
}

export function isFinalStatus(status: unknown): boolean {
  const normalized = normalizeStatus(status);
  return normalized ? FINAL_STATUSES.has(normalized) : false;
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

  if (parsed.length === 0) {
    track('Leagues.Matchday.Fetch.Empty', {
      scope: SCOPE,
      leagueId,
      round,
      durationMs: Math.round(nowMs() - startedAt),
    });
  } else {
    track('Leagues.Matchday.Fetch.Success', {
      scope: SCOPE,
      count: parsed.length,
      leagueId,
      round,
      roundColumn,
      durationMs: Math.round(nowMs() - startedAt),
      ...(invalidStats?.invalidCount ? { invalidCount: invalidStats.invalidCount } : {}),
    });
  }

  return parsed;
}

/**
 * Trova il round di default:
 * - Prende la prossima partita futura (date >= nowISO)
 * - Ritorna il suo round
 * - Se non ci sono partite future → null (normale, non errore)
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

  // 1) Se esistono partite non concluse (in-progress o future) scegli il loro round (giornata corrente)
  const { data: inProgressData, error: inProgressError } = await supabase
    .from('fixtures')
    .select('round,name_round,status,date')
    .eq('league_id', leagueIdNum)
    // status non finale
    .not('status', 'in', '(FT,AET,PEN)')
    .order('date', { ascending: true })
    .limit(1);

  if (inProgressError) {
    logger.warn(`${SCOPE}: default round in-progress resolve failed`, inProgressError);
  }

  if (opt?.signal?.aborted) {
    track('Leagues.Matchday.Fetch.Timeout', {
      scope: SCOPE,
      what: 'defaultRound',
      leagueId,
      phase: 'after-fetch',
      durationMs: Math.round(nowMs() - startedAt),
    });
    throw new DOMException('Aborted', 'AbortError');
  }

  const inProgRow = (Array.isArray(inProgressData) ? inProgressData[0] : undefined) as
    | { round?: unknown; name_round?: unknown; status?: unknown; date?: unknown }
    | undefined;

  const statusNormalized = normalizeStatus(inProgRow?.status);
  if (statusNormalized && !isFinalStatus(statusNormalized) && statusNormalized !== 'NS') {
    track('Leagues.Matchday.DefaultRound.UnknownStatus', {
      leagueId,
      status: statusNormalized,
    });
  }

  const inProgressRound = resolveRoundFromRow(inProgRow, mode);
  if (inProgressRound) {
    try {
      track('Leagues.Matchday.DefaultRound.Resolved', {
        leagueId,
        round: inProgressRound,
        source: 'in-progress-or-upcoming',
        roundColumn,
        durationMs: Math.round(nowMs() - startedAt),
      });
      return inProgressRound;
    } catch {
      // ignore invalid round and fallback
    }
  }

  // 2) Fallback: prossima partita futura rispetto a nowISO
  const nowISO = opt?.nowISO ?? new Date().toISOString();
  const { data, error } = await supabase
    .from('fixtures')
    .select('round,name_round,date')
    .eq('league_id', leagueIdNum)
    .gte('date', nowISO)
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
