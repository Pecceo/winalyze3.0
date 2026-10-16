// File: src/modules/leagues/statistics/services/queries.ts
// Descrizione: Query verso Supabase per statistiche, con validazione Zod e mapping.
// Responsabilità: Recuperare liste di statistiche per categoria e adattarle al domain model.
// Utilizzo: Chiamato dagli hook del modulo.

import { track } from '@/core/analytics';
import { logger } from '@/core/logger/logger';
import { getSupabaseClient, type SupabaseClientType } from '@/core/supabase';
import { MINIMUM_PLAYED_MATCHES } from '@/shared/utils/minimumPlayedMatches';

import { CATEGORY_EXCLUDE_GK } from '../constants/excludeGK';
import { ls } from '../i18n/register';

import { mapRawRowToPlayerStat, type RawRow } from './adapters';
import {
  PlayerCategoryFieldSchema,
  PlayerStatisticsDatasetRpcRowsSchema,
  PlayerStatSchema,
  PlayerStatListSchema,
  TeamCrossAverageRpcRowsSchema,
  type PlayerStat,
  type CategoryField,
} from './schemas';

const SCOPE = 'leagues.statistics';
const GK_POSITION_ID = 24;
export const LEAGUE_STATISTICS_MIN_MATCHES = MINIMUM_PLAYED_MATCHES;
const CURRENT_TEAM_CANDIDATE_LIMIT = 40;
const MIN_MATCHES_EXEMPT_FIELDS = new Set<CategoryField>([
  'total_goals',
  'total_assists',
  'goal_assist_total',
]);
const GOAL_ASSIST_FIELD: CategoryField = 'goal_assist_total';

type RpcResponse = { data?: unknown; error?: unknown };
type RpcRequest<T> = PromiseLike<T> & {
  abortSignal?: (signal: AbortSignal) => RpcRequest<T>;
};
type SeasonIdInput = string | number | null | undefined;

export type StatisticsTeamMini = {
  id: string;
  logo: string | null;
  name: string;
};

export type LeaguePlayerStatisticsCategoryDataset = {
  list: PlayerStat[];
  minMatchesBlocked: boolean;
  sampleCount: number;
};

export type LeaguePlayerStatisticsDatasetResult = {
  categories: Partial<Record<CategoryField, LeaguePlayerStatisticsCategoryDataset>>;
  failedCategories: CategoryField[];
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
  season_id: string | null;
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
  season_id: string | null;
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

function toOptionalSeasonNumber(seasonId: SeasonIdInput): number | null {
  if (seasonId === undefined || seasonId === null || seasonId === '') return null;
  const parsed = Number(seasonId);
  return Number.isFinite(parsed) ? parsed : Number.NaN;
}

function isAbortError(error: unknown): boolean {
  return (
    error instanceof DOMException ||
    (error instanceof Error && error.name === 'AbortError') ||
    String(error).includes('AbortError')
  );
}

function makeAbortError() {
  const error = new Error('AbortError');
  (error as { name?: string }).name = 'AbortError';
  return error;
}

function withAbortSignal<T>(query: T, signal?: AbortSignal): T {
  if (!signal) return query;
  const maybeAbortable = query as T & { abortSignal?: (nextSignal: AbortSignal) => T };
  if (typeof maybeAbortable.abortSignal === 'function') {
    return maybeAbortable.abortSignal(signal);
  }
  return query;
}

function attachAbortSignal<T>(request: RpcRequest<T>, signal?: AbortSignal): RpcRequest<T> {
  if (signal && typeof request.abortSignal === 'function') {
    return request.abortSignal(signal);
  }
  return request;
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

function isGoalAssistField(field: CategoryField): boolean {
  return field === GOAL_ASSIST_FIELD;
}

function createEmptyPlayerStatisticsDataset(
  categories: readonly CategoryField[],
): LeaguePlayerStatisticsDatasetResult {
  return {
    categories: Object.fromEntries(
      categories.map((field) => [
        field,
        {
          list: [],
          minMatchesBlocked: false,
          sampleCount: 0,
        } satisfies LeaguePlayerStatisticsCategoryDataset,
      ]),
    ) as Partial<Record<CategoryField, LeaguePlayerStatisticsCategoryDataset>>,
    failedCategories: [],
  };
}

function normalizePlayerStatList(field: CategoryField, mapped: PlayerStat[]): PlayerStat[] {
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
      field,
      invalidCount,
    });
    logger.error(`[${SCOPE}] invalid player statistics rows discarded`, safe.error.flatten());
  }

  if (valid.length === 0) throw new Error('Invalid player statistics data');

  return valid;
}

