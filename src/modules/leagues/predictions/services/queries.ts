// File: src/modules/leagues/predictions/services/queries.ts
// Description: Supabase queries + orchestration for fixture-level prediction cards.

import { track } from '@/core/analytics';
import { logger } from '@/core/logger/logger';
import { getSupabaseClient, type SupabaseClientType } from '@/core/supabase';

import { lp } from '../i18n/register';
import type { FixturePredictionPayload } from '../types';

import { calibratePredictionCards } from './calibratorStore';
import {
  generateMatchPredictionCards,
  generatePlayerPredictionCards,
  generateRefereePredictionCards,
  generateTeamPredictionCards,
  sortPredictionCards,
  type MatchPack,
  type PredictionCard,
  type PlayerPack,
  type RefereePack,
  type TeamPack,
} from './engine';
import {
  type MatchStatRow,
  type PlayerCandidate,
  type PlayerLineupRow,
  type PlayerPer90Row,
  type PlayerRecentRow,
  asNumber,
  asNumberNullable,
  chunkNumbers,
  chunkStrings,
  clamp,
  compressPredictionCards,
  createMarketLikeTelemetryCollector,
  fallbackExpectedMinutes,
  getRecentRowSortTime,
  isFinalFixtureStatus,
  isGoalkeeperCandidate,
  limitPredictionCards,
  normalizeImagePath,
  normalizeLineupCandidates,
  pickPlayerName,
  playerCandidateKey,
  resolvePlayerPositionGroup,
  resolveSettledActualValue,
  roundProbability,
  setIfNumber,
  sumMaybe,
  summarizeRecentRows,
  uniqNumbers,
} from './queries.helpers';
import { resolveSettlementOutcome } from './queries.settlement';
import {
  PredictionFixtureTeamPacksRpcRowsSchema,
  PredictionFixturePlayerPacksRpcRowsSchema,
  type PredictionFixturePlayerPacksRpcRow,
  type PredictionFixtureTeamPacksRpcRow,
} from './schemas';
import { selectFinalPredictions } from './selector';

const SCOPE = 'leagues.predictions';
const PLAYER_RECENT_MATCHES = 10;
const PLAYER_PRIOR_MATCHES = 28;
const PLAYER_RECENT_QUERY_MULTIPLIER = 6;
const IN_QUERY_CHUNK_SIZE = 160;
const MAX_PLAYERS_PER_TEAM_FROM_LINEUP = 11;
const MAX_PLAYERS_PER_TEAM_FALLBACK = 8;
const FINAL_STATUSES = new Set(['FT', 'AET', 'PEN', 'FTP', 'FT_PEN']);
const SELECTOR_P_MIN = 0.57;
const SELECTOR_C_MIN = 58;
const SELECTOR_SCORE_MIN = 0.58;
const SELECTOR_DELTA_FROM_BEST = 0.16;
const SELECTOR_DIVERSITY_LAMBDA = 0.22;
const SELECTOR_MAX_SAFETY = 5;
const REFEREE_SURNAME_PREFIXES = new Set([
  'da',
  'de',
  'del',
  'della',
  'dello',
  'dei',
  'degli',
  'di',
  'du',
  'la',
  'le',
  'lo',
  'van',
  'von',
  'dos',
  'das',
]);

type FixtureContext = {
  fixtureId: number;
  leagueId: number;
  seasonId: number | null;
  date: string | null;
  status: string | null;
  homeTeamId: number;
  awayTeamId: number;
  refereeId: number | null;
  refereeCommonName?: string | null;
};

type RefereeContext = {
  pack: RefereePack | null;
  teamFactors: Record<number, { fouls: number; yellow_cards: number; red_cards: number }>;
};

type RpcResponse = {
  data: unknown;
  error: unknown;
};

type RpcClient = {
  rpc: (fn: string, args: Record<string, unknown>) => Promise<RpcResponse>;
};

type PredictionFixtureTeamPacksReadModel = {
  homePack: TeamPack;
  awayPack: TeamPack;
  refereeContext: RefereeContext;
};

type PredictionFixturePlayerPacksReadModel = {
  playerPacks: PlayerPack[];
};

export class PredictionFixtureTeamPacksError extends Error {
  code: 'rpc-unavailable' | 'rpc-error' | 'validation-error';
  override cause?: unknown;

  constructor(
    code: PredictionFixtureTeamPacksError['code'],
    message: string,
    options?: { cause?: unknown },
  ) {
    super(message);
    this.name = 'PredictionFixtureTeamPacksError';
    this.code = code;
    this.cause = options?.cause;
  }
}

export class PredictionFixturePlayerPacksError extends Error {
  code: 'rpc-unavailable' | 'rpc-error' | 'validation-error';
  override cause?: unknown;

  constructor(
    code: PredictionFixturePlayerPacksError['code'],
    message: string,
    options?: { cause?: unknown },
  ) {
    super(message);
    this.name = 'PredictionFixturePlayerPacksError';
    this.code = code;
    this.cause = options?.cause;
  }
}

function getClientOrThrow(client?: SupabaseClientType) {
  const resolved = client ?? getSupabaseClient();
  if (!resolved) {
    throw new Error(`[${SCOPE}] Supabase client not initialized`);
  }
  return resolved;
}

function resolveRpcClient(client: SupabaseClientType): RpcClient | null {
  const rpc = (client as unknown as { rpc?: RpcClient['rpc'] }).rpc;
  return typeof rpc === 'function' ? { rpc: rpc.bind(client) } : null;
}

function buildTeamStats(metrics: {
  shots?: unknown;
  shotsOnTarget?: unknown;
  corners?: unknown;
  fouls?: unknown;
  offsides?: unknown;
  yellowCards?: unknown;
  redCards?: unknown;
  tackles?: unknown;
  xg?: unknown;
  attacks?: unknown;
  dangerousAttacks?: unknown;
  crosses?: unknown;
  possessionPct?: unknown;
}): TeamPack['prior'] {
  const out: TeamPack['prior'] = {};
  setIfNumber(out, 'shots', asNumberNullable(metrics.shots));
  setIfNumber(out, 'shots_on_target', asNumberNullable(metrics.shotsOnTarget));
  setIfNumber(out, 'corners', asNumberNullable(metrics.corners));
  setIfNumber(out, 'fouls', asNumberNullable(metrics.fouls));
  setIfNumber(out, 'offsides', asNumberNullable(metrics.offsides));
  setIfNumber(out, 'yellow_cards', asNumberNullable(metrics.yellowCards));
  setIfNumber(out, 'red_cards', asNumberNullable(metrics.redCards));
  setIfNumber(out, 'tackles', asNumberNullable(metrics.tackles));
  setIfNumber(out, 'xg', asNumberNullable(metrics.xg));
  setIfNumber(out, 'attacks', asNumberNullable(metrics.attacks));
  setIfNumber(out, 'dangerous_attacks', asNumberNullable(metrics.dangerousAttacks));
  setIfNumber(out, 'crosses', asNumberNullable(metrics.crosses));
  setIfNumber(out, 'possession_pct', asNumberNullable(metrics.possessionPct));
  return out;
}

function buildTeamRefereeFactor(
  row: PredictionFixtureTeamPacksRpcRow,
  side: 'home' | 'away',
): { fouls: number; yellow_cards: number; red_cards: number } {
  const prefix = side === 'home' ? 'home' : 'away';
  const fouls = clamp(
    asNumber((row as Record<string, unknown>)[`${prefix}_referee_factor_fouls`], 1),
    0.8,
    1.25,
  );
  const yellowCards = clamp(
    asNumber((row as Record<string, unknown>)[`${prefix}_referee_factor_yellow_cards`], 1),
    0.8,
    1.25,
  );
  const redCards = clamp(
    asNumber((row as Record<string, unknown>)[`${prefix}_referee_factor_red_cards`], 1),
    0.7,
    1.35,
  );

  return {
    fouls,
    yellow_cards: yellowCards,
    red_cards: redCards,
  };
}

