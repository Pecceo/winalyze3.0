// File: src/modules/leagues/statistics/services/queries.ts
// Descrizione: Query verso Supabase per statistiche, con validazione Zod e mapping.
// Responsabilità: Recuperare liste di statistiche per categoria e adattarle al domain model.
// Utilizzo: Chiamato dagli hook del modulo.

import { track } from '@/core/analytics';
import { logger } from '@/core/logger/logger';
import { getSupabaseClient, type SupabaseClientType } from '@/core/supabase';

import { ls } from '../i18n/register';

import { mapRawRowToPlayerStat, type RawRow } from './adapters';
import {
  PlayerCategoryFieldSchema,
  PlayerStatSchema,
  PlayerStatListSchema,
  type PlayerStat,
  type CategoryField,
} from './schemas';

const SCOPE = 'leagues.statistics';
const GK_POSITION_ID = 24;
export const LEAGUE_STATISTICS_MIN_MATCHES = 5;
const CURRENT_TEAM_CANDIDATE_LIMIT = 40;
const MIN_MATCHES_EXEMPT_FIELDS = new Set<CategoryField>(['total_goals', 'total_assists']);
const FINAL_STATUSES = ['FT', 'AET', 'PEN'] as const;

export type StatisticsTeamMini = {
  id: string;
  logo: string | null;
  name: string;
};

export type StatisticsPerformanceTeamStats = {
  avg_corners_for: number;
  avg_fouls_for: number;
  avg_red_cards_for: number;
  avg_shots_for: number;
  avg_shots_on_target_for: number;
  avg_tackles_for: number;
  avg_yellow_cards_for: number;
  league_id: string;
  team: StatisticsTeamMini | null;
  team_id: string;
};

export type StatisticsStanding = {
  draw: number;
  form: string | null;
  goalDifference: number;
  goals_against: number;
  goals_for: number;
  league_id: string;
  lost: number;
  played: number;
  points: number;
  team: StatisticsTeamMini | null;
  team_id: string;
  won: number;
};

function getClientOrThrow(client?: SupabaseClientType) {
  const resolved = client ?? getSupabaseClient();
  if (!resolved) {
    const message = `[${SCOPE}] Supabase client non inizializzato`;
    logger.error(message);
    throw new Error(message);
  }
  return resolved;
}

