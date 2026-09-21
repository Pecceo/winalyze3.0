import { logger } from '@/core/logger/logger';
import { getSupabaseClient, type SupabaseClientType } from '@/core/supabase';
import {
  getCompetitionLeagueIds,
  type TeamCompetitionScope,
} from '@/modules/team/common/competitionScope';

import type { FixtureRow, InsightItem, PerformanceHighlight, PlayerLeader } from '../types';

import {
  InsightListSchema,
  TeamOverviewRpcRowsSchema,
  type TeamOverviewInsightFactRpcItem,
  type TeamOverviewLeaderRpcItem,
  type TeamOverviewPerformanceFactRpcItem,
} from './schemas';
import {
  buildInsightMessage,
  getInsightContextLabel,
  getInsightStatConfigs,
  getInsightWindowLabel,
  getPerformanceFields,
  resolveInsightVerb,
} from './teamOverviewFacts';

const SCOPE = 'Team.Overview.ReadModel';
const DEFAULT_RECENT_MATCH_LIMIT = 5;

type RpcResponse = {
  data: unknown;
  error: unknown;
};

type RpcRequest<T> = PromiseLike<T> & {
  abortSignal?: (signal: AbortSignal) => RpcRequest<T>;
};

export type TeamOverviewData = {
  recentMatches: FixtureRow[];
  performanceHighlights: PerformanceHighlight[];
  leaders: PlayerLeader[];
  insights: InsightItem[];
  usedSeasonFallback: boolean;
};

const EMPTY_TEAM_OVERVIEW: TeamOverviewData = {
  recentMatches: [],
  performanceHighlights: [],
  leaders: [],
  insights: [],
  usedSeasonFallback: false,
};

function getClientOrThrow(client?: SupabaseClientType) {
  const resolved = client ?? getSupabaseClient();
  if (!resolved) {
    const message = `${SCOPE}: Supabase client non inizializzato`;
    logger.error(message);
    throw new Error(message);
  }
  return resolved;
}

function attachAbortSignal<T>(request: RpcRequest<T>, signal?: AbortSignal) {
  if (signal && typeof request.abortSignal === 'function') {
    return request.abortSignal(signal);
  }

  return request;
}

function isAbortError(error: unknown) {
  return (
    error instanceof DOMException ||
    (error instanceof Error && error.name === 'AbortError') ||
    String(error).includes('AbortError')
  );
}

function toPositiveInteger(value: unknown) {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
}

function buildTeamOverviewRpcArgs(params: {
  teamId: number;
  competitionScope?: TeamCompetitionScope | undefined;
  recentMatchLimit?: number | undefined;
}) {
  const { teamId, competitionScope, recentMatchLimit = DEFAULT_RECENT_MATCH_LIMIT } = params;
  const singlePair = competitionScope?.mode === 'single' ? competitionScope.pairs[0] : null;
  const leagueIds = getCompetitionLeagueIds(competitionScope).filter(
    (value) => Number.isInteger(value) && value > 0,
  );

  const pLeagueIds =
    competitionScope?.mode === 'all' && leagueIds.length > 0 ? leagueIds : undefined;
  const pSingleLeagueId = toPositiveInteger(singlePair?.leagueId);
  const pSingleSeasonId = toPositiveInteger(singlePair?.seasonId);

  // Sotto exactOptionalPropertyTypes le chiavi opzionali vanno omesse, non impostate a undefined.
  const args: {
    p_team_id: number;
    p_scope_mode: string;
    p_recent_match_limit: number;
    p_league_ids?: number[];
    p_single_league_id?: number;
    p_single_season_id?: number;
  } = {
    p_team_id: teamId,
    p_scope_mode: competitionScope?.mode ?? 'all',
    p_recent_match_limit: toPositiveInteger(recentMatchLimit) ?? DEFAULT_RECENT_MATCH_LIMIT,
  };

  if (pLeagueIds !== undefined) args.p_league_ids = pLeagueIds;
  if (typeof pSingleLeagueId === 'number') args.p_single_league_id = pSingleLeagueId;
  if (typeof pSingleSeasonId === 'number') args.p_single_season_id = pSingleSeasonId;

  return args;
}

function mapPerformanceHighlights(
  facts: TeamOverviewPerformanceFactRpcItem[],
): PerformanceHighlight[] {
  const orderedFields = getPerformanceFields();
  const fieldMap = new Map(orderedFields.map((field) => [field.key, field]));
  const orderMap = new Map(orderedFields.map((field, index) => [field.key, index]));
  const items: PerformanceHighlight[] = [];

  facts.forEach((fact) => {
    const field = fieldMap.get(fact.key);
    if (!field) return;

    items.push({
      key: field.key,
      label: field.label,
      position: fact.position,
      total: fact.total,
      value: fact.value,
      direction: fact.direction,
      format: field.format,
    });
  });

  return items.sort((a, b) => (orderMap.get(a.key) ?? 0) - (orderMap.get(b.key) ?? 0));
}

function mapLeaders(rows: TeamOverviewLeaderRpcItem[]): PlayerLeader[] {
  return rows
    .map((row) => ({
      id: row.id,
      name: row.name ?? row.display_name ?? 'N/D',
      displayName: row.display_name ?? null,
      photo: row.photo ?? null,
      metric: row.metric,
      value: row.value,
      matchesPlayed: row.matches_played,
    }))
    .filter((leader) => leader.id.length > 0);
}