function buildTeamPackFromRpcRow(params: {
  row: PredictionFixtureTeamPacksRpcRow;
  side: 'home' | 'away';
  teamId: number;
  teamName: string;
}): TeamPack {
  const { row, side, teamId, teamName } = params;
  const isHome = side === 'home';

  return {
    teamId,
    teamName,
    side,
    sampleMatches: Math.max(
      0,
      asNumber(isHome ? row.home_recent_sample_matches : row.away_recent_sample_matches, 0),
    ),
    prior: buildTeamStats({
      shots: isHome ? row.home_prior_shots : row.away_prior_shots,
      shotsOnTarget: isHome ? row.home_prior_shots_on_target : row.away_prior_shots_on_target,
      corners: isHome ? row.home_prior_corners : row.away_prior_corners,
      fouls: isHome ? row.home_prior_fouls : row.away_prior_fouls,
      offsides: isHome ? row.home_prior_offsides : row.away_prior_offsides,
      yellowCards: isHome ? row.home_prior_yellow_cards : row.away_prior_yellow_cards,
      redCards: isHome ? row.home_prior_red_cards : row.away_prior_red_cards,
      tackles: isHome ? row.home_prior_tackles : row.away_prior_tackles,
      xg: isHome ? row.home_prior_xg : row.away_prior_xg,
      attacks: isHome ? row.home_prior_attacks : row.away_prior_attacks,
      dangerousAttacks: isHome
        ? row.home_prior_dangerous_attacks
        : row.away_prior_dangerous_attacks,
      crosses: isHome ? row.home_prior_crosses : row.away_prior_crosses,
      possessionPct: isHome ? row.home_prior_possession_pct : row.away_prior_possession_pct,
    }),
    recent: buildTeamStats({
      shots: isHome ? row.home_recent_shots : row.away_recent_shots,
      shotsOnTarget: isHome ? row.home_recent_shots_on_target : row.away_recent_shots_on_target,
      corners: isHome ? row.home_recent_corners : row.away_recent_corners,
      fouls: isHome ? row.home_recent_fouls : row.away_recent_fouls,
      offsides: isHome ? row.home_recent_offsides : row.away_recent_offsides,
      yellowCards: isHome ? row.home_recent_yellow_cards : row.away_recent_yellow_cards,
      redCards: isHome ? row.home_recent_red_cards : row.away_recent_red_cards,
      tackles: isHome ? row.home_recent_tackles : row.away_recent_tackles,
      xg: isHome ? row.home_recent_xg : row.away_recent_xg,
      attacks: isHome ? row.home_recent_attacks : row.away_recent_attacks,
      dangerousAttacks: isHome
        ? row.home_recent_dangerous_attacks
        : row.away_recent_dangerous_attacks,
      crosses: isHome ? row.home_recent_crosses : row.away_recent_crosses,
      possessionPct: isHome ? row.home_recent_possession_pct : row.away_recent_possession_pct,
    }),
    refereeFactor: buildTeamRefereeFactor(row, side),
  };
}

function buildRefereeContextFromRpcRow(
  row: PredictionFixtureTeamPacksRpcRow,
  context: FixtureContext,
): RefereeContext {
  const teamFactors: RefereeContext['teamFactors'] = {
    [context.homeTeamId]: buildTeamRefereeFactor(row, 'home'),
    [context.awayTeamId]: buildTeamRefereeFactor(row, 'away'),
  };

  const refereeId = asNumberNullable(row.referee_id ?? context.refereeId);
  const matchesCount = Math.max(asNumber(row.referee_matches_count, 0), 0);
  const baseFouls = asNumberNullable(row.referee_base_fouls_total);
  const baseYellows = asNumberNullable(row.referee_base_yellow_cards_total);
  const baseReds = asNumberNullable(row.referee_base_red_cards_total);

  if (
    refereeId === null ||
    matchesCount <= 0 ||
    (baseFouls === null && baseYellows === null && baseReds === null)
  ) {
    return { pack: null, teamFactors };
  }

  const base: RefereePack['base'] = {};
  setIfNumber(base, 'fouls_total', baseFouls);
  setIfNumber(base, 'yellow_cards_total', baseYellows);
  setIfNumber(base, 'red_cards_total', baseReds);

  const teamAdjusted: RefereePack['teamAdjusted'] = {};
  setIfNumber(
    teamAdjusted,
    'fouls_total',
    asNumberNullable(row.referee_team_adjusted_fouls_total) ?? baseFouls,
  );
  setIfNumber(
    teamAdjusted,
    'yellow_cards_total',
    asNumberNullable(row.referee_team_adjusted_yellow_cards_total) ?? baseYellows,
  );
  setIfNumber(
    teamAdjusted,
    'red_cards_total',
    asNumberNullable(row.referee_team_adjusted_red_cards_total) ?? baseReds,
  );

  return {
    teamFactors,
    pack: {
      refereeId,
      refereeName: resolveRefereeDisplayName(context.refereeCommonName),
      matchesCount,
      base,
      teamAdjusted,
    },
  };
}

async function fetchFixtureTeamPacksReadModel(
  client: SupabaseClientType,
  context: FixtureContext,
  payload: FixturePredictionPayload,
): Promise<PredictionFixtureTeamPacksReadModel> {
  const rpcClient = resolveRpcClient(client);
  if (!rpcClient) {
    const message = `[${SCOPE}] get_prediction_fixture_team_packs rpc unavailable`;
    logger.error(message);
    throw new PredictionFixtureTeamPacksError('rpc-unavailable', message);
  }

  const { data, error } = await rpcClient.rpc('get_prediction_fixture_team_packs', {
    p_fixture_id: context.fixtureId,
  });

  if (error) {
    logger.error(`[${SCOPE}] get_prediction_fixture_team_packs rpc error`, error);
    throw new PredictionFixtureTeamPacksError(
      'rpc-error',
      `[${SCOPE}] Errore RPC get_prediction_fixture_team_packs`,
      { cause: error },
    );
  }

  const parsed = PredictionFixtureTeamPacksRpcRowsSchema.safeParse(Array.isArray(data) ? data : []);
  if (!parsed.success) {
    logger.error(
      `[${SCOPE}] get_prediction_fixture_team_packs rpc validation error`,
      parsed.error.issues,
    );
    throw new PredictionFixtureTeamPacksError(
      'validation-error',
      `[${SCOPE}] Risposta RPC get_prediction_fixture_team_packs non valida`,
      { cause: parsed.error },
    );
  }

  const row = parsed.data[0];
  if (!row) {
    const message = `[${SCOPE}] RPC get_prediction_fixture_team_packs vuota per fixture ${context.fixtureId}`;
    logger.error(message);
    throw new PredictionFixtureTeamPacksError('validation-error', message);
  }

  const rpcFixtureId = asNumberNullable(row.fixture_id);
  const rpcLeagueId = asNumberNullable(row.league_id);
  const rpcHomeTeamId = asNumberNullable(row.home_team_id);
  const rpcAwayTeamId = asNumberNullable(row.away_team_id);

  if (
    rpcFixtureId !== context.fixtureId ||
    rpcLeagueId !== context.leagueId ||
    rpcHomeTeamId !== context.homeTeamId ||
    rpcAwayTeamId !== context.awayTeamId
  ) {
    logger.error(`[${SCOPE}] get_prediction_fixture_team_packs rpc mismatch`, {
      fixtureId: context.fixtureId,
      rpcFixtureId,
      leagueId: context.leagueId,
      rpcLeagueId,
      homeTeamId: context.homeTeamId,
      rpcHomeTeamId,
      awayTeamId: context.awayTeamId,
      rpcAwayTeamId,
    });
    throw new PredictionFixtureTeamPacksError(
      'validation-error',
      `[${SCOPE}] Risposta RPC get_prediction_fixture_team_packs incoerente`,
    );
  }

  const homePack = buildTeamPackFromRpcRow({
    row,
    side: 'home',
    teamId: context.homeTeamId,
    teamName: payload.homeTeam.name,
  });
  const awayPack = buildTeamPackFromRpcRow({
    row,
    side: 'away',
    teamId: context.awayTeamId,
    teamName: payload.awayTeam.name,
  });

  return {
    homePack,
    awayPack,
    refereeContext: buildRefereeContextFromRpcRow(row, context),
  };
}

