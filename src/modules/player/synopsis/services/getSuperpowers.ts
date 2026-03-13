// File: src/modules/player/synopsis/services/getSuperpowers.ts
// Descrizione: Genera “superpoteri” calcolando la posizione del giocatore nei ranking Top 10/20.

import { translatePosition } from '@/app/player/utils';
import { t } from '@/core/i18n';
import { logger } from '@/core/logger/logger';
import { mapSupabaseError, type SupabaseClientType } from '@/core/supabase';
import type { PlayerCompetitionScope } from '@/modules/player/common/competitionScope';

import { getStatLabel } from '../constants/statLabels';
import { psy } from '../i18n/register';

import { resolveSynopsisSupabaseClient } from './client';
import { aggregateRowsByScope } from './competition';
import {
  SuperpowerListSchema,
  SuperpowersBaseStatsSchema,
  type SuperpowersBaseStats,
} from './schemas';

const SCOPE = 'Player.Synopsis.Superpowers';
const TOP_LIMIT = 20;
const LEAGUE_TOP_LIMIT = 10;
const SKIP_GLOBAL_LEAGUE_ID = 648;
const TOP5_LEAGUE_IDS = [8, 82, 301, 384, 564];

const SUPERPOWER_STATS = [
  'total_goals',
  'total_assists',
  'shots_total_avg',
  'shots_on_target_avg',
  'key_passes_avg',
  'successful_dribbles_avg',
  'fouls_avg',
  'fouls_drawn_avg',
  'tackles_avg',
] as const;

type SuperpowerStatKey = (typeof SUPERPOWER_STATS)[number];

type PlayerMeta = {
  positionId?: number | null;
  positionName?: string | null;
};

type RankedMessage = {
  rank: number;
  message: string;
};

const normalizeRoleLabel = (label?: string | null): string | null => {
  if (!label) return null;
  const trimmed = label.trim();
  if (!trimmed || trimmed.toLowerCase() === 'n/a') return null;
  return trimmed.toLowerCase();
};

async function fetchPlayerBaseStats(
  playerId: string,
  competitionScope?: PlayerCompetitionScope,
  signal?: AbortSignal,
  client?: SupabaseClientType,
): Promise<SuperpowersBaseStats | null> {
  const supabaseClient = resolveSynopsisSupabaseClient(client);
  if (!playerId || !supabaseClient) return null;

  const fromUntyped = (table: string): unknown =>
    (supabaseClient as unknown as { from: (t: string) => unknown }).from(table);

  try {
    type StatsQuery = {
      eq: (col: string, value: number | string) => StatsQuery;
      order: (col: string, opts: { ascending: boolean }) => StatsQuery;
      then: (
        resolve: (value: { data: unknown; error: unknown }) => unknown,
        reject?: (reason: unknown) => unknown,
      ) => unknown;
    };
    const singlePair = competitionScope?.mode === 'single' ? competitionScope.pairs[0] : null;

    let query = (
      fromUntyped('player_general_stats') as {
        select: (cols: string) => {
          eq: (col: string, value: number | string) => StatsQuery;
        };
      }
    )
      .select(
        'player_id,league_id,season_id,matches_played,total_goals,total_assists,shots_total_avg,shots_on_target_avg,key_passes_avg,successful_dribbles_avg,fouls_avg,fouls_drawn_avg,tackles_avg',
      )
      .eq('player_id', playerId);
    if (singlePair?.leagueId) {
      query = query.eq('league_id', singlePair.leagueId);
    }
    query = query.order('season_id', { ascending: false });
    const { data, error } = await query;

    if (signal?.aborted) return null;

    if (error) {
      const mapped = mapSupabaseError(error);
      if (mapped.code === 'relation-missing') {
        logger.warn(`${SCOPE}.MissingRelation`, { table: 'player_general_stats' });
        return null;
      }
      throw error;
    }

    const rows = Array.isArray(data)
      ? (data as Array<SuperpowersBaseStats & { matches_played?: number | null }>)
      : [];
    const aggregated = aggregateRowsByScope(rows, competitionScope, {
      sumKey: (key) => key.startsWith('total_'),
    });
    if (!aggregated) return null;
    if (singlePair?.leagueId) {
      aggregated.league_id = singlePair.leagueId;
      if (singlePair.seasonId) aggregated.season_id = singlePair.seasonId;
    }

    const parsed = SuperpowersBaseStatsSchema.safeParse(aggregated);
    if (!parsed.success) {
      logger.warn(`${SCOPE}.Row.Invalid`, parsed.error.flatten());
      return null;
    }

    return parsed.data;
  } catch (err) {
    logger.error(`${SCOPE}.BaseStats.Error`, err);
    return null;
  }
}

