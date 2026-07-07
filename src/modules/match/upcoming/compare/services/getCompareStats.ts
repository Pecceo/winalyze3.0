// File: src/modules/match/upcoming/compare/services/getCompareStats.ts
// Descrizione: Servizio di fetching parallelo delle statistiche team con timeout e fallback no-rows.
// Responsabilità: Interrogare Supabase, normalizzare/validare risposta e restituire TeamStats tipizzate.
// Utilizzo: Richiamato da usePreMatchCompare (e/o hook TanStack Query dedicato in futuro).

// Import helper/utilità
import { track } from '@/core/analytics';
import { logger } from '@/core/logger/logger';
import { getSupabaseClient, mapSupabaseError, type SupabaseClientType } from '@/core/supabase';

// Import componenti/moduli interni
import { mc } from '../i18n/register';
import { TeamStatsSchema } from '../schemas/teamStats';
import type { FilterMode } from '../types/filters';
import { defaultTeamStats, sanitizeTeamStats, type TeamStats } from '../types/teamStats';
import { getTableNames } from '../utils/tableMap';

export type GetCompareStatsParams = {
  homeTeamId: string;
  awayTeamId: string;
  leagueId: string;
  seasonId?: string | number | null;
  filterMode: FilterMode;
  signal?: AbortSignal;
  client?: SupabaseClientType;
};

export type GetCompareStatsResult = {
  homeStats: TeamStats;
  awayStats: TeamStats;
};

type SupabaseSingle<T> = {
  data: T | null;
  error: { code?: string; message?: string } | null;
};

const SCOPE = 'Match.PreMatch.Compare';

const STAT_COLUMNS = [
  'avg_shots_for',
  'avg_shots_against',
  'avg_shots_on_target_for',
  'avg_shots_on_target_against',
  'avg_fouls_for',
  'avg_fouls_against',
  'avg_goals_for',
  'avg_goals_against',
  'avg_tackles_for',
  'avg_tackles_against',
  'avg_offsides_for',
  'avg_offsides_against',
  'avg_corners_for',
  'avg_corners_against',
  'avg_yellow_cards_for',
  'avg_yellow_cards_against',
  'avg_red_cards_for',
  'avg_red_cards_against',
  'avg_saves_for',
  'avg_saves_against',
  'avg_possession',
  'matches_played',
].join(',');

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