function buildPlayerRateStats(metrics: {
  shots?: unknown;
  shotsOnTarget?: unknown;
  keyPasses?: unknown;
  tackles?: unknown;
  fouls?: unknown;
  foulsDrawn?: unknown;
  interceptions?: unknown;
  passes?: unknown;
  successfulDribbles?: unknown;
  duelsWon?: unknown;
  aerialsWon?: unknown;
  offsides?: unknown;
  yellowCards?: unknown;
  saves?: unknown;
  xg?: unknown;
  xa?: unknown;
}): PlayerPack['priorPer90'] {
  const out: PlayerPack['priorPer90'] = {};
  setIfNumber(out, 'shots', asNumberNullable(metrics.shots));
  setIfNumber(out, 'shots_on_target', asNumberNullable(metrics.shotsOnTarget));
  setIfNumber(out, 'key_passes', asNumberNullable(metrics.keyPasses));
  setIfNumber(out, 'tackles', asNumberNullable(metrics.tackles));
  setIfNumber(out, 'fouls', asNumberNullable(metrics.fouls));
  setIfNumber(out, 'fouls_drawn', asNumberNullable(metrics.foulsDrawn));
  setIfNumber(out, 'interceptions', asNumberNullable(metrics.interceptions));
  setIfNumber(out, 'passes', asNumberNullable(metrics.passes));
  setIfNumber(out, 'successful_dribbles', asNumberNullable(metrics.successfulDribbles));
  setIfNumber(out, 'duels_won', asNumberNullable(metrics.duelsWon));
  setIfNumber(out, 'aerials_won', asNumberNullable(metrics.aerialsWon));
  setIfNumber(out, 'offsides', asNumberNullable(metrics.offsides));
  setIfNumber(out, 'yellow_cards', asNumberNullable(metrics.yellowCards));
  setIfNumber(out, 'saves', asNumberNullable(metrics.saves));
  setIfNumber(out, 'xg', asNumberNullable(metrics.xg));
  setIfNumber(out, 'xa', asNumberNullable(metrics.xa));
  return out;
}

function buildPlayerPctStats(accuratePassPct: unknown): PlayerPack['priorPct'] {
  const out: PlayerPack['priorPct'] = {};
  setIfNumber(out, 'accurate_pass_pct', asNumberNullable(accuratePassPct));
  return out;
}

function buildPlayerPackFromRpcRow(params: {
  row: PredictionFixturePlayerPacksRpcRow;
  teamNameById: Record<number, string>;
  refereeFactorsByTeam: RefereeContext['teamFactors'];
}): PlayerPack {
  const { row, teamNameById, refereeFactorsByTeam } = params;
  const playerId = asNumber(row.player_id, 0);
  const teamId = asNumber(row.team_id, 0);
  const playerName = row.player_name.trim() || `Player ${playerId}`;
  const playerImagePath = normalizeImagePath(row.player_image_path);
  const refereeFactors = refereeFactorsByTeam[teamId];

  return {
    playerId,
    playerName,
    ...(playerImagePath ? { playerImagePath } : {}),
    teamId,
    teamName: teamNameById[teamId] ?? `Team ${teamId}`,
    isGoalkeeper: row.is_goalkeeper,
    ...(row.position_group ? { positionGroup: row.position_group } : {}),
    sampleMatches: Math.max(0, asNumber(row.recent_sample_matches, 0)),
    expectedMinutes: clamp(
      asNumberNullable(row.recent_expected_minutes) ??
        fallbackExpectedMinutes({
          playerId,
          playerName,
          teamId,
          teamName: teamNameById[teamId] ?? `Team ${teamId}`,
          isStarter: row.is_starter,
          isGoalkeeper: row.is_goalkeeper,
        }),
      20,
      90,
    ),
    priorPer90: buildPlayerRateStats({
      shots: row.prior_shots_per90,
      shotsOnTarget: row.prior_shots_on_target_per90,
      keyPasses: row.prior_key_passes_per90,
      tackles: row.prior_tackles_per90,
      fouls: row.prior_fouls_per90,
      foulsDrawn: row.prior_fouls_drawn_per90,
      interceptions: row.prior_interceptions_per90,
      passes: row.prior_passes_per90,
      successfulDribbles: row.prior_successful_dribbles_per90,
      duelsWon: row.prior_duels_won_per90,
      aerialsWon: row.prior_aerials_won_per90,
      offsides: row.prior_offsides_per90,
      yellowCards: row.prior_yellow_cards_per90,
      saves: row.prior_saves_per90,
      xg: row.prior_xg_per90,
      xa: row.prior_xa_per90,
    }),
    recentPer90: buildPlayerRateStats({
      shots: row.recent_shots_per90,
      shotsOnTarget: row.recent_shots_on_target_per90,
      keyPasses: row.recent_key_passes_per90,
      tackles: row.recent_tackles_per90,
      fouls: row.recent_fouls_per90,
      foulsDrawn: row.recent_fouls_drawn_per90,
      interceptions: row.recent_interceptions_per90,
      passes: row.recent_passes_per90,
      successfulDribbles: row.recent_successful_dribbles_per90,
      duelsWon: row.recent_duels_won_per90,
      aerialsWon: row.recent_aerials_won_per90,
      offsides: row.recent_offsides_per90,
      yellowCards: row.recent_yellow_cards_per90,
      saves: row.recent_saves_per90,
      xg: row.recent_xg_per90,
      xa: row.recent_xa_per90,
    }),
    priorPct: buildPlayerPctStats(row.prior_accurate_pass_pct),
    recentPct: buildPlayerPctStats(row.recent_accurate_pass_pct),
    ...(refereeFactors
      ? {
          refereeFactor: {
            fouls: refereeFactors.fouls,
            yellow_cards: refereeFactors.yellow_cards,
          },
        }
      : {}),
  };
}

async function fetchFixturePlayerPacksReadModel(
  client: SupabaseClientType,
  context: FixtureContext,
  params: {
    teamNameById: Record<number, string>;
    refereeFactorsByTeam: RefereeContext['teamFactors'];
  },
): Promise<PredictionFixturePlayerPacksReadModel> {
  const rpcClient = resolveRpcClient(client);
  if (!rpcClient) {
    const message = `[${SCOPE}] get_prediction_fixture_player_packs rpc unavailable`;
    logger.error(message);
    throw new PredictionFixturePlayerPacksError('rpc-unavailable', message);
  }

  const { data, error } = await rpcClient.rpc('get_prediction_fixture_player_packs', {
    p_fixture_id: context.fixtureId,
    p_recent_match_limit: PLAYER_RECENT_MATCHES,
    p_prior_match_limit: PLAYER_PRIOR_MATCHES,
  });

  if (error) {
    logger.error(`[${SCOPE}] get_prediction_fixture_player_packs rpc error`, error);
    throw new PredictionFixturePlayerPacksError(
      'rpc-error',
      `[${SCOPE}] Errore RPC get_prediction_fixture_player_packs`,
      { cause: error },
    );
  }

  const parsed = PredictionFixturePlayerPacksRpcRowsSchema.safeParse(
    Array.isArray(data) ? data : [],
  );
  if (!parsed.success) {
    logger.error(
      `[${SCOPE}] get_prediction_fixture_player_packs rpc validation error`,
      parsed.error.issues,
    );
    throw new PredictionFixturePlayerPacksError(
      'validation-error',
      `[${SCOPE}] Risposta RPC get_prediction_fixture_player_packs non valida`,
      { cause: parsed.error },
    );
  }

  for (const row of parsed.data) {
    const rpcFixtureId = asNumberNullable(row.fixture_id);
    const rpcLeagueId = asNumberNullable(row.league_id);
    const rpcHomeTeamId = asNumberNullable(row.home_team_id);
    const rpcAwayTeamId = asNumberNullable(row.away_team_id);
    const rpcTeamId = asNumberNullable(row.team_id);

    if (
      rpcFixtureId !== context.fixtureId ||
      rpcLeagueId !== context.leagueId ||
      rpcHomeTeamId !== context.homeTeamId ||
      rpcAwayTeamId !== context.awayTeamId ||
      (rpcTeamId !== context.homeTeamId && rpcTeamId !== context.awayTeamId)
    ) {
      logger.error(`[${SCOPE}] get_prediction_fixture_player_packs rpc mismatch`, {
        fixtureId: context.fixtureId,
        rpcFixtureId,
        leagueId: context.leagueId,
        rpcLeagueId,
        homeTeamId: context.homeTeamId,
        rpcHomeTeamId,
        awayTeamId: context.awayTeamId,
        rpcAwayTeamId,
        teamId: rpcTeamId,
      });
      throw new PredictionFixturePlayerPacksError(
        'validation-error',
        `[${SCOPE}] Risposta RPC get_prediction_fixture_player_packs incoerente`,
      );
    }
  }

  return {
    playerPacks: parsed.data.map((row) =>
      buildPlayerPackFromRpcRow({
        row,
        teamNameById: params.teamNameById,
        refereeFactorsByTeam: params.refereeFactorsByTeam,
      }),
    ),
  };
}