function mapInsights(facts: TeamOverviewInsightFactRpcItem[], teamName?: string): InsightItem[] {
  const statConfigs = getInsightStatConfigs();
  const statMap = new Map(statConfigs.map((config) => [config.key, config]));
  const statOrder = new Map(statConfigs.map((config, index) => [config.key, index]));
  const contextOrder = new Map([
    ['general', 0],
    ['home', 1],
    ['away', 2],
  ]);
  const periodOrder = new Map([
    ['last10', 0],
    ['last5', 1],
  ]);

  const items = facts
    .slice()
    .sort((a, b) => {
      const byContext =
        (contextOrder.get(String(a.context)) ?? 0) - (contextOrder.get(String(b.context)) ?? 0);
      if (byContext !== 0) return byContext;

      const byStat = (statOrder.get(a.key) ?? 0) - (statOrder.get(b.key) ?? 0);
      if (byStat !== 0) return byStat;

      return (periodOrder.get(a.period) ?? 0) - (periodOrder.get(b.period) ?? 0);
    })
    .flatMap((fact) => {
      const config = statMap.get(fact.key);
      if (!config) return [];

      const contextLabel = getInsightContextLabel(fact.context);
      return [
        {
          message: buildInsightMessage({
            teamName,
            verb: resolveInsightVerb(config, fact.type),
            contextLabel,
            windowLabel: getInsightWindowLabel(fact.period),
            sample: fact.sample,
            season: fact.season,
          }),
          type: fact.type,
          polarity: fact.polarity,
          period: fact.period,
          context: contextLabel,
        } satisfies InsightItem,
      ];
    });

  const parsed = InsightListSchema.safeParse(items);
  if (!parsed.success) {
    logger.warn(`${SCOPE}.Insights.Invalid`, parsed.error.flatten());
    throw new Error(`${SCOPE}.Insights.Invalid`);
  }

  return parsed.data;
}

async function fetchTeamOverviewData(params: {
  teamId: number;
  competitionScope?: TeamCompetitionScope | undefined;
  recentMatchLimit?: number | undefined;
  signal?: AbortSignal | undefined;
  client: SupabaseClientType;
}) {
  const { teamId, competitionScope, recentMatchLimit, signal, client } = params;
  if (signal?.aborted) return null;

  let request = client.rpc(
    'get_team_overview',
    buildTeamOverviewRpcArgs({
      teamId,
      competitionScope,
      recentMatchLimit,
    }),
  ) as RpcRequest<RpcResponse>;

  request = attachAbortSignal(request, signal);
  const { data, error } = await request;

  if (signal?.aborted) return null;

  if (error) {
    logger.error(`${SCOPE}.Rpc.Error`, error);
    throw error instanceof Error ? error : new Error(`${SCOPE}.Rpc.Error`);
  }

  const parsedRows = TeamOverviewRpcRowsSchema.safeParse(Array.isArray(data) ? data : []);
  if (!parsedRows.success) {
    logger.warn(`${SCOPE}.Rpc.Invalid`, parsedRows.error.flatten());
    throw new Error(`${SCOPE}.Rpc.Invalid`);
  }

  return parsedRows.data[0] ?? null;
}

export async function getTeamOverview(params: {
  teamId: string | number;
  teamName?: string | undefined;
  competitionScope?: TeamCompetitionScope | undefined;
  recentMatchLimit?: number | undefined;
  signal?: AbortSignal | undefined;
  client?: SupabaseClientType | undefined;
}): Promise<TeamOverviewData> {
  const {
    teamId,
    teamName,
    competitionScope,
    recentMatchLimit = DEFAULT_RECENT_MATCH_LIMIT,
    signal,
    client,
  } = params;

  try {
    if (teamId === null || teamId === undefined || teamId === '') {
      logger.info(`${SCOPE}.Skipped.MissingTeamId`);
      return EMPTY_TEAM_OVERVIEW;
    }

    const teamIdNum = toPositiveInteger(teamId);
    if (!teamIdNum) {
      logger.info(`${SCOPE}.Skipped.InvalidTeamId`, { teamId: String(teamId) });
      return EMPTY_TEAM_OVERVIEW;
    }

    const row = await fetchTeamOverviewData({
      teamId: teamIdNum,
      competitionScope,
      recentMatchLimit,
      client: getClientOrThrow(client),
      ...(signal ? { signal } : {}),
    });

    if (!row) {
      return EMPTY_TEAM_OVERVIEW;
    }

    return {
      recentMatches: row.recent_matches,
      performanceHighlights: mapPerformanceHighlights(row.performance_highlights),
      leaders: mapLeaders(row.leaders),
      insights: mapInsights(row.insight_facts, teamName),
      usedSeasonFallback: row.used_season_fallback,
    };
  } catch (error) {
    if (signal?.aborted || isAbortError(error)) {
      return EMPTY_TEAM_OVERVIEW;
    }

    logger.error(`${SCOPE}.Error`, error);
    throw error instanceof Error ? error : new Error('Impossibile caricare la panoramica squadra');
  }
}