// Nome e ruolo: getCompareStats — servizio di fetching e normalizzazione statistiche squadra.
// Quando viene usato: invocato dal hook usePreMatchCompare tramite TanStack Query.
// Note tecniche: gestisce timeout, valida con Zod e mappa no-rows a default stats.
export async function getCompareStats(
  params: GetCompareStatsParams,
): Promise<GetCompareStatsResult> {
  const { homeTeamId, awayTeamId, leagueId, filterMode, signal } = params;
  const supabase = params.client ?? getSupabaseClient();

  if (!supabase) {
    logger.error(`${SCOPE}.Fetch.Error`, { reason: 'no-supabase-client', params });
    throw new Error(mc('error.unavailable', 'Servizio non disponibile'));
  }

  const { homeTable, awayTable } = getTableNames(filterMode);

  // Alcune tabelle non sono incluse nel tipo generato (es. tabelle derivate/dinamiche).
  // Per evitare TS2769 tenendo invariato il runtime, usiamo un cast locale.
  type CompareQuery = {
    select: (cols: string) => CompareQuery;
    eq: (col: string, value: number) => CompareQuery;
    abortSignal: (s: AbortSignal) => CompareQuery;
    maybeSingle: () => Promise<SupabaseSingle<unknown>>;
  };
  const fromUntyped = (table: string): CompareQuery =>
    (supabase as unknown as { from: (t: string) => CompareQuery }).from(table);

  const homeTeamIdNum = Number(homeTeamId);
  const awayTeamIdNum = Number(awayTeamId);
  const leagueIdNum = Number(leagueId);
  const seasonIdNum =
    params.seasonId !== null && params.seasonId !== undefined && params.seasonId !== ''
      ? Number(params.seasonId)
      : null;
  if (
    !Number.isFinite(homeTeamIdNum) ||
    !Number.isFinite(awayTeamIdNum) ||
    !Number.isFinite(leagueIdNum) ||
    (seasonIdNum !== null && !Number.isFinite(seasonIdNum))
  ) {
    logger.warn(`${SCOPE}.Fetch.Error`, {
      reason: 'invalid-ids',
      homeTeamId,
      awayTeamId,
      leagueId,
      seasonId: params.seasonId,
      filterMode,
    });
    return { homeStats: defaultTeamStats, awayStats: defaultTeamStats };
  }

  const abortController = new AbortController();
  const cleanupExternalAbort = bindExternalAbort(signal, abortController);
  const timeoutId = setTimeout(() => abortController.abort(), 10_000);

  try {
    const buildStatsQuery = (table: string, teamId: number) => {
      let query = fromUntyped(table)
        .select(STAT_COLUMNS)
        .eq('team_id', teamId)
        .eq('league_id', leagueIdNum);

      if (seasonIdNum !== null) {
        query = query.eq('season_id', seasonIdNum);
      }

      return query.abortSignal(abortController.signal).maybeSingle();
    };

    const [homeRes, awayRes]: [SupabaseSingle<unknown>, SupabaseSingle<unknown>] =
      await Promise.all([
        buildStatsQuery(homeTable, homeTeamIdNum),
        buildStatsQuery(awayTable, awayTeamIdNum),
      ]);

    const normalize = (res: SupabaseSingle<unknown>, role: 'home' | 'away'): TeamStats => {
      const { data, error } = res;

      if (error) {
        const mapped = mapSupabaseError(error);
        if (mapped.code === 'no-rows' || mapped.code === 'relation-missing') {
          logger.warn(`${SCOPE}.NoRows`, {
            role,
            table: role === 'home' ? homeTable : awayTable,
            filterMode,
          });
          return defaultTeamStats;
        }

        logger.error(`${SCOPE}.Fetch.Error`, {
          role,
          table: role === 'home' ? homeTable : awayTable,
          filterMode,
          code: error.code,
          message: error.message,
          mapped: mapped.code,
        });

        const genericError = mc(
          'error.generic',
          'Si è verificato un errore durante il caricamento delle statistiche',
        );
        throw new Error(error.message || genericError);
      }

      if (!data) {
        logger.warn(`${SCOPE}.EmptyData`, {
          role,
          table: role === 'home' ? homeTable : awayTable,
          filterMode,
        });
        return defaultTeamStats;
      }

      const parsed = TeamStatsSchema.safeParse(data);
      if (!parsed.success) {
        logger.warn(`${SCOPE}.ValidationFailed`, {
          role,
          message: parsed.error.message,
        });
        const sanitizedFallback = sanitizeTeamStats(data as Partial<TeamStats>);
        return sanitizedFallback ?? defaultTeamStats;
      }

      const sanitized = sanitizeTeamStats(parsed.data);
      return sanitized ?? defaultTeamStats;
    };

    const homeStats = normalize(homeRes, 'home');
    const awayStats = normalize(awayRes, 'away');

    track('Match.PreMatch.Compare.Fetch.Success', {
      filterMode,
      homeTable,
      awayTable,
      seasonId: seasonIdNum,
    });

    return { homeStats, awayStats };
  } catch (err: unknown) {
    const e = err as { name?: string; message?: string } | undefined;

    if (e?.name === 'AbortError') {
      logger.warn(`${SCOPE}.Timeout`, { filterMode, homeTable, awayTable });
      throw new Error(
        mc('error.timeout', 'Timeout nel caricamento delle statistiche. Riprova più tardi.'),
      );
    }

    const message = String(
      e?.message ??
        mc('error.generic', 'Si è verificato un errore durante il caricamento delle statistiche'),
    );

    track('Match.PreMatch.Compare.Fetch.Error', {
      message,
      filterMode,
    });

    logger.error(`${SCOPE}.Fetch.Error`, {
      filterMode,
      homeTable,
      awayTable,
      message,
    });

    throw new Error(message);
  } finally {
    clearTimeout(timeoutId);
    cleanupExternalAbort();
  }
}