function resolveRefereeDisplayName(commonName?: string | null) {
  const normalized = typeof commonName === 'string' ? commonName.trim() : '';
  if (!normalized) {
    return lp('card.prediction.refereeFallbackName', "L'arbitro");
  }

  const tokens = normalized.split(/\s+/).filter(Boolean);
  if (!tokens.length) {
    return lp('card.prediction.refereeFallbackName', "L'arbitro");
  }

  let start = tokens.length - 1;
  while (start > 0 && REFEREE_SURNAME_PREFIXES.has(tokens[start - 1]?.toLowerCase() ?? '')) {
    start -= 1;
  }

  return tokens.slice(start).join(' ');
}

export async function getFixturePredictionCards(
  payload: FixturePredictionPayload,
  opt?: { client?: SupabaseClientType },
) {
  const startedAt = Date.now();
  const marketLikeTelemetry = createMarketLikeTelemetryCollector();
  const client = getClientOrThrow(opt?.client);
  const context = await resolveFixtureContext(client, payload);

  const teamNameById: Record<number, string> = {
    [context.homeTeamId]: payload.homeTeam.name,
    [context.awayTeamId]: payload.awayTeam.name,
  };

  const { homePack, awayPack, refereeContext } = await fetchFixtureTeamPacksReadModel(
    client,
    context,
    payload,
  );
  const { playerPacks } = await fetchFixturePlayerPacksReadModel(client, context, {
    teamNameById,
    refereeFactorsByTeam: refereeContext.teamFactors,
  });
  const matchPack = buildMatchTotalsPack(context, homePack, awayPack);

  const cards = [
    ...generateTeamPredictionCards({
      fixtureId: context.fixtureId,
      team: homePack,
      onMarketLikeTelemetry: marketLikeTelemetry.consume,
    }),
    ...generateTeamPredictionCards({
      fixtureId: context.fixtureId,
      team: awayPack,
      onMarketLikeTelemetry: marketLikeTelemetry.consume,
    }),
    ...playerPacks.flatMap((player) =>
      generatePlayerPredictionCards({
        fixtureId: context.fixtureId,
        player,
        onMarketLikeTelemetry: marketLikeTelemetry.consume,
      }),
    ),
    ...(refereeContext.pack
      ? generateRefereePredictionCards({
          fixtureId: context.fixtureId,
          referee: refereeContext.pack,
          onMarketLikeTelemetry: marketLikeTelemetry.consume,
        })
      : []),
    ...generateMatchPredictionCards({
      fixtureId: context.fixtureId,
      match: matchPack,
      onMarketLikeTelemetry: marketLikeTelemetry.consume,
    }),
  ];

  const nonZeroProbability = cards.filter((card) => roundProbability(card.prob) > 0);
  const calibration = await calibratePredictionCards(client, nonZeroProbability);
  const ranked = limitPredictionCards(
    compressPredictionCards(sortPredictionCards(calibration.cards)),
  );
  const finalPicks = selectFinalPredictions(ranked, undefined, {
    minProb: SELECTOR_P_MIN,
    minConfidence: SELECTOR_C_MIN,
    minScore: SELECTOR_SCORE_MIN,
    deltaFromBest: SELECTOR_DELTA_FROM_BEST,
    diversityLambda: SELECTOR_DIVERSITY_LAMBDA,
    maxSafety: SELECTOR_MAX_SAFETY,
    softMaxByScope: { team: 2, player: 2, referee: 1, match: 2 },
    scopePenaltyWeight: 0.2,
  });

  const emissionIdByCardId = await persistPredictionEmissions(
    client,
    context.fixtureId,
    finalPicks,
  );
  const settled = isFinalFixtureStatus(context.status)
    ? await settleFinalFixturePredictions(client, context, finalPicks)
    : finalPicks;
  await persistPredictionSettlements(client, context.fixtureId, settled, emissionIdByCardId);

  track('Leagues.Predictions.Fixture.Success', {
    fixtureId: context.fixtureId,
    count: settled.length,
    rawCards: cards.length,
    calibratedCards: calibration.stats.calibrated,
    calibratedPct: Number(calibration.stats.calibratedPct.toFixed(4)),
    fallbackCalibrationRate: Number(calibration.stats.fallbackRate.toFixed(4)),
    marketLikeSkippedByTolerance: marketLikeTelemetry.skippedByTolerance,
    marketLikeSelectedLineDistribution: marketLikeTelemetry.lineDistribution,
    playersConsidered: playerPacks.length,
    durationMs: Date.now() - startedAt,
  });

  return settled;
}

export async function backfillCompletedLeaguePredictions(
  leagueIdInput: number,
  opt?: {
    client?: SupabaseClientType;
    maxFixtures?: number;
    concurrency?: number;
  },
) {
  const client = getClientOrThrow(opt?.client);
  const leagueId = Math.trunc(Number(leagueIdInput));
  if (!Number.isFinite(leagueId) || leagueId <= 0) {
    return { processed: 0, generated: 0, skipped: 0, failed: 0 };
  }

  const maxFixtures = clamp(Math.trunc(opt?.maxFixtures ?? 1200), 1, 5000);
  const concurrency = clamp(Math.trunc(opt?.concurrency ?? 5), 1, 12);

  const { data: fixturesRaw } = await client
    .from('fixtures')
    .select('id, league_id, home_team_id, away_team_id, referee_id')
    .eq('league_id', leagueId)
    .in('status', Array.from(FINAL_STATUSES))
    .order('id', { ascending: false })
    .limit(maxFixtures);

  const fixtures = (Array.isArray(fixturesRaw) ? fixturesRaw : []) as Array<{
    id?: number | null;
    league_id?: number | null;
    home_team_id?: number | null;
    away_team_id?: number | null;
    referee_id?: number | null;
  }>;

  if (!fixtures.length) {
    return { processed: 0, generated: 0, skipped: 0, failed: 0 };
  }

  const fixtureIds = fixtures
    .map((row) => asNumberNullable(row.id))
    .filter((value): value is number => value !== null);
  const [emittedFixtureIds, settledFixtureIds] = await Promise.all([
    fetchEmittedFixtureIds(client, fixtureIds),
    fetchSettledFixtureIds(client, fixtureIds),
  ]);

  const pending = fixtures.filter((fixture) => {
    const fixtureId = asNumberNullable(fixture.id);
    return (
      fixtureId !== null && (!emittedFixtureIds.has(fixtureId) || !settledFixtureIds.has(fixtureId))
    );
  });

  if (!pending.length) {
    return { processed: 0, generated: 0, skipped: fixtures.length, failed: 0 };
  }

  const teamIds = uniqNumbers(
    pending.flatMap((fixture) => [
      asNumber(fixture.home_team_id, 0),
      asNumber(fixture.away_team_id, 0),
    ]),
  );
  const refereeIds = uniqNumbers(pending.map((fixture) => asNumber(fixture.referee_id, 0)));
  const [teamsById, refereesById] = await Promise.all([
    fetchTeamsById(client, teamIds),
    fetchRefereesById(client, refereeIds),
  ]);

  let processed = 0;
  let generated = 0;
  let failed = 0;
  let skipped = fixtures.length - pending.length;

  await runWithConcurrency(pending, concurrency, async (fixture) => {
    const fixtureId = asNumberNullable(fixture.id);
    const homeTeamId = asNumberNullable(fixture.home_team_id);
    const awayTeamId = asNumberNullable(fixture.away_team_id);
    if (fixtureId === null || homeTeamId === null || awayTeamId === null) {
      skipped += 1;
      return;
    }

    processed += 1;
    const homeTeam = teamsById.get(homeTeamId) ?? {
      id: homeTeamId,
      name: `Team ${homeTeamId}`,
      logo: null,
    };
    const awayTeam = teamsById.get(awayTeamId) ?? {
      id: awayTeamId,
      name: `Team ${awayTeamId}`,
      logo: null,
    };
    const refereeId = asNumberNullable(fixture.referee_id);
    const referee =
      refereeId !== null
        ? {
            id: refereeId,
            commonName: refereesById.get(refereeId) ?? null,
          }
        : null;

    try {
      const cards = await getFixturePredictionCards(
        {
          fixtureId,
          leagueId,
          homeTeam,
          awayTeam,
          referee,
        },
        { client },
      );
      if (cards.length > 0) generated += 1;
    } catch (error) {
      failed += 1;
      track('Leagues.Predictions.Backfill.Error', {
        fixtureId,
        leagueId,
        message: error instanceof Error ? error.message : String(error),
      });
    }
  });

  return { processed, generated, skipped, failed };
}