async function fetchPlayerMeta(
  playerId: string,
  signal?: AbortSignal,
  client?: SupabaseClientType,
): Promise<PlayerMeta | null> {
  const supabaseClient = resolveSynopsisSupabaseClient(client);
  if (!playerId || !supabaseClient) return null;

  const fromUntyped = (table: string): unknown =>
    (supabaseClient as unknown as { from: (t: string) => unknown }).from(table);

  try {
    const { data, error } = await (
      fromUntyped('players') as {
        select: (cols: string) => {
          eq: (
            col: string,
            value: string,
          ) => {
            maybeSingle: () => Promise<{ data: unknown; error: unknown }>;
          };
        };
      }
    )
      .select('position_id,position:type!players_position_id_fkey(name)')
      .eq('id', playerId)
      .maybeSingle();

    if (signal?.aborted) return null;

    if (error) {
      const mapped = mapSupabaseError(error);
      if (mapped.code === 'relation-missing') {
        logger.warn(`${SCOPE}.MissingRelation`, { table: 'players' });
        return null;
      }
      throw error;
    }

    const row = (data ?? null) as {
      position_id?: number | null;
      position?: { name?: string | null } | null;
    } | null;

    if (!row) return null;

    return {
      positionId: row.position_id ?? null,
      positionName: row.position?.name ?? null,
    };
  } catch (err) {
    logger.error(`${SCOPE}.PlayerMeta.Error`, err);
    return null;
  }
}

async function fetchLeagueName(
  leagueId: number | null | undefined,
  signal?: AbortSignal,
  client?: SupabaseClientType,
): Promise<string | null> {
  if (!leagueId) return null;
  const supabaseClient = resolveSynopsisSupabaseClient(client);
  if (!supabaseClient) return null;

  const fromUntyped = (table: string): unknown =>
    (supabaseClient as unknown as { from: (t: string) => unknown }).from(table);

  try {
    const { data, error } = await (
      fromUntyped('leagues') as {
        select: (cols: string) => {
          eq: (
            col: string,
            value: number,
          ) => {
            maybeSingle: () => Promise<{ data: unknown; error: unknown }>;
          };
        };
      }
    )
      .select('name')
      .eq('id', leagueId)
      .maybeSingle();

    if (signal?.aborted) return null;

    if (error) {
      const mapped = mapSupabaseError(error);
      if (mapped.code === 'relation-missing') {
        logger.warn(`${SCOPE}.MissingRelation`, { table: 'leagues' });
        return null;
      }
      throw error;
    }

    const row = (data ?? null) as { name?: string | null } | null;
    return row?.name ?? null;
  } catch (err) {
    logger.error(`${SCOPE}.LeagueName.Error`, err);
    return null;
  }
}