function toFiniteNumber(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function isAbortError(error: unknown): boolean {
  return (
    error instanceof DOMException ||
    (error instanceof Error && error.name === 'AbortError') ||
    String(error).includes('AbortError')
  );
}

function withAbortSignal<T>(query: T, signal?: AbortSignal): T {
  if (!signal) return query;
  const maybeAbortable = query as T & { abortSignal?: (nextSignal: AbortSignal) => T };
  if (typeof maybeAbortable.abortSignal === 'function') {
    return maybeAbortable.abortSignal(signal);
  }
  return query;
}

function isCurrentTeamRow(row: RawRow): boolean {
  const statsTeamId = toFiniteNumber(row.team_id);
  const currentTeamId = toFiniteNumber(row.players?.team_id);

  // Se il provider non espone il team corrente, non scartiamo il record.
  if (statsTeamId === null || currentTeamId === null) return true;

  return statsTeamId === currentTeamId;
}

export function shouldApplyMinimumMatches(field: CategoryField): boolean {
  return !MIN_MATCHES_EXEMPT_FIELDS.has(field);
}

function normalizeTeamJoin(team: unknown): StatisticsTeamMini | null {
  if (!team || typeof team !== 'object') return null;

  const candidate = team as {
    id?: string | number | null;
    logo?: string | null;
    name?: string | null;
  };
  const id = candidate.id !== null && candidate.id !== undefined ? String(candidate.id) : '';
  const name = candidate.name?.trim() ?? '';

  if (!id || !name) return null;

  return {
    id,
    logo: candidate.logo?.trim() || null,
    name,
  };
}

function toSafeNumber(value: unknown): number {
  return toFiniteNumber(value) ?? 0;
}

export async function fetchTeamPerformanceByLeague(params: {
  leagueId: string;
  signal?: AbortSignal;
  client?: SupabaseClientType;
}): Promise<StatisticsPerformanceTeamStats[]> {
  const { leagueId, signal, client } = params;

  if (signal?.aborted) return [];

  const supabase = getClientOrThrow(client);
  const leagueIdNum = Number(leagueId);

  if (!Number.isFinite(leagueIdNum)) return [];

  try {
    const query = withAbortSignal(
      supabase
        .from('team_general_stats')
        .select(
          `
          team_id,
          league_id,
          avg_shots_for,
          avg_shots_on_target_for,
          avg_corners_for,
          avg_tackles_for,
          avg_fouls_for,
          avg_yellow_cards_for,
          avg_red_cards_for,
          team:teams(id, name, logo)
        `,
        )
        .eq('league_id', leagueIdNum),
      signal,
    );
    const { data, error } = await query;

    if (signal?.aborted) return [];

    if (error) {
      logger.error(`[${SCOPE}.fetchTeamPerformanceByLeague] supabase error`, error);
      throw error;
    }

    return ((data ?? []) as Array<Record<string, unknown>>)
      .map((row) => {
        const teamId = row.team_id !== undefined && row.team_id !== null ? String(row.team_id) : '';
        const normalizedTeam = normalizeTeamJoin(row.team);

        if (!teamId) return null;

        return {
          avg_corners_for: toSafeNumber(row.avg_corners_for),
          avg_fouls_for: toSafeNumber(row.avg_fouls_for),
          avg_red_cards_for: toSafeNumber(row.avg_red_cards_for),
          avg_shots_for: toSafeNumber(row.avg_shots_for),
          avg_shots_on_target_for: toSafeNumber(row.avg_shots_on_target_for),
          avg_tackles_for: toSafeNumber(row.avg_tackles_for),
          avg_yellow_cards_for: toSafeNumber(row.avg_yellow_cards_for),
          league_id:
            row.league_id !== undefined && row.league_id !== null
              ? String(row.league_id)
              : String(leagueIdNum),
          team: normalizedTeam,
          team_id: teamId,
        } satisfies StatisticsPerformanceTeamStats;
      })
      .filter((row): row is StatisticsPerformanceTeamStats => row !== null);
  } catch (err) {
    if (signal?.aborted || isAbortError(err)) return [];
    logger.error(`[${SCOPE}.fetchTeamPerformanceByLeague] error`, err);
    throw err instanceof Error
      ? err
      : new Error('Impossibile caricare le performance delle squadre');
  }
}

export async function fetchStandingsByLeague(params: {
  leagueId: string;
  signal?: AbortSignal;
  client?: SupabaseClientType;
}): Promise<StatisticsStanding[]> {
  const { leagueId, signal, client } = params;

  if (signal?.aborted) return [];

  const supabase = getClientOrThrow(client);
  const leagueIdNum = Number(leagueId);

  if (!Number.isFinite(leagueIdNum)) return [];

  try {
    const query = withAbortSignal(
      supabase
        .from('standings')
        .select(
          `
          team_id,
          league_id,
          points,
          played,
          won,
          draw,
          lost,
          goals_for,
          goals_against,
          form,
          team:teams(id, name, logo)
        `,
        )
        .eq('league_id', leagueIdNum),
      signal,
    );
    const { data, error } = await query;

    if (signal?.aborted) return [];

    if (error) {
      logger.error(`[${SCOPE}.fetchStandingsByLeague] supabase error`, error);
      throw error;
    }

    return ((data ?? []) as Array<Record<string, unknown>>)
      .map((row) => {
        const teamId = row.team_id !== undefined && row.team_id !== null ? String(row.team_id) : '';
        const goalsFor = toSafeNumber(row.goals_for);
        const goalsAgainst = toSafeNumber(row.goals_against);

        if (!teamId) return null;

        return {
          draw: toSafeNumber(row.draw),
          form: typeof row.form === 'string' ? row.form : null,
          goalDifference: goalsFor - goalsAgainst,
          goals_against: goalsAgainst,
          goals_for: goalsFor,
          league_id:
            row.league_id !== undefined && row.league_id !== null
              ? String(row.league_id)
              : String(leagueIdNum),
          lost: toSafeNumber(row.lost),
          played: toSafeNumber(row.played),
          points: toSafeNumber(row.points),
          team: normalizeTeamJoin(row.team),
          team_id: teamId,
          won: toSafeNumber(row.won),
        } satisfies StatisticsStanding;
      })
      .filter((row): row is StatisticsStanding => row !== null);
  } catch (err) {
    if (signal?.aborted || isAbortError(err)) return [];
    logger.error(`[${SCOPE}.fetchStandingsByLeague] error`, err);
    throw err instanceof Error ? err : new Error('Impossibile caricare la classifica');
  }
}

export type TeamCrossAverage = {
  sampleMatches: number;
  teamId: string;
  value: number;
};

type RawFixtureCrossRow = {
  away_team_id?: number | string | null;
  home_team_id?: number | string | null;
  id?: number | string | null;
};

type RawMatchCrossRow = {
  fixture_id?: number | string | null;
  total_crosses_away?: number | string | null;
  total_crosses_home?: number | string | null;
};

/**
 * Restituisce i top player per una certa categoria statistica in una lega.
 *
 * - Legge direttamente da `player_general_stats` filtrando per `league_id`.
 * - Join:
 *    - players!inner(...) → dati giocatore
 *    - teams!inner(...)   → dati squadra
 * - `excludeGK` esclude i portieri (position_id = 24).
 * - Per regola di dominio: nella categoria `minutes` i portieri NON devono comparire.
 */
export async function fetchPlayerStatsByCategory(params: {
  leagueId: string;
  field: CategoryField;
  limit: number;
  excludeGK?: boolean;
  signal?: AbortSignal;
  client?: SupabaseClientType;
}): Promise<PlayerStat[]> {
  const { leagueId, field, limit, excludeGK, signal, client } = params;
  const parsedField = PlayerCategoryFieldSchema.safeParse(field);

  if (!parsedField.success) {
    return [];
  }

  const resolvedField = parsedField.data;

  // Regola automatica: per "minutes" escludi sempre i portieri
  const shouldExcludeGK = excludeGK ?? resolvedField === 'minutes_played_avg';

  if (signal?.aborted) {
    track('Leagues.Statistics.Fetch.Timeout', {
      scope: SCOPE,
      where: 'before-query',
      field: resolvedField,
    });
    throw new DOMException('Aborted', 'AbortError');
  }

  const supabase = getClientOrThrow(client);

  const leagueIdNum = Number(leagueId);
  if (!Number.isFinite(leagueIdNum)) return [];

  try {
    let query = supabase
      .from('player_general_stats')
      .select(
        `
        player_id,
        team_id,
        league_id,
        matches_played,
        ${resolvedField},
        players:players!inner(
          id,
          name,
          image_path,
          position_id,
          country_id,
          display_name,
          team_id
        ),
        teams:teams!inner(
          id,
          name,
          logo
        )
      `,
      )
      .eq('league_id', leagueIdNum)
      .not(resolvedField, 'is', null)
      .order(resolvedField, { ascending: false });

    if (shouldApplyMinimumMatches(resolvedField)) {
      query = query.gte('matches_played', LEAGUE_STATISTICS_MIN_MATCHES);
    }

    // Filtro DB (ora funziona davvero perché players è inner)
    if (shouldExcludeGK) {
      // In supabase-js v2 questo è generalmente affidabile:
      query = query.neq('players.position_id', GK_POSITION_ID);
      // Se nella tua versione non filtra, alternativa super-compatibile:
      // query = query.neq('position_id', GK_POSITION_ID, { foreignTable: 'players' });
    }

    // Manteniamo una finestra ridotta per evitare timeout del provider sul cold load.
    const { data, error } = await query.limit(Math.max(limit, CURRENT_TEAM_CANDIDATE_LIMIT));

    if (signal?.aborted) {
      track('Leagues.Statistics.Fetch.Timeout', {
        scope: SCOPE,
        where: 'after-query',
        field: resolvedField,
      });
      throw new DOMException('Aborted', 'AbortError');
    }

    if (error) {
      logger.error(`[${SCOPE}.fetchPlayerStatsByCategory] supabase error`, error);
      throw error;
    }

    const rows = (data ?? []) as RawRow[];
    const currentTeamRows = rows.filter(isCurrentTeamRow);

    // Safety-net lato client (tieni questo: ti salva da edge-case/relazioni strane)
    const filteredRows = shouldExcludeGK
      ? currentTeamRows.filter((row) => Number(row.players?.position_id) !== GK_POSITION_ID)
      : currentTeamRows;

    const mapped = filteredRows.slice(0, limit).map((item) =>
      mapRawRowToPlayerStat(item, resolvedField, {
        unknownTeamLabel: ls('unknownTeam', 'Squadra Sconosciuta'),
      }),
    );

    const safe = PlayerStatListSchema.safeParse(mapped);
    if (safe.success) return mapped;

    const valid: PlayerStat[] = [];
    let invalidCount = 0;

    mapped.forEach((item) => {
      const parsed = PlayerStatSchema.safeParse(item);
      if (parsed.success) valid.push(parsed.data);
      else invalidCount += 1;
    });

    if (invalidCount > 0) {
      track('Leagues.Statistics.Data.InvalidRow', {
        scope: SCOPE,
        field: resolvedField,
        invalidCount,
      });
      logger.error(
        `[${SCOPE}.fetchPlayerStatsByCategory] invalid rows discarded`,
        safe.error.flatten(),
      );
    }

    if (valid.length === 0) throw new Error('Invalid player statistics data');

    return valid;
  } catch (err) {
    if (signal?.aborted || isAbortError(err)) {
      return [];
    }
    logger.error(`[${SCOPE}.fetchPlayerStatsByCategory] error`, err);
    throw err instanceof Error ? err : new Error('Impossibile caricare le statistiche giocatori');
  }
}

export async function hasPlayerStatsBelowMinimumMatches(params: {
  leagueId: string;
  field: CategoryField;
  excludeGK?: boolean;
  signal?: AbortSignal;
  client?: SupabaseClientType;
}): Promise<boolean> {
  const { leagueId, field, excludeGK, signal, client } = params;

  if (!shouldApplyMinimumMatches(field) || signal?.aborted) return false;

  const shouldExcludeGK = excludeGK ?? field === 'minutes_played_avg';
  const supabase = getClientOrThrow(client);
  const leagueIdNum = Number(leagueId);

  if (!Number.isFinite(leagueIdNum)) return false;

  try {
    let query = supabase
      .from('player_general_stats')
      .select(
        `
        player_id,
        team_id,
        matches_played,
        players:players!inner(
          id,
          position_id,
          team_id
        )
      `,
      )
      .eq('league_id', leagueIdNum)
      .not(field, 'is', null)
      .lt('matches_played', LEAGUE_STATISTICS_MIN_MATCHES)
      .order(field, { ascending: false });

    if (shouldExcludeGK) {
      query = query.neq('players.position_id', GK_POSITION_ID);
    }

    const { data, error } = await query.limit(CURRENT_TEAM_CANDIDATE_LIMIT);

    if (signal?.aborted) return false;

    if (error) {
      logger.error(`[${SCOPE}.hasPlayerStatsBelowMinimumMatches] supabase error`, error);
      throw error;
    }

    const rows = (data ?? []) as RawRow[];
    const currentTeamRows = rows.filter(isCurrentTeamRow);

    if (!shouldExcludeGK) return currentTeamRows.length > 0;

    return currentTeamRows.some((row) => Number(row.players?.position_id) !== GK_POSITION_ID);
  } catch (err) {
    if (signal?.aborted || isAbortError(err)) {
      return false;
    }
    logger.error(`[${SCOPE}.hasPlayerStatsBelowMinimumMatches] error`, err);
    throw err instanceof Error ? err : new Error('Impossibile verificare il campione minimo');
  }
}

export async function fetchTeamCrossAveragesByLeague(params: {
  leagueId: string;
  signal?: AbortSignal;
  client?: SupabaseClientType;
}): Promise<TeamCrossAverage[]> {
  const { leagueId, signal, client } = params;

  if (signal?.aborted) return [];

  const supabase = getClientOrThrow(client);
  const leagueIdNum = Number(leagueId);

  if (!Number.isFinite(leagueIdNum)) return [];

  try {
    const fixturesQuery = withAbortSignal(
      supabase
        .from('fixtures')
        .select('id, home_team_id, away_team_id')
        .eq('league_id', leagueIdNum)
        .in('status', Array.from(FINAL_STATUSES)),
      signal,
    );
    const { data: fixtureData, error: fixtureError } = await fixturesQuery;

    if (signal?.aborted) return [];

    if (fixtureError) {
      logger.error(`[${SCOPE}.fetchTeamCrossAveragesByLeague] fixtures error`, fixtureError);
      throw fixtureError;
    }

    const fixtures = (fixtureData ?? []) as RawFixtureCrossRow[];
    const fixtureRows = fixtures
      .map((row) => ({
        fixtureId: toFiniteNumber(row.id),
        homeTeamId: toFiniteNumber(row.home_team_id),
        awayTeamId: toFiniteNumber(row.away_team_id),
      }))
      .filter(
        (row): row is { fixtureId: number; homeTeamId: number; awayTeamId: number } =>
          row.fixtureId !== null && row.homeTeamId !== null && row.awayTeamId !== null,
      );

    if (fixtureRows.length === 0) return [];

    const fixtureIds = fixtureRows.map((row) => row.fixtureId);
    const fixtureById = new Map(
      fixtureRows.map((row) => [
        row.fixtureId,
        { awayTeamId: row.awayTeamId, homeTeamId: row.homeTeamId },
      ]),
    );

    const statsQuery = withAbortSignal(
      supabase
        .from('match_statistics')
        .select('fixture_id, total_crosses_home, total_crosses_away')
        .in('fixture_id', fixtureIds),
      signal,
    );
    const { data: statsData, error: statsError } = await statsQuery;

    if (signal?.aborted) return [];

    if (statsError) {
      logger.error(`[${SCOPE}.fetchTeamCrossAveragesByLeague] match stats error`, statsError);
      throw statsError;
    }

    const totals = new Map<number, { sampleMatches: number; sum: number }>();
    const rows = (statsData ?? []) as RawMatchCrossRow[];

    rows.forEach((row) => {
      const fixtureId = toFiniteNumber(row.fixture_id);
      if (fixtureId === null) return;

      const teams = fixtureById.get(fixtureId);
      if (!teams) return;

      const homeCrosses = toFiniteNumber(row.total_crosses_home);
      const awayCrosses = toFiniteNumber(row.total_crosses_away);

      if (homeCrosses !== null) {
        const current = totals.get(teams.homeTeamId) ?? { sampleMatches: 0, sum: 0 };
        current.sum += homeCrosses;
        current.sampleMatches += 1;
        totals.set(teams.homeTeamId, current);
      }

      if (awayCrosses !== null) {
        const current = totals.get(teams.awayTeamId) ?? { sampleMatches: 0, sum: 0 };
        current.sum += awayCrosses;
        current.sampleMatches += 1;
        totals.set(teams.awayTeamId, current);
      }
    });

    return Array.from(totals.entries())
      .filter(([, total]) => total.sampleMatches > 0)
      .map(([teamId, total]) => ({
        teamId: String(teamId),
        sampleMatches: total.sampleMatches,
        value: total.sum / total.sampleMatches,
      }))
      .sort((a, b) => b.value - a.value);
  } catch (err) {
    if (signal?.aborted || isAbortError(err)) {
      return [];
    }
    logger.error(`[${SCOPE}.fetchTeamCrossAveragesByLeague] error`, err);
    throw err instanceof Error ? err : new Error('Impossibile caricare i cross delle squadre');
  }
}