export async function backfillCompletedPredictionsGlobal(opt?: {
  client?: SupabaseClientType;
  maxLeagues?: number;
  maxFixturesPerLeague?: number;
  leagueConcurrency?: number;
  fixtureConcurrency?: number;
}) {
  const client = getClientOrThrow(opt?.client);
  const maxLeagues = clamp(Math.trunc(opt?.maxLeagues ?? 40), 1, 400);
  const maxFixturesPerLeague = clamp(Math.trunc(opt?.maxFixturesPerLeague ?? 400), 1, 5000);
  const leagueConcurrency = clamp(Math.trunc(opt?.leagueConcurrency ?? 3), 1, 12);
  const fixtureConcurrency = clamp(Math.trunc(opt?.fixtureConcurrency ?? 5), 1, 12);
  const discoverLimit = clamp(maxLeagues * 200, maxLeagues, 20000);

  const { data: leagueRowsRaw } = await client
    .from('fixtures')
    .select('league_id')
    .in('status', Array.from(FINAL_STATUSES))
    .order('id', { ascending: false })
    .limit(discoverLimit);

  const leagueRows = (Array.isArray(leagueRowsRaw) ? leagueRowsRaw : []) as Array<{
    league_id?: number | null;
  }>;

  const leagueIds = uniqNumbers(leagueRows.map((row) => asNumber(row.league_id, 0))).slice(
    0,
    maxLeagues,
  );
  if (!leagueIds.length) {
    return {
      leagues: 0,
      failedLeagues: 0,
      processed: 0,
      generated: 0,
      skipped: 0,
      failed: 0,
    };
  }

  let failedLeagues = 0;
  let processed = 0;
  let generated = 0;
  let skipped = 0;
  let failed = 0;

  await runWithConcurrency(leagueIds, leagueConcurrency, async (leagueId) => {
    try {
      const result = await backfillCompletedLeaguePredictions(leagueId, {
        client,
        maxFixtures: maxFixturesPerLeague,
        concurrency: fixtureConcurrency,
      });
      processed += result.processed;
      generated += result.generated;
      skipped += result.skipped;
      failed += result.failed;
    } catch (error) {
      failedLeagues += 1;
      track('Leagues.Predictions.Backfill.Global.Error', {
        leagueId,
        message: error instanceof Error ? error.message : String(error),
      });
    }
  });

  return {
    leagues: leagueIds.length,
    failedLeagues,
    processed,
    generated,
    skipped,
    failed,
  };
}

async function resolveFixtureContext(
  client: SupabaseClientType,
  payload: FixturePredictionPayload,
): Promise<FixtureContext> {
  const { data } = await client
    .from('fixtures')
    .select('id, league_id, season_id, home_team_id, away_team_id, referee_id, date, status')
    .eq('id', payload.fixtureId)
    .maybeSingle();

  const row = (data ?? null) as {
    id?: number | null;
    league_id?: number | null;
    season_id?: number | null;
    home_team_id?: number | null;
    away_team_id?: number | null;
    referee_id?: number | null;
    date?: string | null;
    status?: string | null;
  } | null;

  const fixtureId = asNumber(row?.id, payload.fixtureId);
  const leagueId = asNumber(row?.league_id, payload.leagueId);

  const homeTeamId = asNumber(row?.home_team_id, payload.homeTeam.id);
  const awayTeamId = asNumber(row?.away_team_id, payload.awayTeam.id);
  const refereeId = asNumberNullable(row?.referee_id ?? payload.referee?.id ?? null);

  if (!Number.isFinite(leagueId) || leagueId <= 0) {
    throw new Error(`[${SCOPE}] leagueId not available for fixture ${fixtureId}`);
  }

  return {
    fixtureId,
    leagueId,
    seasonId: asNumberNullable(row?.season_id ?? null),
    date: typeof row?.date === 'string' ? row.date : null,
    status: typeof row?.status === 'string' ? row.status : null,
    homeTeamId,
    awayTeamId,
    refereeId,
    refereeCommonName:
      typeof payload.referee?.commonName === 'string' && payload.referee.commonName.trim()
        ? payload.referee.commonName.trim()
        : null,
  };
}

function buildMatchTotalsPack(
  context: FixtureContext,
  homePack: TeamPack,
  awayPack: TeamPack,
): MatchPack {
  const priorHomeCards = sumMaybe(homePack.prior.yellow_cards, homePack.prior.red_cards);
  const priorAwayCards = sumMaybe(awayPack.prior.yellow_cards, awayPack.prior.red_cards);
  const recentHomeCards = sumMaybe(homePack.recent.yellow_cards, homePack.recent.red_cards);
  const recentAwayCards = sumMaybe(awayPack.recent.yellow_cards, awayPack.recent.red_cards);

  const base: MatchPack['base'] = {};
  setIfNumber(base, 'shots_total', sumMaybe(homePack.prior.shots, awayPack.prior.shots));
  setIfNumber(
    base,
    'shots_on_target_total',
    sumMaybe(homePack.prior.shots_on_target, awayPack.prior.shots_on_target),
  );
  setIfNumber(base, 'corners_total', sumMaybe(homePack.prior.corners, awayPack.prior.corners));
  setIfNumber(base, 'fouls_total', sumMaybe(homePack.prior.fouls, awayPack.prior.fouls));
  setIfNumber(base, 'offsides_total', sumMaybe(homePack.prior.offsides, awayPack.prior.offsides));
  setIfNumber(base, 'cards_total', sumMaybe(priorHomeCards, priorAwayCards));
  setIfNumber(base, 'tackles_total', sumMaybe(homePack.prior.tackles, awayPack.prior.tackles));

  const teamAdjusted: MatchPack['teamAdjusted'] = {};
  setIfNumber(teamAdjusted, 'shots_total', sumMaybe(homePack.recent.shots, awayPack.recent.shots));
  setIfNumber(
    teamAdjusted,
    'shots_on_target_total',
    sumMaybe(homePack.recent.shots_on_target, awayPack.recent.shots_on_target),
  );
  setIfNumber(
    teamAdjusted,
    'corners_total',
    sumMaybe(homePack.recent.corners, awayPack.recent.corners),
  );
  setIfNumber(teamAdjusted, 'fouls_total', sumMaybe(homePack.recent.fouls, awayPack.recent.fouls));
  setIfNumber(
    teamAdjusted,
    'offsides_total',
    sumMaybe(homePack.recent.offsides, awayPack.recent.offsides),
  );
  setIfNumber(teamAdjusted, 'cards_total', sumMaybe(recentHomeCards, recentAwayCards));
  setIfNumber(
    teamAdjusted,
    'tackles_total',
    sumMaybe(homePack.recent.tackles, awayPack.recent.tackles),
  );

  return {
    matchId: context.fixtureId,
    matchLabel: `${homePack.teamName} vs ${awayPack.teamName}`,
    sampleMatches: Math.max(homePack.sampleMatches, awayPack.sampleMatches, 1),
    base,
    teamAdjusted,
  };
}

