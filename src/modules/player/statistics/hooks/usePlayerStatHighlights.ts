// File: src/modules/player/statistics/hooks/usePlayerStatHighlights.ts
// Descrizione: Hook per evidenziare le statistiche top20 del giocatore nella lega.
// Responsabilità: Calcolare quali campi rientrano nella top20 e fornire set di highlight.

import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';

import { logger } from '@/core/logger/logger';
import { getSupabaseClient, mapSupabaseError, type SupabaseClientType } from '@/core/supabase';
import type { PlayerCompetitionScope } from '@/modules/player/common/competitionScope';

import { buildRankFields } from '../constants/statsConfig';
import { TABLE_BY_FILTER, type FilterKey } from '../services/schemas';
import type { PlayerStatsRow, Suffix } from '../types';

const TOP_LIMIT = 20;

type RankField = { key: keyof PlayerStatsRow; direction: 'higher' | 'lower' };

async function resolveStatsTable(params: {
  baseTable: string;
  per90: boolean;
  signal?: AbortSignal;
  client?: SupabaseClientType;
}): Promise<string> {
  const { baseTable, per90, signal, client } = params;
  if (!per90) return baseTable;
  const supabase = client ?? getSupabaseClient();
  if (!supabase) return baseTable;

  const per90Table = `${baseTable}_per90`;
  try {
    const fromUntyped = (t: string): unknown =>
      (supabase as unknown as { from: (table: string) => unknown }).from(t);
    const { error } = await (
      fromUntyped(per90Table) as {
        select: (cols: string) => { limit: (count: number) => Promise<{ error: unknown }> };
      }
    )
      .select('player_id')
      .limit(1);
    if (signal?.aborted) return baseTable;
    if (!error) return per90Table;
    const mapped = mapSupabaseError(error as { code?: string; message?: string } | null);
    if (mapped.code === 'relation-missing') return baseTable;
    logger.warn('player.statistics.highlights', 'resolveStatsTable:error', mapped);
    return baseTable;
  } catch (err) {
    logger.warn('player.statistics.highlights', 'resolveStatsTable:exception', err as Error);
    return baseTable;
  }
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
}): Promise<Set<keyof PlayerStatsRow>> {
  const { playerId, leagueId, seasonId, filter, per90, fields, signal, client } = params;
  const supabase = client ?? getSupabaseClient();
  if (!supabase) return new Set();

  const baseTable = TABLE_BY_FILTER[filter];
  const table = await resolveStatsTable({
    baseTable,
    per90,
    ...(signal ? { signal } : {}),
    client: supabase,
  });

  if (signal?.aborted) return new Set();

  type RankQuery = {
    eq: (col: string, value: number) => RankQuery;
    not: (col: string, op: string, value: null) => RankQuery;
    gt: (col: string, value: number) => RankQuery;
    order: (col: string, opts: { ascending: boolean }) => RankQuery;
    limit: (count: number) => Promise<{ data: unknown; error: unknown }>;
  };

  const fromUntyped = (t: string): unknown =>
    (supabase as unknown as { from: (table: string) => unknown }).from(t);

  const highlighted = new Set<keyof PlayerStatsRow>();

  await Promise.all(
    fields.map(async (field) => {
      if (signal?.aborted) return;

      const runRankQuery = async (applySeason: boolean) => {
        let query = (
          fromUntyped(table) as {
            select: (cols: string) => RankQuery;
          }
        )
          .select(`player_id,${String(field.key)}`)
          .eq('league_id', leagueId)
          .not(String(field.key), 'is', null);

        if (applySeason && typeof seasonId === 'number') {
          query = query.eq('season_id', seasonId);
        }

        if (field.direction === 'higher') {
          query = query.gt(String(field.key), 0).order(String(field.key), { ascending: false });
        } else {
          query = query.order(String(field.key), { ascending: true });
        }

        const { data, error } = await query.limit(TOP_LIMIT);
        const rows = Array.isArray(data) ? (data as Array<{ player_id?: string | number }>) : [];
        return { rows, error };
      };

      const strict = await runRankQuery(true);
      if (signal?.aborted) return;

      if (strict.error) {
        const mapped = mapSupabaseError(strict.error as { code?: string; message?: string } | null);
        if (mapped.code === 'relation-missing') return;
        logger.warn('player.statistics.highlights', 'fetchHighlightFields:error', mapped);
        return;
      }

      let rows = strict.rows;
      if (!rows.length && typeof seasonId === 'number') {
        const seasonless = await runRankQuery(false);
        if (signal?.aborted) return;
        if (!seasonless.error) {
          rows = seasonless.rows;
        }
      }

      const isTop = rows.some((row) => String(row.player_id) === String(playerId));
      if (isTop) highlighted.add(field.key);
    }),
  );

  return highlighted;
}

export function usePlayerStatHighlights(params: {
  playerId: string | number;
  row: PlayerStatsRow | null;
  filter: FilterKey;
  per90: boolean;
  isGoalkeeper: boolean;
  competitionScope?: PlayerCompetitionScope;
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
    highlightedKeys: query.data ?? new Set<keyof PlayerStatsRow>(),
    isLoading: canHighlightByScope ? query.isPending : false,
  } as const;
}
