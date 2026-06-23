// File: src/modules/player/statistics/hooks/usePlayerStatHighlights.ts
// Descrizione: Hook per evidenziare le statistiche top20 del giocatore nella lega.
// Responsabilità: Calcolare quali campi rientrano nella top20 e fornire set di highlight.

import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';

import { logger } from '@/core/logger/logger';
import { getSupabaseClient, mapSupabaseError, type SupabaseClientType } from '@/core/supabase';
import type { PlayerCompetitionScope } from '@/modules/player/common/competitionScope';

import { buildRankFields } from '../constants/statsConfig';
import { PlayerStatHighlightRankFactsSchema, type FilterKey } from '../services/schemas';
import type { PlayerStatsRow, Suffix } from '../types';

const TOP_LIMIT = 20;

type RankField = { key: keyof PlayerStatsRow; direction: 'higher' | 'lower' };

type HighlightResult = {
  keys: Set<keyof PlayerStatsRow>;
  ranks: Map<keyof PlayerStatsRow, number>;
};

type RpcResponse = {
  data: unknown;
  error: unknown;
};

type RpcClient = {
  rpc: (fn: string, args: Record<string, unknown>) => Promise<RpcResponse>;
};

function resolveRpcClient(client: SupabaseClientType): RpcClient | null {
  const rpc = (client as unknown as { rpc?: RpcClient['rpc'] }).rpc;
  return typeof rpc === 'function' ? { rpc: rpc.bind(client) } : null;
}

async function fetchHighlightFields(params: {
  playerId: string | number;
  leagueId: number;
  seasonId?: number | null;
  filter: FilterKey;
  per90: boolean;
  fields: RankField[];
  signal?: AbortSignal;
  client?: SupabaseClientType;
}): Promise<HighlightResult> {
  const { playerId, leagueId, seasonId, filter, per90, fields, signal, client } = params;
  const supabase = client ?? getSupabaseClient();
  if (!supabase) return { keys: new Set(), ranks: new Map() };

  if (signal?.aborted) return { keys: new Set(), ranks: new Map() };

  const rpcClient = resolveRpcClient(supabase);
  if (!rpcClient) {
    throw new Error('Player.Statistics.Highlights.RpcUnavailable');
  }

  const { data, error } = await rpcClient.rpc('get_player_rank_facts', {
    p_player_id: Number(playerId),
    p_league_id: leagueId,
    p_season_id: seasonId ?? null,
    p_filter: filter,
    p_per90: per90,
    p_is_goalkeeper: fields.some((field) => String(field.key).startsWith('saves_')),
    p_top_limit: TOP_LIMIT,
  });

  if (signal?.aborted) return { keys: new Set(), ranks: new Map() };

  if (error) {
    const mapped = mapSupabaseError(error as { code?: string; message?: string } | null);
    logger.error('player.statistics.highlights', 'fetchHighlightFields:rpc:error', mapped);
    throw error;
  }

  const parsed = PlayerStatHighlightRankFactsSchema.safeParse(Array.isArray(data) ? data : []);
  if (!parsed.success) {
    logger.warn('player.statistics.highlights', 'fetchHighlightFields:rpc:invalid', parsed.error);
    throw new Error('Player.Statistics.Highlights.RpcInvalid');
  }

  const requested = new Set(fields.map((field) => String(field.key)));
  const highlighted = new Set<keyof PlayerStatsRow>();
  const ranks = new Map<keyof PlayerStatsRow, number>();
  parsed.data.forEach((fact) => {
    if (fact.player_id !== String(playerId)) return;
    if (fact.rank > TOP_LIMIT) return;
    if (!requested.has(fact.metric_key)) return;
    const key = fact.metric_key as keyof PlayerStatsRow;
    highlighted.add(key);
    const existing = ranks.get(key);
    if (existing === undefined || fact.rank < existing) {
      ranks.set(key, fact.rank);
    }
  });

  return { keys: highlighted, ranks };
}

export function usePlayerStatHighlights(params: {
  playerId: string | number;
  row: PlayerStatsRow | null;
  filter: FilterKey;
  per90: boolean;
  isGoalkeeper: boolean;
  competitionScope?: PlayerCompetitionScope | undefined;
}) {
  const { playerId, row, filter, per90, isGoalkeeper, competitionScope } = params;
  const singlePair = competitionScope?.mode === 'single' ? competitionScope.pairs[0] : null;
  const canHighlightByScope = competitionScope ? competitionScope.mode === 'single' : true;
  const rowLeagueId =
    typeof row?.league_id === 'number' && Number.isFinite(row.league_id) && row.league_id > 0
      ? row.league_id
      : null;
  const rowSeasonId =
    typeof row?.season_id === 'number' && Number.isFinite(row.season_id) && row.season_id > 0
      ? row.season_id
      : null;
  const leagueId =
    typeof singlePair?.leagueId === 'number' && Number.isFinite(singlePair.leagueId)
      ? singlePair.leagueId
      : rowLeagueId;
  const seasonId =
    typeof singlePair?.seasonId === 'number' && Number.isFinite(singlePair.seasonId)
      ? singlePair.seasonId
      : rowSeasonId;

  const suffix: Suffix = per90 ? '_per90' : '_avg';
  const fields = useMemo(() => buildRankFields(suffix, isGoalkeeper), [suffix, isGoalkeeper]);

  const query = useQuery({
    queryKey: [
      'player',
      'statistics',
      'highlights',
      playerId,
      filter,
      per90,
      competitionScope?.cacheKey ?? 'all:none',
      leagueId,
      seasonId,
      isGoalkeeper,
    ],
    enabled: Boolean(playerId) && canHighlightByScope && typeof leagueId === 'number',
    queryFn: ({ signal }: { signal?: AbortSignal }) =>
      fetchHighlightFields({
        playerId,
        leagueId: leagueId as number,
        seasonId,
        filter,
        per90,
        fields,
        ...(signal ? { signal } : {}),
      }),
    staleTime: 6 * 60 * 60 * 1000,
    gcTime: 24 * 60 * 60 * 1000,
    refetchOnWindowFocus: false,
    refetchOnReconnect: true,
    retry: 1,
  });

  return {
    highlightedKeys: query.data?.keys ?? new Set<keyof PlayerStatsRow>(),
    highlightRanks: query.data?.ranks ?? new Map<keyof PlayerStatsRow, number>(),
    isLoading: canHighlightByScope ? query.isPending : false,
  } as const;
}