async function resolveFixturePlayers(
  client: SupabaseClientType,
  context: FixtureContext,
  teamNameById: Record<number, string>,
): Promise<PlayerCandidate[]> {
  const teamIds = [context.homeTeamId, context.awayTeamId];

  const { data: lineupRowsRaw } = await client
    .from('lineups')
    .select(
      'player_id, team_id, type_id, player:players(id, display_name, name, image_path, position_id)',
    )
    .eq('fixture_id', context.fixtureId)
    .in('team_id', teamIds);

  const lineupRows = (Array.isArray(lineupRowsRaw) ? lineupRowsRaw : []) as PlayerLineupRow[];

  const fromLineups = normalizeLineupCandidates({
    rows: lineupRows,
    teamIds,
    teamNameById,
    maxPerTeam: MAX_PLAYERS_PER_TEAM_FROM_LINEUP,
  });

  if (fromLineups.length > 0) return fromLineups;

  let fallbackQuery = client
    .from('player_general_stats_per90')
    .select(
      'player_id, team_id, minutes_played, season_id, saves_per90, shots_total_per90, shots_on_target_per90, key_passes_per90, tackles_per90, fouls_per90, fouls_drawn_per90, interceptions_per90, passes_per90, accurate_passes_percentage_per90, successful_dribbles_per90, duels_won_per90, aerials_won_per90, offsides_per90, yellow_cards_per90, expected_goals_per90, expected_assists_per90, player:players(id, display_name, name, image_path, position_id)',
    )
    .eq('league_id', context.leagueId)
    .in('team_id', teamIds)
    .order('minutes_played', { ascending: false })
    .limit(80);

  if (context.seasonId) {
    fallbackQuery = fallbackQuery.eq('season_id', context.seasonId);
  }

  const { data: per90RowsRaw } = await fallbackQuery;
  const per90Rows = (Array.isArray(per90RowsRaw) ? per90RowsRaw : []) as PlayerPer90Row[];

  const byTeam = new Map<number, PlayerCandidate[]>();
  for (const teamId of teamIds) byTeam.set(teamId, []);

  for (const row of per90Rows) {
    const teamId = asNumberNullable(row.team_id);
    const playerId = asNumberNullable(row.player_id);
    if (teamId === null || playerId === null || !byTeam.has(teamId)) continue;

    const current = byTeam.get(teamId) ?? [];
    if (current.some((item) => item.playerId === playerId)) continue;

    current.push({
      playerId,
      playerName: pickPlayerName(row.player, playerId),
      playerImagePath: normalizeImagePath(row.player?.image_path),
      teamId,
      teamName: teamNameById[teamId] ?? `Team ${teamId}`,
      isStarter: false,
      isGoalkeeper: isGoalkeeperCandidate({
        positionId: asNumberNullable(row.player?.position_id),
        savesPer90: asNumberNullable(row.saves_per90),
      }),
      positionGroup: resolvePlayerPositionGroup(
        asNumberNullable(row.player?.position_id),
        isGoalkeeperCandidate({
          positionId: asNumberNullable(row.player?.position_id),
          savesPer90: asNumberNullable(row.saves_per90),
        }),
      ),
    });

    byTeam.set(teamId, current);
  }

  const fallback: PlayerCandidate[] = [];
  for (const teamId of teamIds) {
    const rows = byTeam.get(teamId) ?? [];
    fallback.push(...rows.slice(0, MAX_PLAYERS_PER_TEAM_FALLBACK));
  }

  return fallback;
}

async function buildPlayerPacks(
  client: SupabaseClientType,
  params: {
    context: FixtureContext;
    candidates: PlayerCandidate[];
    refereeFactorsByTeam: RefereeContext['teamFactors'];
  },
): Promise<PlayerPack[]> {
  const { context, candidates, refereeFactorsByTeam } = params;
  if (!candidates.length) return [];

  const [priorByCandidate, recentByCandidate] = await Promise.all([
    fetchPlayersPriorByCandidate(client, { context, candidates }),
    fetchPlayersRecentByCandidate(client, { context, candidates }),
  ]);

  return candidates.map((candidate) => {
    const candidateKey = playerCandidateKey(candidate.playerId, candidate.teamId);
    const prior = priorByCandidate.get(candidateKey) ?? { priorPer90: {}, priorPct: {} };
    const recent = recentByCandidate.get(candidateKey) ?? {
      sampleMatches: 0,
      expectedMinutes: fallbackExpectedMinutes(candidate),
      recentPer90: {},
      recentPct: {},
    };
    const refereeFactors = refereeFactorsByTeam[candidate.teamId];

    return {
      playerId: candidate.playerId,
      playerName: candidate.playerName,
      ...(candidate.playerImagePath ? { playerImagePath: candidate.playerImagePath } : {}),
      teamId: candidate.teamId,
      teamName: candidate.teamName,
      isGoalkeeper: candidate.isGoalkeeper,
      ...(candidate.positionGroup ? { positionGroup: candidate.positionGroup } : {}),
      sampleMatches: recent.sampleMatches,
      expectedMinutes: recent.expectedMinutes,
      priorPer90: prior.priorPer90,
      recentPer90: recent.recentPer90,
      priorPct: prior.priorPct,
      recentPct: recent.recentPct,
      ...(refereeFactors
        ? {
            refereeFactor: {
              fouls: refereeFactors.fouls,
              yellow_cards: refereeFactors.yellow_cards,
            },
          }
        : {}),
    };
  });
}

async function fetchPlayersPriorByCandidate(
  client: SupabaseClientType,
  params: {
    context: FixtureContext;
    candidates: PlayerCandidate[];
  },
): Promise<
  Map<string, { priorPer90: PlayerPack['priorPer90']; priorPct: PlayerPack['priorPct'] }>
> {
  const { candidates, context } = params;
  if (!candidates.length) return new Map();

  const historical = await fetchPlayersRecentByCandidate(client, {
    context,
    candidates,
    maxMatches: PLAYER_PRIOR_MATCHES,
  });
  const out = new Map<
    string,
    {
      priorPer90: PlayerPack['priorPer90'];
      priorPct: PlayerPack['priorPct'];
    }
  >();

  for (const [key, value] of historical) {
    out.set(key, {
      priorPer90: value.recentPer90,
      priorPct: value.recentPct,
    });
  }

  return out;
}

async function fetchPlayersRecentByCandidate(
  client: SupabaseClientType,
  params: {
    context: FixtureContext;
    candidates: PlayerCandidate[];
    maxMatches?: number;
  },
): Promise<
  Map<
    string,
    {
      sampleMatches: number;
      expectedMinutes: number;
      recentPer90: PlayerPack['recentPer90'];
      recentPct: PlayerPack['recentPct'];
    }
  >
> {
  const { context, candidates } = params;
  if (!candidates.length) return new Map();
  const maxMatches = Math.max(1, Math.trunc(params.maxMatches ?? PLAYER_RECENT_MATCHES));

  const playerIds = uniqNumbers(candidates.map((candidate) => candidate.playerId));
  const teamIds = uniqNumbers(candidates.map((candidate) => candidate.teamId));
  const candidateKeys = new Set(
    candidates.map((candidate) => playerCandidateKey(candidate.playerId, candidate.teamId)),
  );
  const playerIdChunks = chunkNumbers(playerIds, IN_QUERY_CHUNK_SIZE);
  const rowCollections = await Promise.all(
    playerIdChunks.map(async (playerChunk) => {
      const chunkLimit = Math.max(
        playerChunk.length * maxMatches * PLAYER_RECENT_QUERY_MULTIPLIER,
        maxMatches * 16,
      );
      let query = client
        .from('player_stats_match')
        .select(
          'player_id, player_team_id, fixture_id, updated_at, minutes_played, shots_total, shots_on_target, key_passes, tackles, fouls, fouls_drawn, interceptions, passes, accurate_passes_percentage, successful_dribbles, duels_won, aerials_won, offsides, yellow_cards, saves, expected_goals, expected_assists, fixture:fixtures!inner(date, league_id, season_id)',
        )
        .in('player_id', playerChunk)
        .in('player_team_id', teamIds)
        .eq('fixtures.league_id', context.leagueId)
        .order('updated_at', { ascending: false })
        .limit(chunkLimit);

      if (context.seasonId) {
        query = query.eq('fixtures.season_id', context.seasonId);
      }
      if (context.date) {
        query = query.lt('fixtures.date', context.date);
      }

      const { data } = await query;

      return (Array.isArray(data) ? data : []) as PlayerRecentRow[];
    }),
  );
  const rows = rowCollections
    .flat()
    .sort((left, right) => getRecentRowSortTime(right) - getRecentRowSortTime(left));
  const rowsByCandidate = new Map<string, PlayerRecentRow[]>();

  for (const row of rows) {
    const playerId = asNumberNullable(row.player_id);
    const teamId = asNumberNullable(row.player_team_id);
    if (playerId === null || teamId === null) continue;

    const key = playerCandidateKey(playerId, teamId);
    if (!candidateKeys.has(key)) continue;

    const bucket = rowsByCandidate.get(key) ?? [];
    if (bucket.length >= maxMatches) continue;
    bucket.push(row);
    rowsByCandidate.set(key, bucket);
  }

  const out = new Map<
    string,
    {
      sampleMatches: number;
      expectedMinutes: number;
      recentPer90: PlayerPack['recentPer90'];
      recentPct: PlayerPack['recentPct'];
    }
  >();

  for (const [key, candidateRows] of rowsByCandidate) {
    out.set(key, summarizeRecentRows(candidateRows));
  }

  return out;
}