async function fetchTopRank(params: {
  playerId: string;
  field: SuperpowerStatKey;
  leagueId?: number | null;
  leagueIds?: number[];
  seasonId?: number | null;
  positionId?: number | null;
  signal?: AbortSignal;
  client?: SupabaseClientType;
}): Promise<number | null> {
  const supabaseClient = resolveSynopsisSupabaseClient(params.client);
  if (!params.playerId || !supabaseClient) return null;

  const fromUntyped = (table: string): unknown =>
    (supabaseClient as unknown as { from: (t: string) => unknown }).from(table);

  try {
    type RankQuery = {
      eq: (col: string, value: number | string) => RankQuery;
      in: (col: string, values: Array<number | string>) => RankQuery;
      not: (col: string, op: string, value: null) => RankQuery;
      gt: (col: string, value: number) => RankQuery;
      order: (col: string, opts: { ascending: boolean }) => RankQuery;
      limit: (count: number) => Promise<{ data: unknown; error: unknown }>;
    };

    const needsPlayerJoin = params.positionId !== null && params.positionId !== undefined;
    const selectClause = needsPlayerJoin
      ? `player_id,${params.field},players!inner(position_id)`
      : `player_id,${params.field}`;

    const runRankQuery = async (useSeason: boolean) => {
      let query = (
        fromUntyped('player_general_stats') as {
          select: (cols: string) => RankQuery;
        }
      ).select(selectClause);

      query = query.not(params.field, 'is', null).gt(params.field, 0);

      if (params.leagueId !== null && params.leagueId !== undefined) {
        query = query.eq('league_id', params.leagueId);
      }
      if (params.leagueIds && params.leagueIds.length > 0) {
        query = query.in('league_id', params.leagueIds);
      }
      if (useSeason && params.seasonId !== null && params.seasonId !== undefined) {
        query = query.eq('season_id', params.seasonId);
      }
      if (params.positionId !== null && params.positionId !== undefined) {
        query = query.eq('players.position_id', params.positionId);
      }

      return query.order(params.field, { ascending: false }).limit(TOP_LIMIT);
    };

    const { data, error } = await runRankQuery(true);

    if (params.signal?.aborted) return null;

    if (error) {
      const mapped = mapSupabaseError(error);
      if (mapped.code === 'relation-missing') {
        logger.warn(`${SCOPE}.MissingRelation`, { table: 'player_general_stats' });
        return null;
      }
      throw error;
    }

    let rows = Array.isArray(data) ? (data as Array<{ player_id?: string | number | null }>) : [];
    if (!rows.length && params.seasonId !== null && params.seasonId !== undefined) {
      const seasonless = await runRankQuery(false);
      if (!seasonless.error) {
        rows = Array.isArray(seasonless.data)
          ? (seasonless.data as Array<{ player_id?: string | number | null }>)
          : [];
      }
    }

    const index = rows.findIndex((row) => String(row.player_id) === String(params.playerId));
    return index >= 0 ? index + 1 : null;
  } catch (err) {
    logger.error(`${SCOPE}.Rank.Error`, err);
    return null;
  }
}

