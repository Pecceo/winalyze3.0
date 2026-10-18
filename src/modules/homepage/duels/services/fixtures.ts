// File: src/modules/homepage/duels/services/fixtures.ts
// Descrizione: Servizio per risolvere il fixtureId (partita) tra due squadre.
// Responsabilità: Cercare il match più prossimo tra due team (futuro o live), opzionalmente nel campionato indicato.
// Utilizzo: Chiamato dalla schermata CompareTeams per decidere la navigazione verso match ufficiale o confronto ad-hoc.

import { z } from 'zod';

import { getSupabaseClient, type SupabaseClientType } from '@/core/supabase';
import { logger } from '@/src/core/logger/logger';

import { DUELS_SCOPE } from '../constants/scope';
import { FIXTURE_RESOLVE_TIMEOUT_MS } from '../constants/timing';

// SECTION: Tipi minimi usati dalla query ai fixtures
interface FixtureRow {
  id: number;
  date: string | null;
  status: string | null;
  home_team_id: number | null;
  away_team_id: number | null;
  league_id: number | null;
  season_id: number | null;
}

const FixtureRowSchema = z.object({
  id: z.number(),
  date: z.string().nullable().optional(),
  status: z.string().nullable().optional(),
  home_team_id: z.number().nullable().optional(),
  away_team_id: z.number().nullable().optional(),
  league_id: z.number().nullable().optional(),
  season_id: z.number().nullable().optional(),
});

const SCOPE = DUELS_SCOPE;

// SECTION: Logger helper (riduce boilerplate)
const log = {
  info: (msg: string, meta?: Record<string, unknown>) => logger.info(SCOPE, msg, meta ?? {}),
  warn: (msg: string, meta?: Record<string, unknown>) => logger.warn(SCOPE, msg, meta ?? {}),
  error: (msg: string, meta?: Record<string, unknown>) => logger.error(SCOPE, msg, meta ?? {}),
};

// SECTION: Resolver entry point (futuro/live + timeout)
export async function resolveUpcomingFixtureId(params: {
  homeTeamId: string | number;
  awayTeamId: string | number;
  leagueId?: string | number;
  seasonId?: string | number | null;
  signal?: AbortSignal;
  client?: SupabaseClientType;
}): Promise<number | null> {
  const { homeTeamId, awayTeamId, leagueId, seasonId, signal } = params;

  // SECTION: Timeout & Abort
  const internalController = new AbortController();
  const controller = signal
    ? {
        signal: signal,
        abort: () => {
          /* external provided */
        },
      }
    : internalController;
  const timeout = setTimeout(() => {
    if (!signal) internalController.abort();
    log.warn('resolver:timeout', { ms: FIXTURE_RESOLVE_TIMEOUT_MS });
  }, FIXTURE_RESOLVE_TIMEOUT_MS);

  try {
    const supabase = params.client ?? getSupabaseClient();
    if (!supabase) {
      log.error('resolver:no-supabase');
      return null;
    }

    const nowIso = new Date().toISOString();
    const t0 = Date.now();

    const orExpr = [
      `and(home_team_id.eq.${homeTeamId},away_team_id.eq.${awayTeamId})`,
      `and(home_team_id.eq.${awayTeamId},away_team_id.eq.${homeTeamId})`,
    ].join(',');
    const seasonIdNum =
      seasonId !== null && seasonId !== undefined && seasonId !== '' ? Number(seasonId) : null;

    // NOTE: La libreria supabase non espone direttamente signal; fallback: race manuale
    const futurePromise = (async () => {
      let query = supabase
        .from('fixtures')
        .select('id, date, status, home_team_id, away_team_id, league_id, season_id')
        .or(orExpr)
        .gte('date', nowIso)
        .order('date', { ascending: true })
        .limit(1);
      if (leagueId !== undefined) {
        const leagueIdNum = Number(leagueId);
        if (Number.isFinite(leagueIdNum)) {
          query = query.eq('league_id', leagueIdNum);
        }
      }
      if (seasonIdNum !== null && Number.isFinite(seasonIdNum)) {
        query = query.eq('season_id', seasonIdNum);
      }
      return query;
    })();

    const abortPromise = new Promise<null>((_, reject) => {
      controller.signal.addEventListener('abort', () => reject(new Error('ABORTED')));
    });

    let result: { data?: unknown; error?: unknown } | undefined; // Primo livello: recupero fixture futura
    try {
      const raceResult = (await Promise.race([futurePromise, abortPromise])) as {
        data?: unknown;
        error?: unknown;
      };
      if (raceResult.error) throw raceResult.error;
      result = raceResult;
    } catch (e) {
      if ((e as Error).message === 'ABORTED') {
        return null; // Già loggato sopra
      }
      throw e;
    }

    const rows = (result?.data as unknown as FixtureRow[]) ?? [];
    const ms = Date.now() - t0;
    if (rows.length > 0) {
      const parsed = FixtureRowSchema.safeParse(rows[0]);
      if (!parsed.success) {
        log.warn('resolver:invalid-row', { issues: parsed.error.issues.length });
        return rows[0]?.id ?? null;
      }
      log.info('resolver:found', { live: false, fixtureId: parsed.data.id, ms });
      return parsed.data.id;
    }

    // LIVE fallback (race anche qui)
    const livePromise = (async () => {
      let liveQuery = supabase
        .from('fixtures')
        .select('id, date, status, home_team_id, away_team_id, league_id, season_id')
        .or(orExpr)
        .eq('status', 'LIVE')
        .order('date', { ascending: true })
        .limit(1);
      if (leagueId !== undefined) {
        const leagueIdNum = Number(leagueId);
        if (Number.isFinite(leagueIdNum)) {
          liveQuery = liveQuery.eq('league_id', leagueIdNum);
        }
      }
      if (seasonIdNum !== null && Number.isFinite(seasonIdNum)) {
        liveQuery = liveQuery.eq('season_id', seasonIdNum);
      }
      return liveQuery;
    })();

    let liveResult: { data?: unknown; error?: unknown } | undefined;
    try {
      const liveRace = (await Promise.race([livePromise, abortPromise])) as {
        data?: unknown;
        error?: unknown;
      };
      if (liveRace.error) throw liveRace.error;
      liveResult = liveRace;
    } catch (e) {
      if ((e as Error).message === 'ABORTED') {
        return null; // Già loggato
      }
      throw e;
    }

    const liveRows = (liveResult?.data as unknown as FixtureRow[]) ?? [];
    if (liveRows.length > 0) {
      const parsed = FixtureRowSchema.safeParse(liveRows[0]);
      if (!parsed.success) {
        log.warn('resolver:invalid-row', { live: true, issues: parsed.error.issues.length });
        return liveRows[0]?.id ?? null;
      }
      log.info('resolver:found', { live: true, fixtureId: parsed.data.id, ms });
      return parsed.data.id;
    }

    log.warn('resolver:not-found', { ms });
    return null;
  } catch (err) {
    log.error('resolver:error', { message: err instanceof Error ? err.message : String(err) });
    return null;
  } finally {
    clearTimeout(timeout);
  }
}