async function settleFinalFixturePredictions(
  client: SupabaseClientType,
  context: FixtureContext,
  cards: ReturnType<typeof sortPredictionCards>,
) {
  if (!cards.length) return cards;

  const { data: matchStatsRaw } = await client
    .from('match_statistics')
    .select(
      'fixture_id, shots_home, shots_away, shots_on_target_home, shots_on_target_away, corners_home, corners_away, fouls_home, fouls_away, offsides_home, offsides_away, yellow_cards_home, yellow_cards_away, red_cards_home, red_cards_away, tackles_home, tackles_away, possession_home, possession_away',
    )
    .eq('fixture_id', context.fixtureId)
    .maybeSingle();

  const matchStats = (matchStatsRaw ?? null) as MatchStatRow | null;
  if (!matchStats) {
    return cards.map((card) => ({
      ...card,
      settledOutcome: 'void' as const,
    }));
  }

  const playerRowsByKey = await fetchFixturePlayerStatsByKey(client, context, cards);

  return cards.map((card) => {
    const actual = resolveSettledActualValue({
      card,
      context,
      matchStats,
      playerRowsByKey,
    });
    const settlement = resolveSettlementOutcome({
      direction: card.direction,
      line: card.line,
      actual,
    });

    return {
      ...card,
      settledOutcome: settlement.outcome,
      ...(typeof settlement.settledValue === 'number'
        ? { settledValue: settlement.settledValue }
        : {}),
    };
  });
}

async function persistPredictionEmissions(
  client: SupabaseClientType,
  fixtureId: number,
  cards: PredictionCard[],
) {
  type EmissionsSelectByCardIdQuery = PromiseLike<{ data?: unknown[] | null }> & {
    eq: (
      column: string,
      value: number,
    ) => {
      in: (column: string, values: string[]) => Promise<{ data?: unknown[] | null }>;
    };
  };

  type EmissionsInsertSelectResult = {
    data?: unknown[] | null;
    error: { message: string } | null;
  };

  const dynamicClient = client as unknown as {
    from: (relation: string) => {
      select: (...args: unknown[]) => EmissionsSelectByCardIdQuery;
      insert: (values: unknown[]) => {
        select: (...args: unknown[]) => Promise<EmissionsInsertSelectResult>;
      };
    };
  };
  const out = new Map<string, number>();
  if (!cards.length) return out;

  const cardIds = cards.map((card) => card.id);
  const cardIdChunks = chunkStrings(cardIds, IN_QUERY_CHUNK_SIZE);

  try {
    for (const chunk of cardIdChunks) {
      const { data } = await dynamicClient
        .from('prediction_emissions')
        .select('id, card_id')
        .eq('fixture_id', fixtureId)
        .in('card_id', chunk);

      const rows = (Array.isArray(data) ? data : []) as Array<{
        id?: number | null;
        card_id?: string | null;
      }>;
      for (const row of rows) {
        const emissionId = asNumberNullable(row.id);
        const cardId = typeof row.card_id === 'string' ? row.card_id : null;
        if (emissionId === null || !cardId) continue;
        out.set(cardId, emissionId);
      }
    }

    const pendingCards = cards.filter((card) => !out.has(card.id));
    const toInsert = pendingCards.map((card) =>
      buildPredictionEmissionInsertRow(fixtureId, card, true),
    );

    if (!toInsert.length) return out;

    let { data: insertedRaw, error: insertError = null } = await dynamicClient
      .from('prediction_emissions')
      .insert(toInsert)
      .select('id, card_id');

    if (insertError && shouldFallbackToLegacyEmissionInsert(insertError.message)) {
      const legacyRows = pendingCards.map((card) =>
        buildPredictionEmissionInsertRow(fixtureId, card, false),
      );
      const legacyInsert = await dynamicClient
        .from('prediction_emissions')
        .insert(legacyRows)
        .select('id, card_id');
      insertedRaw = legacyInsert.data;
      insertError = legacyInsert.error;
    }

    if (insertError) {
      track('Leagues.Predictions.Persistence.Warning', {
        fixtureId,
        stage: 'emissions_insert',
        message: insertError.message,
      });
      return out;
    }

    const inserted = (Array.isArray(insertedRaw) ? insertedRaw : []) as Array<{
      id?: number | null;
      card_id?: string | null;
    }>;
    for (const row of inserted) {
      const emissionId = asNumberNullable(row.id);
      const cardId = typeof row.card_id === 'string' ? row.card_id : null;
      if (emissionId === null || !cardId) continue;
      out.set(cardId, emissionId);
    }
  } catch (error) {
    track('Leagues.Predictions.Persistence.Warning', {
      fixtureId,
      stage: 'emissions_catch',
      message: error instanceof Error ? error.message : String(error),
    });
  }

  return out;
}

async function persistPredictionSettlements(
  client: SupabaseClientType,
  fixtureId: number,
  cards: PredictionCard[],
  emissionIdByCardId: Map<string, number>,
) {
  const dynamicClient = client as unknown as {
    from: (relation: string) => {
      upsert: (
        values: unknown[],
        options?: { onConflict?: string },
      ) => Promise<{ error: { message: string } | null }>;
    };
  };
  if (!cards.length || !emissionIdByCardId.size) return;

  const rows = cards
    .map((card) => {
      if (!card.settledOutcome) return null;
      const emissionId = emissionIdByCardId.get(card.id);
      if (typeof emissionId !== 'number') return null;
      return {
        fixture_id: fixtureId,
        emission_id: emissionId,
        outcome: card.settledOutcome,
        ...(typeof card.settledValue === 'number' ? { settled_value: card.settledValue } : {}),
        ...(typeof computeProfitPerUnit(card) === 'number'
          ? { profit_per_unit: computeProfitPerUnit(card) }
          : {}),
      };
    })
    .filter(
      (
        row,
      ): row is {
        fixture_id: number;
        emission_id: number;
        outcome: 'win' | 'loss' | 'void';
        settled_value?: number;
        profit_per_unit?: number;
      } => row !== null,
    );

  if (!rows.length) return;

  try {
    const { error } = await dynamicClient
      .from('prediction_settlements')
      .upsert(rows, { onConflict: 'emission_id' });

    if (error) {
      track('Leagues.Predictions.Persistence.Warning', {
        fixtureId,
        stage: 'settlements_upsert',
        message: error.message,
      });
    }
  } catch (error) {
    track('Leagues.Predictions.Persistence.Warning', {
      fixtureId,
      stage: 'settlements_catch',
      message: error instanceof Error ? error.message : String(error),
    });
  }
}

function getCardDecimalOdds(card: PredictionCard): number | null {
  const maybeOdds = (card as PredictionCard & { oddsDecimal?: number | null }).oddsDecimal;
  return typeof maybeOdds === 'number' && Number.isFinite(maybeOdds) && maybeOdds > 1
    ? maybeOdds
    : null;
}