export async function getSuperpowers(
  playerId: string,
  competitionScope?: PlayerCompetitionScope,
  signal?: AbortSignal,
  client?: SupabaseClientType,
): Promise<string[]> {
  try {
    const supabaseClient = resolveSynopsisSupabaseClient(client);
    if (!playerId || !supabaseClient) {
      return [];
    }
    if (competitionScope?.mode !== 'single') {
      return [];
    }

    const selectedPair = competitionScope.pairs[0];
    if (!selectedPair?.leagueId) {
      return [];
    }

    const baseStats = await fetchPlayerBaseStats(
      playerId,
      competitionScope,
      signal,
      supabaseClient,
    );
    if (!baseStats) {
      logger.info(`${SCOPE}.Empty`, { playerId });
      return [];
    }

    const playerMeta = await fetchPlayerMeta(playerId, signal, supabaseClient);
    const leagueId = selectedPair.leagueId;
    const seasonId =
      selectedPair.seasonId ??
      (typeof baseStats.season_id === 'number' ? baseStats.season_id : null);
    const skipEurope = leagueId === SKIP_GLOBAL_LEAGUE_ID;
    const leagueName = leagueId ? await fetchLeagueName(leagueId, signal, supabaseClient) : null;
    const roleLabel = normalizeRoleLabel(
      playerMeta?.positionName ? translatePosition(playerMeta.positionName) : null,
    );
    const roleText = roleLabel ?? t('common.nd', 'N/D');

    if (!leagueId || !playerMeta?.positionId) {
      logger.info(`${SCOPE}.MissingContext`, {
        playerId,
        leagueId,
        positionId: playerMeta?.positionId,
      });
      return [];
    }

    const messages: RankedMessage[] = [];
    const positionId = playerMeta.positionId ?? null;

    const validFields = SUPERPOWER_STATS.filter((field) => {
      const statValue = baseStats[field];
      return typeof statValue === 'number' && statValue > 0;
    });

    const leagueRanks = await Promise.all(
      validFields.map(async (field) => {
        const rank = await fetchTopRank({
          playerId,
          field,
          leagueId,
          seasonId,
          positionId,
          client: supabaseClient,
          ...(signal ? { signal } : {}),
        });

        return { field, rank } as const;
      }),
    );

    const leagueTop = leagueRanks.filter(
      ({ rank }) => rank !== null && rank !== undefined && rank <= LEAGUE_TOP_LIMIT,
    );

    const euroRanks = skipEurope
      ? []
      : await Promise.all(
          leagueTop.map(async ({ field }) => {
            const rank = await fetchTopRank({
              playerId,
              field,
              leagueIds: TOP5_LEAGUE_IDS,
              positionId,
              client: supabaseClient,
              ...(signal ? { signal } : {}),
            });

            return { field, rank } as const;
          }),
        );

    const euroRanksByField = new Map(euroRanks.map(({ field, rank }) => [field, rank]));

    for (const { field, rank: leagueRank } of leagueTop) {
      if (!leagueRank) continue;

      const euroRank = euroRanksByField.get(field);
      const leagueLabel = leagueName ?? t('common.nd', 'N/D');
      const leagueRankLabel = `**${leagueRank}° in ${leagueLabel}**`;
      const statLabel = getStatLabel(field);

      if (euroRank && euroRank <= TOP_LIMIT) {
        const euroRankLabel = `**${euroRank}°**`;
        messages.push({
          rank: leagueRank,
          message: psy(
            'superpowers.templates.leagueEurope',
            `${leagueRankLabel} per ${statLabel}, ${euroRankLabel} nei Top 5 d'Europa, come ${roleText}`,
            {
              rank: leagueRankLabel,
              euroRank: euroRankLabel,
              stat: statLabel,
              role: roleText,
            },
          ),
        });
        continue;
      }

      messages.push({
        rank: leagueRank,
        message: psy(
          'superpowers.templates.league',
          `${leagueRankLabel} per ${statLabel}, come ${roleText}`,
          {
            rank: leagueRankLabel,
            stat: statLabel,
            role: roleText,
          },
        ),
      });
    }

    const deduped = new Map<string, RankedMessage>();
    for (const msg of messages) {
      if (!deduped.has(msg.message)) {
        deduped.set(msg.message, msg);
      }
    }

    const sorted = Array.from(deduped.values()).sort((a, b) => {
      if (a.rank !== b.rank) return a.rank - b.rank;
      return a.message.localeCompare(b.message);
    });

    const output = sorted.map((item) => item.message);
    const parsed = SuperpowerListSchema.safeParse(output);
    if (!parsed.success) {
      logger.warn(`${SCOPE}.ParseError`, parsed.error.flatten());
      return [];
    }

    if (parsed.data.length === 0) {
      logger.info(`${SCOPE}.Empty`, { playerId });
    } else {
      logger.info(`${SCOPE}.Success`, { playerId, count: parsed.data.length });
    }

    return parsed.data;
  } catch (err) {
    logger.error(`${SCOPE}.Error`, err);
    return [];
  }
}