export async function fetchTeamPerformanceByLeague(params: {
  leagueId: string;
  seasonId?: SeasonIdInput;
  signal?: AbortSignal;
  client?: SupabaseClientType;
}): Promise<StatisticsPerformanceTeamStats[]> {
  const { leagueId, seasonId, signal, client } = params;

  if (signal?.aborted) return [];

  const supabase = getClientOrThrow(client);
  const leagueIdNum = Number(leagueId);
  const seasonIdNum = toOptionalSeasonNumber(seasonId);

  if (!Number.isFinite(leagueIdNum) || Number.isNaN(seasonIdNum)) return [];

  try {
    let query = supabase
      .from('team_general_stats')
      .select(
        `
          team_id,
          league_id,
          season_id,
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
      .eq('league_id', leagueIdNum);
    if (seasonIdNum !== null) {
      query = query.eq('season_id', seasonIdNum);
    }
    query = withAbortSignal(query, signal);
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
          season_id:
            row.season_id !== undefined && row.season_id !== null ? String(row.season_id) : null,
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
  seasonId?: SeasonIdInput;
  signal?: AbortSignal;
  client?: SupabaseClientType;
}): Promise<StatisticsStanding[]> {
  const { leagueId, seasonId, signal, client } = params;

  if (signal?.aborted) return [];

  const supabase = getClientOrThrow(client);
  const leagueIdNum = Number(leagueId);
  const seasonIdNum = toOptionalSeasonNumber(seasonId);

  if (!Number.isFinite(leagueIdNum) || Number.isNaN(seasonIdNum)) return [];

  try {
    let query = supabase
      .from('standings')
      .select(
        `
          team_id,
          league_id,
          season_id,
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
      .eq('league_id', leagueIdNum);
    if (seasonIdNum !== null) {
      query = query.eq('season_id', seasonIdNum);
    }
    query = withAbortSignal(query, signal);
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
          season_id:
            row.season_id !== undefined && row.season_id !== null ? String(row.season_id) : null,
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

export async function fetchLeaguePlayerStatisticsDataset(params: {
  leagueId: string;
  seasonId?: SeasonIdInput;
  categories: CategoryField[];
  limit: number;
  minMatches?: number;
  currentTeamOnly?: boolean;
  signal?: AbortSignal;
  client?: SupabaseClientType;
}): Promise<LeaguePlayerStatisticsDatasetResult> {
  const {
    leagueId,
    seasonId,
    categories,
    limit,
    minMatches = LEAGUE_STATISTICS_MIN_MATCHES,
    currentTeamOnly = true,
    signal,
    client,
  } = params;
  const requestedCategories = Array.from(new Set(categories));
  const requestedCategorySet = new Set(requestedCategories);
  const emptyResult = createEmptyPlayerStatisticsDataset(requestedCategories);

  if (requestedCategories.length === 0) return emptyResult;

  const parsedCategories = PlayerCategoryFieldSchema.array().safeParse(requestedCategories);
  if (!parsedCategories.success) {
    logger.error(`[${SCOPE}.fetchLeaguePlayerStatisticsDataset] invalid categories`, {
      categories: requestedCategories,
    });
    return emptyResult;
  }

  if (signal?.aborted) {
    throw makeAbortError();
  }

  const supabase = getClientOrThrow(client);
  const leagueIdNum = Number(leagueId);
  const seasonIdNum = toOptionalSeasonNumber(seasonId);
  if (!Number.isFinite(leagueIdNum) || Number.isNaN(seasonIdNum)) return emptyResult;
  const rpcCategories = parsedCategories.data.filter((category) => !isGoalAssistField(category));

  try {
    const categoriesMap = emptyResult.categories;
    const seenCategories = new Set<CategoryField>();

    if (!currentTeamOnly) {
      await Promise.all(
        parsedCategories.data.map(async (category) => {
          try {
            const list = await fetchPlayerStatsByCategory({
              leagueId,
              seasonId,
              field: category,
              limit,
              excludeGK: CATEGORY_EXCLUDE_GK[category],
              minMatches,
              currentTeamOnly,
              ...(signal ? { signal } : {}),
              ...(client ? { client } : {}),
            });
            const minMatchesBlocked =
              list.length === 0 && shouldApplyMinimumMatches(category)
                ? await hasPlayerStatsBelowMinimumMatches({
                    leagueId,
                    seasonId,
                    field: category,
                    excludeGK: CATEGORY_EXCLUDE_GK[category],
                    minMatches,
                    currentTeamOnly,
                    ...(signal ? { signal } : {}),
                    ...(client ? { client } : {}),
                  })
                : false;

            categoriesMap[category] = {
              list,
              minMatchesBlocked,
              sampleCount: list.length,
            };
            seenCategories.add(category);
          } catch (err) {
            if (signal?.aborted || isAbortError(err)) throw makeAbortError();
            logger.error(`[${SCOPE}.fetchLeaguePlayerStatisticsDataset] direct category error`, {
              category,
              err,
            });
          }
        }),
      );
    } else if (rpcCategories.length > 0) {
      let request = supabase.rpc('get_league_player_statistics_dataset', {
        p_league_id: leagueIdNum,
        ...(seasonIdNum !== null ? { p_season_id: seasonIdNum } : {}),
        p_categories: rpcCategories,
        p_limit_count: Math.max(limit, 1),
        p_min_matches: Math.max(minMatches, 0),
      }) as RpcRequest<RpcResponse>;

      request = attachAbortSignal(request, signal);
      const { data, error } = await request;

      if (signal?.aborted) {
        throw makeAbortError();
      }

      if (error) {
        logger.error(`[${SCOPE}.fetchLeaguePlayerStatisticsDataset] rpc error`, error);
        throw error;
      }

      const safe = PlayerStatisticsDatasetRpcRowsSchema.safeParse(Array.isArray(data) ? data : []);
      if (!safe.success) {
        track('Leagues.Statistics.Dataset.SchemaDrift', {
          scope: SCOPE,
          requestedCategories: rpcCategories,
        });
        logger.error(
          `[${SCOPE}.fetchLeaguePlayerStatisticsDataset] invalid dataset payload`,
          safe.error.flatten(),
        );
        throw new Error('Invalid player statistics dataset');
      }

      safe.data.forEach((row) => {
        const category = row.category_key;
        if (!requestedCategorySet.has(category)) return;

        const current = categoriesMap[category] ?? {
          list: [],
          minMatchesBlocked: false,
          sampleCount: 0,
        };
        seenCategories.add(category);
        current.minMatchesBlocked ||= Boolean(row.min_matches_blocked);
        current.sampleCount = Math.max(current.sampleCount, row.category_sample_count ?? 0);

        if (row.player_id !== null && row.player_id !== undefined) {
          current.list.push(
            mapRawRowToPlayerStat(
              {
                player_id: row.player_id,
                team_id: row.team_id ?? null,
                [category]: row.stat_value ?? 0,
                players: {
                  id: row.player_id,
                  name: row.player_name ?? null,
                  image_path: row.player_photo_url ?? null,
                  country_id: row.country_id ?? null,
                  display_name: row.player_display_name ?? null,
                },
                teams: {
                  id: row.team_id ?? null,
                  name: row.team_name ?? null,
                  logo: row.team_logo_url ?? null,
                },
              },
              category,
              {
                unknownTeamLabel: ls('unknownTeam', 'Squadra Sconosciuta'),
              },
            ),
          );
        }

        categoriesMap[category] = current;
      });
    }

    if (requestedCategories.includes(GOAL_ASSIST_FIELD) && !seenCategories.has(GOAL_ASSIST_FIELD)) {
      try {
        const list = await fetchGoalAssistStatsByLeague({
          leagueId,
          seasonId,
          limit,
          currentTeamOnly,
          ...(signal ? { signal } : {}),
          ...(client ? { client } : {}),
        });
        categoriesMap[GOAL_ASSIST_FIELD] = {
          list,
          minMatchesBlocked: false,
          sampleCount: list.length,
        };
        seenCategories.add(GOAL_ASSIST_FIELD);
      } catch (err) {
        if (signal?.aborted || isAbortError(err)) throw makeAbortError();
        logger.error(`[${SCOPE}.fetchLeaguePlayerStatisticsDataset] goal+assist error`, err);
      }
    }

    requestedCategories.forEach((category) => {
      const current = categoriesMap[category] ?? {
        list: [],
        minMatchesBlocked: false,
        sampleCount: 0,
      };
      current.list = normalizePlayerStatList(category, current.list);
      categoriesMap[category] = current;
    });

    return {
      categories: categoriesMap,
      failedCategories: requestedCategories.filter((category) => !seenCategories.has(category)),
    };
  } catch (err) {
    if (signal?.aborted || isAbortError(err)) {
      throw makeAbortError();
    }
    logger.error(`[${SCOPE}.fetchLeaguePlayerStatisticsDataset] error`, err);
    throw err instanceof Error
      ? err
      : new Error('Impossibile caricare il dataset statistiche giocatori');
  }
}

export type TeamCrossAverage = {
  sampleMatches: number;
  teamId: string;
  teamLogo?: string;
  teamName?: string;
  value: number;
};

async function fetchGoalAssistStatsByLeague(params: {
  leagueId: string;
  seasonId?: SeasonIdInput;
  limit: number;
  currentTeamOnly?: boolean;
  signal?: AbortSignal;
  client?: SupabaseClientType;
}): Promise<PlayerStat[]> {
  const { leagueId, seasonId, limit, currentTeamOnly = true, signal, client } = params;

  if (signal?.aborted) {
    track('Leagues.Statistics.Fetch.Timeout', {
      scope: SCOPE,
      where: 'before-query',
      field: GOAL_ASSIST_FIELD,
    });
    throw new DOMException('Aborted', 'AbortError');
  }

  const supabase = getClientOrThrow(client);
  const leagueIdNum = Number(leagueId);
  const seasonIdNum = toOptionalSeasonNumber(seasonId);
  if (!Number.isFinite(leagueIdNum) || Number.isNaN(seasonIdNum)) return [];

  const select = `
    player_id,
    team_id,
    league_id,
    matches_played,
    total_goals,
    total_assists,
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
  `;
  const candidateLimit = Math.max(limit, CURRENT_TEAM_CANDIDATE_LIMIT);

  try {
    const fetchRows = async (orderField: 'total_goals' | 'total_assists') => {
      let query = supabase
        .from('player_general_stats')
        .select(select)
        .eq('league_id', leagueIdNum)
        .order(orderField, { ascending: false });
      if (seasonIdNum !== null) {
        query = query.eq('season_id', seasonIdNum);
      }
      query = withAbortSignal(query, signal);
      const { data, error } = await query.limit(candidateLimit);

      if (signal?.aborted) {
        track('Leagues.Statistics.Fetch.Timeout', {
          scope: SCOPE,
          where: 'after-query',
          field: GOAL_ASSIST_FIELD,
        });
        throw new DOMException('Aborted', 'AbortError');
      }

      if (error) {
        logger.error(`[${SCOPE}.fetchGoalAssistStatsByLeague] supabase error`, error);
        throw error;
      }

      return (data ?? []) as RawRow[];
    };

    const [goalRows, assistRows] = await Promise.all([
      fetchRows('total_goals'),
      fetchRows('total_assists'),
    ]);
    const uniqueRows = new Map<string, RawRow>();

    [...goalRows, ...assistRows].forEach((row) => {
      const playerId = row.player_id ?? row.players?.id ?? '';
      const teamId = row.team_id ?? row.teams?.id ?? '';
      const key = `${String(playerId)}:${String(teamId)}`;
      if (!playerId || uniqueRows.has(key)) return;
      uniqueRows.set(key, row);
    });

    const mapped = Array.from(uniqueRows.values())
      .filter((row) => !currentTeamOnly || isCurrentTeamRow(row))
      .map((row) => {
        const totalGoals = toSafeNumber(row.total_goals);
        const totalAssists = toSafeNumber(row.total_assists);
        const goalAssistTotal = totalGoals + totalAssists;
        return mapRawRowToPlayerStat(
          { ...row, [GOAL_ASSIST_FIELD]: goalAssistTotal },
          GOAL_ASSIST_FIELD,
          {
            unknownTeamLabel: ls('unknownTeam', 'Squadra Sconosciuta'),
          },
        );
      })
      .filter((row) => row.value > 0)
      .sort((a, b) => b.value - a.value || a.id.localeCompare(b.id))
      .slice(0, limit);

    return normalizePlayerStatList(GOAL_ASSIST_FIELD, mapped);
  } catch (err) {
    if (signal?.aborted || isAbortError(err)) {
      throw makeAbortError();
    }
    logger.error(`[${SCOPE}.fetchGoalAssistStatsByLeague] error`, err);
    throw err instanceof Error ? err : new Error('Impossibile caricare gol + assist');
  }
}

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
  seasonId?: SeasonIdInput;
  field: CategoryField;
  limit: number;
  excludeGK?: boolean;
  minMatches?: number;
  currentTeamOnly?: boolean;
  signal?: AbortSignal;
  client?: SupabaseClientType;
}): Promise<PlayerStat[]> {
  const {
    leagueId,
    seasonId,
    field,
    limit,
    excludeGK,
    minMatches = LEAGUE_STATISTICS_MIN_MATCHES,
    currentTeamOnly = true,
    signal,
    client,
  } = params;
  const parsedField = PlayerCategoryFieldSchema.safeParse(field);

  if (!parsedField.success) {
    return [];
  }

  const resolvedField = parsedField.data;

  if (isGoalAssistField(resolvedField)) {
    return fetchGoalAssistStatsByLeague({
      leagueId,
      seasonId,
      limit,
      currentTeamOnly,
      ...(signal ? { signal } : {}),
      ...(client ? { client } : {}),
    });
  }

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
  const seasonIdNum = toOptionalSeasonNumber(seasonId);
  if (!Number.isFinite(leagueIdNum) || Number.isNaN(seasonIdNum)) return [];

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

    if (seasonIdNum !== null) {
      query = query.eq('season_id', seasonIdNum);
    }

    if (shouldApplyMinimumMatches(resolvedField)) {
      query = query.gte('matches_played', Math.max(minMatches, 0));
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
    const currentTeamRows = currentTeamOnly ? rows.filter(isCurrentTeamRow) : rows;

    // Safety-net lato client (tieni questo: ti salva da edge-case/relazioni strane)
    const filteredRows = shouldExcludeGK
      ? currentTeamRows.filter((row) => Number(row.players?.position_id) !== GK_POSITION_ID)
      : currentTeamRows;

    const mapped = filteredRows.slice(0, limit).map((item) =>
      mapRawRowToPlayerStat(item, resolvedField, {
        unknownTeamLabel: ls('unknownTeam', 'Squadra Sconosciuta'),
      }),
    );

    return normalizePlayerStatList(resolvedField, mapped);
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
  seasonId?: SeasonIdInput;
  field: CategoryField;
  excludeGK?: boolean;
  minMatches?: number;
  currentTeamOnly?: boolean;
  signal?: AbortSignal;
  client?: SupabaseClientType;
}): Promise<boolean> {
  const {
    leagueId,
    seasonId,
    field,
    excludeGK,
    minMatches = LEAGUE_STATISTICS_MIN_MATCHES,
    currentTeamOnly = true,
    signal,
    client,
  } = params;

  if (!shouldApplyMinimumMatches(field) || signal?.aborted) return false;

  const shouldExcludeGK = excludeGK ?? field === 'minutes_played_avg';
  const supabase = getClientOrThrow(client);
  const leagueIdNum = Number(leagueId);
  const seasonIdNum = toOptionalSeasonNumber(seasonId);

  if (!Number.isFinite(leagueIdNum) || Number.isNaN(seasonIdNum)) return false;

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
      .lt('matches_played', Math.max(minMatches, 0))
      .order(field, { ascending: false });

    if (seasonIdNum !== null) {
      query = query.eq('season_id', seasonIdNum);
    }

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
    const currentTeamRows = currentTeamOnly ? rows.filter(isCurrentTeamRow) : rows;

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
  seasonId?: SeasonIdInput;
  signal?: AbortSignal;
  client?: SupabaseClientType;
}): Promise<TeamCrossAverage[]> {
  const { leagueId, seasonId, signal, client } = params;

  if (signal?.aborted) return [];

  const supabase = getClientOrThrow(client);
  const leagueIdNum = Number(leagueId);
  const seasonIdNum = toOptionalSeasonNumber(seasonId);

  if (!Number.isFinite(leagueIdNum) || Number.isNaN(seasonIdNum)) return [];

  try {
    let request = supabase.rpc('get_league_team_cross_averages', {
      p_league_id: leagueIdNum,
      ...(seasonIdNum !== null ? { p_season_id: seasonIdNum } : {}),
    }) as RpcRequest<RpcResponse>;

    request = attachAbortSignal(request, signal);
    const { data, error } = await request;

    if (signal?.aborted) return [];

    if (error) {
      logger.error(`[${SCOPE}.fetchTeamCrossAveragesByLeague] rpc error`, error);
      throw error;
    }

    const safe = TeamCrossAverageRpcRowsSchema.safeParse(Array.isArray(data) ? data : []);
    if (!safe.success) {
      track('Leagues.Statistics.TeamCross.SchemaDrift', {
        scope: SCOPE,
        leagueId: leagueIdNum,
        seasonId: seasonIdNum,
      });
      logger.error(
        `[${SCOPE}.fetchTeamCrossAveragesByLeague] invalid team cross averages payload`,
        safe.error.flatten(),
      );
      throw new Error('Invalid team cross averages dataset');
    }

    return safe.data
      .map((row) => ({
        teamId: String(row.team_id),
        sampleMatches: row.sample_matches,
        ...(row.team_logo_url ? { teamLogo: row.team_logo_url } : {}),
        ...(row.team_name ? { teamName: row.team_name } : {}),
        value: row.crosses_avg,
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