function buildPredictionEmissionInsertRow(
  fixtureId: number,
  card: PredictionCard,
  includeCalibrationColumns: boolean,
) {
  const baseRow = {
    fixture_id: fixtureId,
    card_id: card.id,
    scope: card.scope,
    market_key: card.marketKey,
    entity_id: card.entityId,
    ...(typeof card.teamId === 'number' ? { team_id: card.teamId } : {}),
    ...(card.side ? { side: card.side } : {}),
    direction: card.direction,
    line: card.line,
    expected: card.expected,
    prob: card.prob,
    confidence: card.confidence,
    ...(typeof getCardDecimalOdds(card) === 'number'
      ? { odds_decimal: getCardDecimalOdds(card) }
      : {}),
    meta: {
      title: card.title,
      subtitle: card.subtitle,
      tags: card.tags,
      reasons: card.reasons,
    },
  };

  if (!includeCalibrationColumns) return baseRow;
  return {
    ...baseRow,
    prob_raw: typeof card.probRaw === 'number' ? card.probRaw : card.prob,
    prob_cal: card.prob,
    ...(typeof card.calibratorId === 'number' ? { calibrator_id: card.calibratorId } : {}),
  };
}

function shouldFallbackToLegacyEmissionInsert(message: string) {
  const normalized = String(message ?? '').toLowerCase();
  return (
    normalized.includes('column') &&
    (normalized.includes('prob_raw') ||
      normalized.includes('prob_cal') ||
      normalized.includes('calibrator_id'))
  );
}

function computeProfitPerUnit(card: PredictionCard): number | null {
  if (!card.settledOutcome) return null;
  if (card.settledOutcome === 'void') return 0;

  const odds = getCardDecimalOdds(card);
  if (odds === null) return null;

  return card.settledOutcome === 'win' ? odds - 1 : -1;
}

async function fetchEmittedFixtureIds(client: SupabaseClientType, fixtureIds: number[]) {
  const out = new Set<number>();
  if (!fixtureIds.length) return out;

  type FixtureIdSelectQuery = {
    in: (column: string, values: number[]) => Promise<{ data?: unknown[] | null }>;
  };

  const dynamicClient = client as unknown as {
    from: (relation: string) => {
      select: (...args: unknown[]) => FixtureIdSelectQuery;
    };
  };

  const chunks = chunkNumbers(fixtureIds, IN_QUERY_CHUNK_SIZE);
  for (const chunk of chunks) {
    const { data } = await dynamicClient
      .from('prediction_emissions')
      .select('fixture_id')
      .in('fixture_id', chunk);

    const rows = (Array.isArray(data) ? data : []) as Array<{ fixture_id?: number | null }>;
    for (const row of rows) {
      const fixtureId = asNumberNullable(row.fixture_id);
      if (fixtureId !== null) out.add(fixtureId);
    }
  }

  return out;
}

async function fetchSettledFixtureIds(client: SupabaseClientType, fixtureIds: number[]) {
  const out = new Set<number>();
  if (!fixtureIds.length) return out;

  type FixtureIdSelectQuery = {
    in: (column: string, values: number[]) => Promise<{ data?: unknown[] | null }>;
  };

  const dynamicClient = client as unknown as {
    from: (relation: string) => {
      select: (...args: unknown[]) => FixtureIdSelectQuery;
    };
  };

  const chunks = chunkNumbers(fixtureIds, IN_QUERY_CHUNK_SIZE);
  for (const chunk of chunks) {
    const { data } = await dynamicClient
      .from('prediction_settlements')
      .select('fixture_id')
      .in('fixture_id', chunk);

    const rows = (Array.isArray(data) ? data : []) as Array<{ fixture_id?: number | null }>;
    for (const row of rows) {
      const fixtureId = asNumberNullable(row.fixture_id);
      if (fixtureId !== null) out.add(fixtureId);
    }
  }

  return out;
}

async function fetchTeamsById(client: SupabaseClientType, teamIds: number[]) {
  const out = new Map<number, { id: number; name: string; logo?: string | null }>();
  if (!teamIds.length) return out;

  const chunks = chunkNumbers(teamIds, IN_QUERY_CHUNK_SIZE);
  for (const chunk of chunks) {
    const { data } = await client.from('teams').select('id, name, logo').in('id', chunk);
    const rows = (Array.isArray(data) ? data : []) as Array<{
      id?: number | null;
      name?: string | null;
      logo?: string | null;
    }>;
    for (const row of rows) {
      const id = asNumberNullable(row.id);
      if (id === null) continue;
      out.set(id, {
        id,
        name: typeof row.name === 'string' && row.name.trim() ? row.name : `Team ${id}`,
        logo: typeof row.logo === 'string' && row.logo.trim() ? row.logo.trim() : null,
      });
    }
  }

  return out;
}

async function fetchRefereesById(client: SupabaseClientType, refereeIds: number[]) {
  const out = new Map<number, string | null>();
  if (!refereeIds.length) return out;

  const chunks = chunkNumbers(refereeIds, IN_QUERY_CHUNK_SIZE);
  for (const chunk of chunks) {
    const { data } = await client.from('referees').select('id, common_name').in('id', chunk);
    const rows = (Array.isArray(data) ? data : []) as Array<{
      id?: number | null;
      common_name?: string | null;
    }>;
    for (const row of rows) {
      const id = asNumberNullable(row.id);
      if (id === null) continue;
      const name =
        typeof row.common_name === 'string' && row.common_name.trim() ? row.common_name : null;
      out.set(id, name);
    }
  }

  return out;
}

async function runWithConcurrency<T>(
  items: T[],
  concurrency: number,
  worker: (item: T) => Promise<void>,
) {
  if (!items.length) return;

  const safeConcurrency = clamp(Math.trunc(concurrency), 1, Math.max(1, items.length));
  let cursor = 0;

  const runners = Array.from({ length: safeConcurrency }).map(async () => {
    while (true) {
      const index = cursor;
      cursor += 1;
      if (index >= items.length) break;
      const item = items[index];
      if (item === undefined) continue;
      await worker(item);
    }
  });

  await Promise.all(runners);
}

async function fetchFixturePlayerStatsByKey(
  client: SupabaseClientType,
  context: FixtureContext,
  cards: PredictionCard[],
) {
  const playerCards = cards.filter((card) => card.scope === 'player');
  if (!playerCards.length) return new Map<string, PlayerRecentRow>();

  const playerIds = uniqNumbers(playerCards.map((card) => card.entityId));
  const playerIdChunks = chunkNumbers(playerIds, IN_QUERY_CHUNK_SIZE);
  const rowsCollections = await Promise.all(
    playerIdChunks.map(async (chunk) => {
      const { data } = await client
        .from('player_stats_match')
        .select(
          'player_id, player_team_id, fixture_id, minutes_played, shots_total, shots_on_target, key_passes, tackles, fouls, fouls_drawn, interceptions, passes, successful_dribbles, duels_won, aerials_won, offsides, yellow_cards, saves, expected_goals, expected_assists',
        )
        .eq('fixture_id', context.fixtureId)
        .in('player_id', chunk);
      return (Array.isArray(data) ? data : []) as PlayerRecentRow[];
    }),
  );

  const out = new Map<string, PlayerRecentRow>();
  for (const row of rowsCollections.flat()) {
    const playerId = asNumberNullable(row.player_id);
    const teamId = asNumberNullable(row.player_team_id);
    if (playerId === null || teamId === null) continue;
    out.set(playerCandidateKey(playerId, teamId), row);
  }
  return out;
}

// Internal-only surface for branch-heavy unit tests.
// Not exported from module barrel.
export const __queriesInternals = {
  resolveFixtureContext,
  buildTeamPackFromRpcRow,
  buildMatchTotalsPack,
  buildRefereeContextFromRpcRow,
  fetchFixtureTeamPacksReadModel,
  buildPlayerPackFromRpcRow,
  fetchFixturePlayerPacksReadModel,
  resolveFixturePlayers,
  buildPlayerPacks,
  fetchPlayersPriorByCandidate,
  fetchPlayersRecentByCandidate,
  settleFinalFixturePredictions,
  persistPredictionEmissions,
  persistPredictionSettlements,
  buildPredictionEmissionInsertRow,
  shouldFallbackToLegacyEmissionInsert,
  computeProfitPerUnit,
  fetchEmittedFixtureIds,
  fetchSettledFixtureIds,
  fetchTeamsById,
  fetchRefereesById,
  runWithConcurrency,
  fetchFixturePlayerStatsByKey,
  resolveRefereeDisplayName,
};
