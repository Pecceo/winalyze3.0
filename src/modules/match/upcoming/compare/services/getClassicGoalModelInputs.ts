// File: src/modules/match/upcoming/compare/services/getClassicGoalModelInputs.ts
// Descrizione: Input extra per il modello gol classico "a regola d'arte":
//  - split casa/trasferta dei gol (team_home_stats per la casa, team_away_stats per la trasferta)
//    -> abilita la correzione del vantaggio-campo (total-preserving venue tilt).
//  - lambda calibrati del modello server (prediction_ai) per la fixture -> "server-first".
// Note: additivo e non-bloccante. Qualsiasi errore/mancanza ritorna null per quel pezzo,
// così il modello classico degrada con grazia sul calcolo base esistente.

import { logger } from '@/core/logger/logger';
import { getSupabaseClient, type SupabaseClientType } from '@/core/supabase';

export type VenueGoals = {
  goalsFor: number;
  goalsAgainst: number;
  matchesPlayed: number;
};

export type ServerLambdas = {
  lambdaHome: number;
  lambdaAway: number;
};

export type ClassicGoalModelInputs = {
  // Gol della squadra di casa quando gioca IN CASA.
  homeVenue: VenueGoals | null;
  // Gol della squadra ospite quando gioca IN TRASFERTA.
  awayVenue: VenueGoals | null;
  // Lambda calibrati dal modello server (se la fixture è coperta da prediction_ai).
  serverLambdas: ServerLambdas | null;
};

export type GetClassicGoalModelInputsParams = {
  homeTeamId: string;
  awayTeamId: string;
  leagueId: string;
  seasonId?: string | number | null;
  fixtureId?: string | number | null;
  signal?: AbortSignal;
  client?: SupabaseClientType;
};

const SCOPE = 'Match.PreMatch.Compare.Classic.ModelInputs';

type SupabaseSingle<T> = {
  data: T | null;
  error: { code?: string; message?: string } | null;
};

type ModelQuery = {
  select: (cols: string) => ModelQuery;
  eq: (col: string, value: number) => ModelQuery;
  not: (col: string, op: string, value: unknown) => ModelQuery;
  limit: (count: number) => ModelQuery;
  abortSignal: (s: AbortSignal) => ModelQuery;
  maybeSingle: () => Promise<SupabaseSingle<unknown>>;
};

const toFinite = (value: unknown, fallback = 0): number => {
  const n = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(n) ? n : fallback;
};

const toFiniteId = (value: string | number | null | undefined): number | null => {
  if (value === null || value === undefined || value === '') return null;
  const n = Number(value);
  return Number.isFinite(n) ? Math.trunc(n) : null;
};

const parseVenueGoals = (data: unknown): VenueGoals | null => {
  if (!data || typeof data !== 'object') return null;
  const row = data as Record<string, unknown>;
  const matchesPlayed = toFinite(row.matches_played, 0);
  // Senza partite nel venue non c'è segnale utile.
  if (matchesPlayed <= 0) return null;
  return {
    goalsFor: toFinite(row.avg_goals_for, 0),
    goalsAgainst: toFinite(row.avg_goals_against, 0),
    matchesPlayed,
  };
};

const parseServerLambdas = (data: unknown): ServerLambdas | null => {
  if (!data || typeof data !== 'object') return null;
  const row = data as Record<string, unknown>;
  const lambdaHome = toFinite(row.lambda_home, NaN);
  const lambdaAway = toFinite(row.lambda_away, NaN);
  if (!Number.isFinite(lambdaHome) || !Number.isFinite(lambdaAway)) return null;
  if (lambdaHome <= 0 || lambdaAway <= 0) return null;
  return { lambdaHome, lambdaAway };
};

const bindExternalAbort = (signal: AbortSignal | undefined, controller: AbortController) => {
  if (!signal) return () => {};
  if (signal.aborted) {
    controller.abort(signal.reason);
    return () => {};
  }
  const onAbort = () => controller.abort(signal.reason);
  signal.addEventListener('abort', onAbort);
  return () => signal.removeEventListener('abort', onAbort);
};

/**
 * Recupera gli input extra del modello gol classico. Non lancia mai: ogni parte
 * fallita torna null e il chiamante ripiega sul calcolo base.
 */
export async function getClassicGoalModelInputs(
  params: GetClassicGoalModelInputsParams,
): Promise<ClassicGoalModelInputs> {
  const empty: ClassicGoalModelInputs = {
    homeVenue: null,
    awayVenue: null,
    serverLambdas: null,
  };

  const supabase = params.client ?? getSupabaseClient();
  if (!supabase) return empty;

  const homeTeamIdNum = toFiniteId(params.homeTeamId);
  const awayTeamIdNum = toFiniteId(params.awayTeamId);
  const leagueIdNum = toFiniteId(params.leagueId);
  const seasonIdNum = toFiniteId(params.seasonId);
  const fixtureIdNum = toFiniteId(params.fixtureId);

  if (homeTeamIdNum === null || awayTeamIdNum === null || leagueIdNum === null) {
    return empty;
  }

  const fromUntyped = (table: string): ModelQuery =>
    (supabase as unknown as { from: (t: string) => ModelQuery }).from(table);

  const abortController = new AbortController();
  const cleanupExternalAbort = bindExternalAbort(params.signal, abortController);
  const timeoutId = setTimeout(() => abortController.abort(), 10_000);

  const buildVenueQuery = (table: string, teamId: number) => {
    let query = fromUntyped(table)
      .select('avg_goals_for,avg_goals_against,matches_played')
      .eq('team_id', teamId)
      .eq('league_id', leagueIdNum);
    if (seasonIdNum !== null) query = query.eq('season_id', seasonIdNum);
    return query.abortSignal(abortController.signal).maybeSingle();
  };

  const runVenue = async (table: string, teamId: number): Promise<VenueGoals | null> => {
    try {
      const res = await buildVenueQuery(table, teamId);
      if (res.error) {
        logger.warn(`${SCOPE}.Venue.Skip`, { table, teamId, code: res.error.code });
        return null;
      }
      return parseVenueGoals(res.data);
    } catch (err) {
      logger.warn(`${SCOPE}.Venue.Error`, {
        table,
        teamId,
        message: err instanceof Error ? err.message : String(err),
      });
      return null;
    }
  };

  const runServerLambdas = async (): Promise<ServerLambdas | null> => {
    if (fixtureIdNum === null) return null;
    try {
      const res = await fromUntyped('prediction_ai')
        .select('lambda_home,lambda_away')
        .eq('fixture_id', fixtureIdNum)
        .not('lambda_home', 'is', null)
        .limit(1)
        .abortSignal(abortController.signal)
        .maybeSingle();
      if (res.error) {
        logger.warn(`${SCOPE}.Server.Skip`, { fixtureId: fixtureIdNum, code: res.error.code });
        return null;
      }
      return parseServerLambdas(res.data);
    } catch (err) {
      logger.warn(`${SCOPE}.Server.Error`, {
        fixtureId: fixtureIdNum,
        message: err instanceof Error ? err.message : String(err),
      });
      return null;
    }
  };

  try {
    const [homeVenue, awayVenue, serverLambdas] = await Promise.all([
      runVenue('team_home_stats', homeTeamIdNum),
      runVenue('team_away_stats', awayTeamIdNum),
      runServerLambdas(),
    ]);
    return { homeVenue, awayVenue, serverLambdas };
  } catch (err) {
    logger.warn(`${SCOPE}.Error`, {
      message: err instanceof Error ? err.message : String(err),
    });
    return empty;
  } finally {
    clearTimeout(timeoutId);
    cleanupExternalAbort();
  }
}
