// File: src/modules/player/synopsis/services/getSuperpowers.ts
// Descrizione: Genera i superpoteri usando rank facts calcolati dal read model SQL.

import { translatePosition } from '@/app/player/utils';
import { t } from '@/core/i18n';
import { logger } from '@/core/logger/logger';
import { mapSupabaseError, type SupabaseClientType } from '@/core/supabase';
import type { PlayerCompetitionScope } from '@/modules/player/common/competitionScope';

import { getStatLabel } from '../constants/statLabels';
import { psy } from '../i18n/register';

import { resolveSynopsisSupabaseClient } from './client';
import {
  SuperpowerListSchema,
  SuperpowerRankFactsSchema,
  type SuperpowerRankFact,
} from './schemas';

const SCOPE = 'Player.Synopsis.Superpowers';
const TOP_LIMIT = 20;
const LEAGUE_TOP_LIMIT = 10;
const SKIP_GLOBAL_LEAGUE_ID = 648;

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

type RankedMessage = {
  rank: number;
  message: string;
};

type RpcResponse = {
  data: unknown;
  error: unknown;
};

type RpcClient = {
  rpc: (fn: string, args: Record<string, unknown>) => Promise<RpcResponse>;
};

const SUPERPOWER_STAT_SET = new Set<string>(SUPERPOWER_STATS);

const normalizeRoleLabel = (label?: string | null): string | null => {
  if (!label) return null;
  const trimmed = label.trim();
  if (!trimmed || trimmed.toLowerCase() === 'n/a') return null;
  return trimmed.toLowerCase();
};

function toPositiveInteger(value: unknown): number | null {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
}

function resolveRpcClient(client: SupabaseClientType): RpcClient | null {
  const rpc = (client as unknown as { rpc?: RpcClient['rpc'] }).rpc;
  return typeof rpc === 'function' ? { rpc: rpc.bind(client) } : null;
}

async function fetchSuperpowerRankFacts(params: {
  playerId: number;
  leagueId: number;
  seasonId?: number | null;
  signal?: AbortSignal;
  client: SupabaseClientType;
}): Promise<SuperpowerRankFact[]> {
  if (params.signal?.aborted) return [];

  const rpcClient = resolveRpcClient(params.client);
  if (!rpcClient) {
    throw new Error(`${SCOPE}.RpcUnavailable`);
  }

  const { data, error } = await rpcClient.rpc('get_player_superpowers', {
    p_player_id: params.playerId,
    p_league_id: params.leagueId,
    p_season_id: params.seasonId ?? null,
  });

  if (params.signal?.aborted) return [];

  if (error) {
    const mapped = mapSupabaseError(error);
    logger.error(`${SCOPE}.Rpc.Error`, mapped);
    throw error;
  }

  const parsed = SuperpowerRankFactsSchema.safeParse(Array.isArray(data) ? data : []);
  if (!parsed.success) {
    logger.warn(`${SCOPE}.Rpc.Invalid`, parsed.error.flatten());
    throw new Error(`${SCOPE}.Rpc.Invalid`);
  }

  return parsed.data.filter(
    (fact) =>
      fact.player_id === String(params.playerId) &&
      SUPERPOWER_STAT_SET.has(fact.metric_key) &&
      typeof fact.value === 'number' &&
      fact.value > 0,
  );
}

export async function getSuperpowers(
  playerId: string,
  competitionScope?: PlayerCompetitionScope,
  signal?: AbortSignal,
  client?: SupabaseClientType,
): Promise<string[]> {
  try {
    const supabaseClient = resolveSynopsisSupabaseClient(client);
    const numericPlayerId = toPositiveInteger(playerId);
    if (!numericPlayerId || !supabaseClient) {
      return [];
    }
    if (competitionScope?.mode !== 'single') {
      return [];
    }

    const selectedPair = competitionScope.pairs[0];
    const leagueId = toPositiveInteger(selectedPair?.leagueId);
    if (!leagueId) {
      return [];
    }

    const seasonId = toPositiveInteger(selectedPair?.seasonId);
    const rankFacts = await fetchSuperpowerRankFacts({
      playerId: numericPlayerId,
      leagueId,
      seasonId,
      client: supabaseClient,
      ...(signal ? { signal } : {}),
    });

    if (rankFacts.length === 0) {
      logger.info(`${SCOPE}.Empty`, { playerId });
      return [];
    }

    const firstFact = rankFacts[0];
    const leagueName = firstFact?.league_name ?? null;
    const roleLabel = normalizeRoleLabel(
      firstFact?.position_name ? translatePosition(firstFact.position_name) : null,
    );
    const roleText = roleLabel ?? t('common.nd', 'N/D');
    const skipEurope = leagueId === SKIP_GLOBAL_LEAGUE_ID;

    const messages: RankedMessage[] = [];
    const leagueTop = rankFacts.filter(
      (fact) =>
        fact.league_rank !== null &&
        fact.league_rank !== undefined &&
        fact.league_rank <= LEAGUE_TOP_LIMIT,
    );

    for (const fact of leagueTop) {
      const leagueRank = fact.league_rank;
      if (!leagueRank) continue;

      const field = fact.metric_key as SuperpowerStatKey;
      const euroRank = skipEurope ? null : fact.euro_rank;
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
      throw new Error(`${SCOPE}.ParseError`);
    }

    if (parsed.data.length === 0) {
      logger.info(`${SCOPE}.Empty`, { playerId });
    } else {
      logger.info(`${SCOPE}.Success`, { playerId, count: parsed.data.length });
    }

    return parsed.data;
  } catch (err) {
    logger.error(`${SCOPE}.Error`, err);
    throw err;
  }
}
