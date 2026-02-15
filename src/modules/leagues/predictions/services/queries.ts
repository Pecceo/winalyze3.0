// File: src/modules/leagues/predictions/services/queries.ts
// Description: Supabase queries + orchestration for fixture-level prediction cards.

import { track } from '@/core/analytics';
import { getSupabaseClient, type SupabaseClientType } from '@/core/supabase';

import type { FixturePredictionPayload } from '../types';

import { calibratePredictionCards } from './calibratorStore';
import {
  type MarketLikeSelectionTelemetry,
  generatePlayerPredictionCards,
  generateRefereePredictionCards,
  generateTeamPredictionCards,
  sortPredictionCards,
  type PredictionCard,
  type PlayerPack,
  type RefereePack,
  type TeamPack,
} from './engine';
import { resolveSettlementOutcome } from './queries.settlement';
import { selectFinalPredictions } from './selector';

const SCOPE = 'leagues.predictions';
const RECENT_MATCHES = 12;
const TEAM_PRIOR_MATCHES = 32;
const PLAYER_RECENT_MATCHES = 10;
const PLAYER_PRIOR_MATCHES = 28;
const PLAYER_RECENT_QUERY_MULTIPLIER = 6;
const IN_QUERY_CHUNK_SIZE = 160;
const MAX_PLAYERS_PER_TEAM_FROM_LINEUP = 11;
const MAX_PLAYERS_PER_TEAM_FALLBACK = 8;
const FINAL_STATUSES = new Set(['FT', 'AET', 'PEN']);
const GK_POSITION_ID = 24;
const SELECTOR_P_MIN = 0.58;
const SELECTOR_C_MIN = 60;
const SELECTOR_SCORE_MIN = 0.62;
const SELECTOR_DELTA_FROM_BEST = 0.08;
const SELECTOR_DIVERSITY_LAMBDA = 0.35;
const SELECTOR_MAX_SAFETY = 50;

type FixtureContext = {
  fixtureId: number;
  leagueId: number;
  seasonId: number | null;
  date: string | null;
  status: string | null;
  homeTeamId: number;
  awayTeamId: number;
  refereeId: number | null;
};

type TeamFixtureRow = {
  id?: number | null;
  home_team_id?: number | null;
  away_team_id?: number | null;
  date?: string | null;
};

type MatchStatRow = {
  fixture_id?: number | null;
  shots_home?: number | null;
  shots_away?: number | null;
  shots_on_target_home?: number | null;
  shots_on_target_away?: number | null;
  corners_home?: number | null;
  corners_away?: number | null;
  fouls_home?: number | null;
  fouls_away?: number | null;
  offsides_home?: number | null;
  offsides_away?: number | null;
  yellow_cards_home?: number | null;
  yellow_cards_away?: number | null;
  red_cards_home?: number | null;
  red_cards_away?: number | null;
  tackles_home?: number | null;
  tackles_away?: number | null;
  expected_goals_home?: number | null;
  expected_goals_away?: number | null;
  attacks_home?: number | null;
  attacks_away?: number | null;
  dangerous_attacks_home?: number | null;
  dangerous_attacks_away?: number | null;
  total_crosses_home?: number | null;
  total_crosses_away?: number | null;
  possession_home?: number | null;
  possession_away?: number | null;
};

type PlayerLineupRow = {
  player_id?: number | null;
  team_id?: number | null;
  type_id?: number | null;
  player?: {
    id?: number | null;
    display_name?: string | null;
    name?: string | null;
    image_path?: string | null;
    position_id?: number | null;
  } | null;
};

type PlayerPer90Row = {
  player_id?: number | null;
  team_id?: number | null;
  minutes_played?: number | null;
  season_id?: number | null;
  shots_total_per90?: number | null;
  shots_on_target_per90?: number | null;
  key_passes_per90?: number | null;
  tackles_per90?: number | null;
  fouls_per90?: number | null;
  passes_per90?: number | null;
  accurate_passes_percentage_per90?: number | null;
  yellow_cards_per90?: number | null;
  saves_per90?: number | null;
  expected_goals_per90?: number | null;
  player?: {
    id?: number | null;
    display_name?: string | null;
    name?: string | null;
    image_path?: string | null;
    position_id?: number | null;
  } | null;
};

type PlayerRecentRow = {
  player_id?: number | null;
  player_team_id?: number | null;
  fixture_id?: number | null;
  fixture?: {
    date?: string | null;
  } | null;
  updated_at?: string | null;
  minutes_played?: number | null;
  shots_total?: number | null;
  shots_on_target?: number | null;
  key_passes?: number | null;
  tackles?: number | null;
  fouls?: number | null;
  passes?: number | null;
  accurate_passes_percentage?: number | null;
  yellow_cards?: number | null;
  saves?: number | null;
  expected_goals?: number | null;
};

type PlayerCandidate = {
  playerId: number;
  playerName: string;
  playerImagePath?: string | null;
  teamId: number;
  teamName: string;
  isStarter: boolean;
  isGoalkeeper: boolean;
};

type RefereeContext = {
  pack: RefereePack | null;
  teamFactors: Record<number, { fouls: number; yellow_cards: number; red_cards: number }>;
};

function getClientOrThrow(client?: SupabaseClientType) {
  const resolved = client ?? getSupabaseClient();
  if (!resolved) {
    throw new Error(`[${SCOPE}] Supabase client not initialized`);
  }
  return resolved;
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

  const refereeContext = await buildRefereeContext(client, context);

  const [homePack, awayPack, playerCandidates] = await Promise.all([
    buildTeamPack(client, {
      context,
      teamId: context.homeTeamId,
      teamName: payload.homeTeam.name,
      side: 'home',
      ...(refereeContext.teamFactors[context.homeTeamId]
        ? { refereeFactors: refereeContext.teamFactors[context.homeTeamId] }
        : {}),
    }),
    buildTeamPack(client, {
      context,
      teamId: context.awayTeamId,
      teamName: payload.awayTeam.name,
      side: 'away',
      ...(refereeContext.teamFactors[context.awayTeamId]
        ? { refereeFactors: refereeContext.teamFactors[context.awayTeamId] }
        : {}),
    }),
    resolveFixturePlayers(client, context, teamNameById),
  ]);

  const playerPacks = await buildPlayerPacks(client, {
    context,
    candidates: playerCandidates,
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
  ];
  cards.push(
    ...generateRefereePredictionCards({
      fixtureId: context.fixtureId,
      referee: matchPack,
      onMarketLikeTelemetry: marketLikeTelemetry.consume,
    }),
  );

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
    softMaxByScope: { team: 16, player: 24, referee: 10 },
    scopePenaltyWeight: 0.12,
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
    playersConsidered: playerCandidates.length,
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
  };
}

async function buildTeamPack(
  client: SupabaseClientType,
  params: {
    context: FixtureContext;
    teamId: number;
    teamName: string;
    side: 'home' | 'away';
    refereeFactors?: { fouls: number; yellow_cards: number; red_cards: number };
  },
): Promise<TeamPack> {
  const { context, teamId, teamName, side, refereeFactors } = params;

  const prior = await fetchTeamPrior(client, {
    leagueId: context.leagueId,
    seasonId: context.seasonId,
    teamId,
    beforeDateISO: context.date,
  });

  const recent = await fetchTeamRecent(client, {
    leagueId: context.leagueId,
    seasonId: context.seasonId,
    teamId,
    beforeDateISO: context.date,
  });

  return {
    teamId,
    teamName,
    side,
    sampleMatches: recent.sampleMatches,
    prior,
    recent: recent.averages,
    ...(refereeFactors ? { refereeFactor: refereeFactors } : {}),
  };
}

function buildMatchTotalsPack(
  context: FixtureContext,
  homePack: TeamPack,
  awayPack: TeamPack,
): RefereePack {
  const priorHomeCards = sumMaybe(homePack.prior.yellow_cards, homePack.prior.red_cards);
  const priorAwayCards = sumMaybe(awayPack.prior.yellow_cards, awayPack.prior.red_cards);
  const recentHomeCards = sumMaybe(homePack.recent.yellow_cards, homePack.recent.red_cards);
  const recentAwayCards = sumMaybe(awayPack.recent.yellow_cards, awayPack.recent.red_cards);

  const base: RefereePack['base'] = {};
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

  const teamAdjusted: RefereePack['teamAdjusted'] = {};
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
    refereeId: context.fixtureId,
    refereeName: `${homePack.teamName} vs ${awayPack.teamName}`,
    matchesCount: Math.max(homePack.sampleMatches, awayPack.sampleMatches, 1),
    base,
    teamAdjusted,
  };
}

async function fetchTeamPrior(
  client: SupabaseClientType,
  params: {
    leagueId: number;
    seasonId: number | null;
    teamId: number;
    beforeDateISO: string | null;
  },
): Promise<TeamPack['prior']> {
  const historical = await fetchTeamHistoricalAverages(client, {
    leagueId: params.leagueId,
    seasonId: params.seasonId,
    teamId: params.teamId,
    beforeDateISO: params.beforeDateISO,
    maxMatches: TEAM_PRIOR_MATCHES,
  });
  return historical.averages;
}

async function fetchTeamRecent(
  client: SupabaseClientType,
  params: {
    leagueId: number;
    seasonId: number | null;
    teamId: number;
    beforeDateISO: string | null;
  },
): Promise<{
  sampleMatches: number;
  averages: TeamPack['recent'];
}> {
  return fetchTeamHistoricalAverages(client, {
    leagueId: params.leagueId,
    seasonId: params.seasonId,
    teamId: params.teamId,
    beforeDateISO: params.beforeDateISO,
    maxMatches: RECENT_MATCHES,
  });
}

async function fetchTeamHistoricalAverages(
  client: SupabaseClientType,
  params: {
    leagueId: number;
    seasonId: number | null;
    teamId: number;
    beforeDateISO: string | null;
    maxMatches: number;
  },
): Promise<{
  sampleMatches: number;
  averages: TeamPack['recent'];
}> {
  const { leagueId, seasonId, teamId, beforeDateISO, maxMatches } = params;
  const safeMaxMatches = Math.max(1, Math.trunc(maxMatches));

  let fixturesQuery = client
    .from('fixtures')
    .select('id, home_team_id, away_team_id, date')
    .eq('league_id', leagueId)
    .or(buildFixtureTeamOrFilter(teamId))
    .order('date', { ascending: false })
    .limit(safeMaxMatches);

  if (seasonId) {
    fixturesQuery = fixturesQuery.eq('season_id', seasonId);
  }
  if (beforeDateISO) {
    fixturesQuery = fixturesQuery.lt('date', beforeDateISO);
  }

  const { data: fixtureRowsRaw } = await fixturesQuery;
  const fixtureRows = (Array.isArray(fixtureRowsRaw) ? fixtureRowsRaw : []) as TeamFixtureRow[];

  const fixtureIds = fixtureRows
    .map((row) => asNumberNullable(row.id))
    .filter((id): id is number => id !== null);
  const sideByFixture = new Map<number, 'home' | 'away'>();

  for (const row of fixtureRows) {
    const fixtureId = asNumberNullable(row.id);
    if (fixtureId === null) continue;
    if (asNumberNullable(row.home_team_id) === teamId) {
      sideByFixture.set(fixtureId, 'home');
    } else if (asNumberNullable(row.away_team_id) === teamId) {
      sideByFixture.set(fixtureId, 'away');
    }
  }

  if (fixtureIds.length === 0) {
    return { sampleMatches: 0, averages: {} };
  }

  const { data: statsRowsRaw } = await client
    .from('match_statistics')
    .select(
      'fixture_id, shots_home, shots_away, shots_on_target_home, shots_on_target_away, corners_home, corners_away, fouls_home, fouls_away, offsides_home, offsides_away, yellow_cards_home, yellow_cards_away, red_cards_home, red_cards_away, tackles_home, tackles_away, expected_goals_home, expected_goals_away, attacks_home, attacks_away, dangerous_attacks_home, dangerous_attacks_away, total_crosses_home, total_crosses_away, possession_home, possession_away',
    )
    .in('fixture_id', fixtureIds);

  const statsRows = (Array.isArray(statsRowsRaw) ? statsRowsRaw : []) as MatchStatRow[];
  const totals = {
    shots: 0,
    shots_on_target: 0,
    corners: 0,
    fouls: 0,
    offsides: 0,
    yellow_cards: 0,
    red_cards: 0,
    tackles: 0,
    xg: 0,
    attacks: 0,
    dangerous_attacks: 0,
    crosses: 0,
    possession_pct: 0,
  };

  let sample = 0;

  for (const row of statsRows) {
    const fixtureId = asNumberNullable(row.fixture_id);
    if (fixtureId === null) continue;
    const side = sideByFixture.get(fixtureId);
    if (!side) continue;

    const pick = (homeVal: number | null | undefined, awayVal: number | null | undefined) =>
      side === 'home' ? asNumber(homeVal, 0) : asNumber(awayVal, 0);

    totals.shots += pick(row.shots_home, row.shots_away);
    totals.shots_on_target += pick(row.shots_on_target_home, row.shots_on_target_away);
    totals.corners += pick(row.corners_home, row.corners_away);
    totals.fouls += pick(row.fouls_home, row.fouls_away);
    totals.offsides += pick(row.offsides_home, row.offsides_away);
    totals.yellow_cards += pick(row.yellow_cards_home, row.yellow_cards_away);
    totals.red_cards += pick(row.red_cards_home, row.red_cards_away);
    totals.tackles += pick(row.tackles_home, row.tackles_away);
    totals.xg += pick(row.expected_goals_home, row.expected_goals_away);
    totals.attacks += pick(row.attacks_home, row.attacks_away);
    totals.dangerous_attacks += pick(row.dangerous_attacks_home, row.dangerous_attacks_away);
    totals.crosses += pick(row.total_crosses_home, row.total_crosses_away);
    totals.possession_pct += pick(row.possession_home, row.possession_away);
    sample += 1;
  }

  if (sample === 0) {
    return { sampleMatches: 0, averages: {} };
  }

  return {
    sampleMatches: sample,
    averages: {
      shots: totals.shots / sample,
      shots_on_target: totals.shots_on_target / sample,
      corners: totals.corners / sample,
      fouls: totals.fouls / sample,
      offsides: totals.offsides / sample,
      yellow_cards: totals.yellow_cards / sample,
      red_cards: totals.red_cards / sample,
      tackles: totals.tackles / sample,
      xg: totals.xg / sample,
      attacks: totals.attacks / sample,
      dangerous_attacks: totals.dangerous_attacks / sample,
      crosses: totals.crosses / sample,
      possession_pct: totals.possession_pct / sample,
    },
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
      'player_id, team_id, minutes_played, season_id, saves_per90, player:players(id, display_name, name, image_path, position_id)',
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

function normalizeLineupCandidates(params: {
  rows: PlayerLineupRow[];
  teamIds: number[];
  teamNameById: Record<number, string>;
  maxPerTeam: number;
}): PlayerCandidate[] {
  const { rows, teamIds, teamNameById, maxPerTeam } = params;
  const normalized: PlayerCandidate[] = [];

  for (const row of rows) {
    const teamId = asNumberNullable(row.team_id);
    const playerId = asNumberNullable(row.player_id ?? row.player?.id);
    if (teamId === null || playerId === null || !teamIds.includes(teamId)) continue;

    normalized.push({
      playerId,
      playerName: pickPlayerName(row.player, playerId),
      playerImagePath: normalizeImagePath(row.player?.image_path),
      teamId,
      teamName: teamNameById[teamId] ?? `Team ${teamId}`,
      isStarter: asNumber(row.type_id, 0) === 11,
      isGoalkeeper: isGoalkeeperCandidate({
        positionId: asNumberNullable(row.player?.position_id),
      }),
    });
  }

  if (!normalized.length) return [];

  const hasStarters = normalized.some((row) => row.isStarter);
  const source = hasStarters ? normalized.filter((row) => row.isStarter) : normalized;

  const dedupByTeamPlayer = new Map<string, PlayerCandidate>();
  for (const row of source) {
    const key = `${row.teamId}:${row.playerId}`;
    if (!dedupByTeamPlayer.has(key)) dedupByTeamPlayer.set(key, row);
  }

  const compacted = Array.from(dedupByTeamPlayer.values());
  const out: PlayerCandidate[] = [];

  for (const teamId of teamIds) {
    const teamRows = compacted.filter((row) => row.teamId === teamId).slice(0, maxPerTeam);
    out.push(...teamRows);
  }

  return out;
}

function pickPlayerName(
  player:
    | {
        id?: number | null;
        display_name?: string | null;
        name?: string | null;
      }
    | null
    | undefined,
  playerId: number,
) {
  const display = player?.display_name?.trim();
  if (display) return display;
  const name = player?.name?.trim();
  if (name) return name;
  return `Player ${playerId}`;
}

function normalizeImagePath(imagePath: unknown) {
  if (typeof imagePath !== 'string') return null;
  const normalized = imagePath.trim();
  return normalized.length > 0 ? normalized : null;
}

function isGoalkeeperCandidate(params: { positionId?: number | null; savesPer90?: number | null }) {
  const { positionId, savesPer90 } = params;
  if (positionId === GK_POSITION_ID) return true;
  if (Number.isFinite(savesPer90) && Number(savesPer90) >= 0.35) return true;
  return false;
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
          'player_id, player_team_id, fixture_id, updated_at, minutes_played, shots_total, shots_on_target, key_passes, tackles, fouls, passes, accurate_passes_percentage, yellow_cards, saves, expected_goals, fixture:fixtures!inner(date, league_id, season_id)',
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

function summarizeRecentRows(rows: PlayerRecentRow[]) {
  const sampleMatches = rows.length;

  const minutesValues = rows
    .map((row) => asNumberNullable(row.minutes_played))
    .filter((value): value is number => value !== null && value > 0);

  const expectedMinutes = clamp(average(minutesValues) ?? 72, 20, 90);

  const totals = {
    minutes: minutesValues.reduce((sum, value) => sum + value, 0),
    shots: 0,
    shots_on_target: 0,
    key_passes: 0,
    tackles: 0,
    fouls: 0,
    passes: 0,
    yellow_cards: 0,
    saves: 0,
    xg: 0,
  };

  const passPctValues: number[] = [];

  for (const row of rows) {
    totals.shots += asNumber(row.shots_total, 0);
    totals.shots_on_target += asNumber(row.shots_on_target, 0);
    totals.key_passes += asNumber(row.key_passes, 0);
    totals.tackles += asNumber(row.tackles, 0);
    totals.fouls += asNumber(row.fouls, 0);
    totals.passes += asNumber(row.passes, 0);
    totals.yellow_cards += asNumber(row.yellow_cards, 0);
    totals.saves += asNumber(row.saves, 0);
    totals.xg += asNumber(row.expected_goals, 0);

    const passPct = asNumberNullable(row.accurate_passes_percentage);
    if (passPct !== null) passPctValues.push(passPct);
  }

  const recentPer90: PlayerPack['recentPer90'] = {};
  const minutes = totals.minutes;
  if (minutes > 0) {
    recentPer90.shots = per90(totals.shots, minutes);
    recentPer90.shots_on_target = per90(totals.shots_on_target, minutes);
    recentPer90.key_passes = per90(totals.key_passes, minutes);
    recentPer90.tackles = per90(totals.tackles, minutes);
    recentPer90.fouls = per90(totals.fouls, minutes);
    recentPer90.passes = per90(totals.passes, minutes);
    recentPer90.yellow_cards = per90(totals.yellow_cards, minutes);
    recentPer90.saves = per90(totals.saves, minutes);
    recentPer90.xg = per90(totals.xg, minutes);
  }

  const recentPct: PlayerPack['recentPct'] = {};
  const recentPassPct = average(passPctValues);
  if (recentPassPct !== null) recentPct.accurate_pass_pct = recentPassPct;

  return {
    sampleMatches,
    expectedMinutes,
    recentPer90,
    recentPct,
  };
}

function getRecentRowSortTime(row: PlayerRecentRow) {
  const fixtureDateTs = Date.parse(String(row.fixture?.date ?? ''));
  if (Number.isFinite(fixtureDateTs)) return fixtureDateTs;
  const updatedAtTs = Date.parse(String(row.updated_at ?? ''));
  if (Number.isFinite(updatedAtTs)) return updatedAtTs;
  return 0;
}

function fallbackExpectedMinutes(candidate: PlayerCandidate) {
  return candidate.isStarter ? 76 : 58;
}

function playerCandidateKey(playerId: number, teamId: number) {
  return `${teamId}:${playerId}`;
}

async function buildRefereeContext(
  client: SupabaseClientType,
  context: FixtureContext,
): Promise<RefereeContext> {
  const teamFactors: RefereeContext['teamFactors'] = {
    [context.homeTeamId]: { fouls: 1, yellow_cards: 1, red_cards: 1 },
    [context.awayTeamId]: { fouls: 1, yellow_cards: 1, red_cards: 1 },
  };

  if (!context.refereeId) {
    return { pack: null, teamFactors };
  }

  let fixturesQuery = client
    .from('fixtures')
    .select('id, home_team_id, away_team_id, date')
    .eq('referee_id', context.refereeId)
    .eq('league_id', context.leagueId)
    .order('date', { ascending: false })
    .limit(48);

  if (context.seasonId) {
    fixturesQuery = fixturesQuery.eq('season_id', context.seasonId);
  }
  if (context.date) {
    fixturesQuery = fixturesQuery.lt('date', context.date);
  }

  const { data: refereeFixturesRaw } = await fixturesQuery;
  const refereeFixtures = (
    Array.isArray(refereeFixturesRaw) ? refereeFixturesRaw : []
  ) as TeamFixtureRow[];
  const fixtureIds = refereeFixtures
    .map((fixture) => asNumberNullable(fixture.id))
    .filter((fixtureId): fixtureId is number => fixtureId !== null);

  if (fixtureIds.length === 0) {
    return { pack: null, teamFactors };
  }

  const fixtureById = new Map<number, TeamFixtureRow>();
  for (const fixture of refereeFixtures) {
    const fixtureId = asNumberNullable(fixture.id);
    if (fixtureId === null) continue;
    fixtureById.set(fixtureId, fixture);
  }

  const { data: statsRowsRaw } = await client
    .from('match_statistics')
    .select(
      'fixture_id, fouls_home, fouls_away, yellow_cards_home, yellow_cards_away, red_cards_home, red_cards_away',
    )
    .in('fixture_id', fixtureIds);

  const statsRows = (Array.isArray(statsRowsRaw) ? statsRowsRaw : []) as MatchStatRow[];

  const totals = {
    fouls: 0,
    yellow_cards: 0,
    red_cards: 0,
  };

  const teamSamples: Record<
    number,
    { fouls: number[]; yellow_cards: number[]; red_cards: number[] }
  > = {
    [context.homeTeamId]: { fouls: [], yellow_cards: [], red_cards: [] },
    [context.awayTeamId]: { fouls: [], yellow_cards: [], red_cards: [] },
  };

  let matchesCount = 0;
  for (const row of statsRows) {
    const fixtureId = asNumberNullable(row.fixture_id);
    if (fixtureId === null) continue;

    const fixture = fixtureById.get(fixtureId);
    if (!fixture) continue;

    const homeTeamId = asNumberNullable(fixture.home_team_id);
    const awayTeamId = asNumberNullable(fixture.away_team_id);

    const foulsHome = asNumber(row.fouls_home, 0);
    const foulsAway = asNumber(row.fouls_away, 0);
    const yellowsHome = asNumber(row.yellow_cards_home, 0);
    const yellowsAway = asNumber(row.yellow_cards_away, 0);
    const redsHome = asNumber(row.red_cards_home, 0);
    const redsAway = asNumber(row.red_cards_away, 0);

    totals.fouls += foulsHome + foulsAway;
    totals.yellow_cards += yellowsHome + yellowsAway;
    totals.red_cards += redsHome + redsAway;
    matchesCount += 1;

    if (homeTeamId !== null && teamSamples[homeTeamId]) {
      teamSamples[homeTeamId].fouls.push(foulsHome);
      teamSamples[homeTeamId].yellow_cards.push(yellowsHome);
      teamSamples[homeTeamId].red_cards.push(redsHome);
    }
    if (awayTeamId !== null && teamSamples[awayTeamId]) {
      teamSamples[awayTeamId].fouls.push(foulsAway);
      teamSamples[awayTeamId].yellow_cards.push(yellowsAway);
      teamSamples[awayTeamId].red_cards.push(redsAway);
    }
  }

  if (matchesCount === 0) {
    return { pack: null, teamFactors };
  }

  const baseFouls = totals.fouls / matchesCount;
  const baseYellows = totals.yellow_cards / matchesCount;
  const baseReds = totals.red_cards / matchesCount;

  for (const teamId of [context.homeTeamId, context.awayTeamId]) {
    const sample = teamSamples[teamId];
    if (!sample) continue;

    const teamFouls = average(sample.fouls);
    const teamYellows = average(sample.yellow_cards);
    const teamReds = average(sample.red_cards);

    const currentFactor = teamFactors[teamId] ?? { fouls: 1, yellow_cards: 1, red_cards: 1 };
    teamFactors[teamId] = {
      fouls:
        teamFouls !== null && baseFouls > 0
          ? clamp(teamFouls / baseFouls, 0.75, 1.35)
          : currentFactor.fouls,
      yellow_cards:
        teamYellows !== null && baseYellows > 0
          ? clamp(teamYellows / baseYellows, 0.75, 1.35)
          : currentFactor.yellow_cards,
      red_cards:
        teamReds !== null && baseReds > 0
          ? clamp(teamReds / baseReds, 0.6, 1.6)
          : currentFactor.red_cards,
    };
  }

  return { pack: null, teamFactors };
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
  const dynamicClient = client as unknown as {
    from: (relation: string) => {
      select: (...args: unknown[]) => any;
      insert: (values: unknown[]) => any;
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

    let { data: insertedRaw, error: insertError } = await dynamicClient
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

  const dynamicClient = client as unknown as {
    from: (relation: string) => {
      select: (...args: unknown[]) => any;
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

  const dynamicClient = client as unknown as {
    from: (relation: string) => {
      select: (...args: unknown[]) => any;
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
          'player_id, player_team_id, fixture_id, minutes_played, shots_total, shots_on_target, tackles, fouls, passes, yellow_cards, saves',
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

function resolveSettledActualValue(params: {
  card: PredictionCard;
  context: FixtureContext;
  matchStats: MatchStatRow;
  playerRowsByKey: Map<string, PlayerRecentRow>;
}) {
  const { card, context, matchStats, playerRowsByKey } = params;

  if (card.scope === 'referee') {
    const totalCards = sumMaybe(
      sumMaybe(matchStats.yellow_cards_home, matchStats.yellow_cards_away),
      sumMaybe(matchStats.red_cards_home, matchStats.red_cards_away),
    );

    if (card.marketKey === 'match_total_shots') {
      return sumMaybe(matchStats.shots_home, matchStats.shots_away);
    }
    if (card.marketKey === 'match_total_shots_on_target') {
      return sumMaybe(matchStats.shots_on_target_home, matchStats.shots_on_target_away);
    }
    if (card.marketKey === 'match_total_corners') {
      return sumMaybe(matchStats.corners_home, matchStats.corners_away);
    }
    if (card.marketKey === 'match_total_fouls') {
      return sumMaybe(matchStats.fouls_home, matchStats.fouls_away);
    }
    if (card.marketKey === 'match_total_offsides') {
      return sumMaybe(matchStats.offsides_home, matchStats.offsides_away);
    }
    if (card.marketKey === 'match_total_cards') {
      return totalCards;
    }
    if (card.marketKey === 'match_total_tackles') {
      return sumMaybe(matchStats.tackles_home, matchStats.tackles_away);
    }
    return null;
  }

  if (card.scope === 'player') {
    if (typeof card.teamId !== 'number') return null;
    const row = playerRowsByKey.get(playerCandidateKey(card.entityId, card.teamId));
    if (!row) return null;
    if (asNumber(row.minutes_played, 0) <= 0) return null;

    if (card.marketKey === 'player_shots') return asNumberNullable(row.shots_total);
    if (card.marketKey === 'player_shots_on_target') return asNumberNullable(row.shots_on_target);
    if (card.marketKey === 'player_tackles') return asNumberNullable(row.tackles);
    if (card.marketKey === 'player_fouls_committed') return asNumberNullable(row.fouls);
    if (card.marketKey === 'player_passes') return asNumberNullable(row.passes);
    if (card.marketKey === 'player_yellow_card') return asNumberNullable(row.yellow_cards);
    if (card.marketKey === 'player_saves') return asNumberNullable(row.saves);
    return null;
  }

  const side =
    card.teamId === context.homeTeamId
      ? 'home'
      : card.teamId === context.awayTeamId
        ? 'away'
        : null;
  if (!side) return null;

  const pickSideValue = (homeVal: number | null | undefined, awayVal: number | null | undefined) =>
    side === 'home' ? asNumberNullable(homeVal) : asNumberNullable(awayVal);

  if (card.marketKey === 'team_shots')
    return pickSideValue(matchStats.shots_home, matchStats.shots_away);
  if (card.marketKey === 'team_shots_on_target') {
    return pickSideValue(matchStats.shots_on_target_home, matchStats.shots_on_target_away);
  }
  if (card.marketKey === 'team_corners')
    return pickSideValue(matchStats.corners_home, matchStats.corners_away);
  if (card.marketKey === 'team_fouls')
    return pickSideValue(matchStats.fouls_home, matchStats.fouls_away);
  if (card.marketKey === 'team_offsides') {
    return pickSideValue(matchStats.offsides_home, matchStats.offsides_away);
  }
  if (card.marketKey === 'team_cards_yellow') {
    return pickSideValue(matchStats.yellow_cards_home, matchStats.yellow_cards_away);
  }
  if (card.marketKey === 'team_cards_red') {
    return pickSideValue(matchStats.red_cards_home, matchStats.red_cards_away);
  }
  if (card.marketKey === 'team_possession_pct') {
    return pickSideValue(matchStats.possession_home, matchStats.possession_away);
  }
  return null;
}

function isFinalFixtureStatus(status: string | null) {
  const normalized = String(status ?? '')
    .trim()
    .toUpperCase();
  return normalized ? FINAL_STATUSES.has(normalized) : false;
}

function roundProbability(probability: number) {
  return Math.round(clamp(probability, 0, 1) * 100);
}

function createMarketLikeTelemetryCollector() {
  const lineDistribution: Record<string, number> = {};
  let skippedByTolerance = 0;

  return {
    consume: (event: MarketLikeSelectionTelemetry) => {
      if (event.kind === 'skipped_tolerance') {
        skippedByTolerance += 1;
        return;
      }

      const line = typeof event.line === 'number' ? formatTelemetryLine(event.line) : 'na';
      const direction = event.direction ?? 'na';
      const bucket = `${event.marketKey}|${direction}|${line}`;
      lineDistribution[bucket] = (lineDistribution[bucket] ?? 0) + 1;
    },
    get skippedByTolerance() {
      return skippedByTolerance;
    },
    get lineDistribution() {
      return lineDistribution;
    },
  };
}

function formatTelemetryLine(line: number) {
  if (!Number.isFinite(line)) return 'na';
  return (Math.round(line * 10) / 10).toFixed(1);
}

function limitPredictionCards(cards: ReturnType<typeof sortPredictionCards>) {
  const maxTotal = 600;
  const maxPlayer = 420;
  const maxTeam = 140;
  const maxReferee = 40;

  const out: typeof cards = [];
  let playerCount = 0;
  let teamCount = 0;
  let refereeCount = 0;

  for (const card of cards) {
    if (out.length >= maxTotal) break;

    if (card.scope === 'player') {
      if (playerCount >= maxPlayer) continue;
      out.push(card);
      playerCount += 1;
      continue;
    }

    if (card.scope === 'team') {
      if (teamCount >= maxTeam) continue;
      out.push(card);
      teamCount += 1;
      continue;
    }

    if (refereeCount >= maxReferee) continue;
    out.push(card);
    refereeCount += 1;
  }

  return out;
}

function compressPredictionCards(cards: ReturnType<typeof sortPredictionCards>) {
  return cards;
}

function buildFixtureTeamOrFilter(teamId: number) {
  const safeTeamId = Math.trunc(teamId);
  if (!Number.isFinite(safeTeamId) || safeTeamId <= 0) {
    throw new Error(`[${SCOPE}] invalid teamId in fixture filter: ${String(teamId)}`);
  }
  return `home_team_id.eq.${safeTeamId},away_team_id.eq.${safeTeamId}`;
}

function uniqNumbers(values: number[]) {
  const safe = values
    .filter((value) => Number.isFinite(value) && value > 0)
    .map((value) => Math.trunc(value));
  return Array.from(new Set(safe));
}

function chunkNumbers(values: number[], chunkSize: number) {
  if (chunkSize <= 0) return [values];
  const out: number[][] = [];
  for (let index = 0; index < values.length; index += chunkSize) {
    out.push(values.slice(index, index + chunkSize));
  }
  return out;
}

function chunkStrings(values: string[], chunkSize: number) {
  if (chunkSize <= 0) return [values];
  const out: string[][] = [];
  for (let index = 0; index < values.length; index += chunkSize) {
    out.push(values.slice(index, index + chunkSize));
  }
  return out;
}

function sumMaybe(
  left: number | null | undefined,
  right: number | null | undefined,
): number | null {
  const leftValue = asNumberNullable(left);
  const rightValue = asNumberNullable(right);
  if (leftValue === null && rightValue === null) return null;
  return (leftValue ?? 0) + (rightValue ?? 0);
}

function setIfNumber<K extends string>(
  target: Partial<Record<K, number>>,
  key: K,
  value: number | null,
) {
  if (value === null) return;
  target[key] = value;
}

function per90(total: number, minutes: number): number {
  if (!Number.isFinite(minutes) || minutes <= 0) return 0;
  return (total / minutes) * 90;
}

function asNumber(value: unknown, fallback: number): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function asNumberNullable(value: unknown): number | null {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value));
}

function average(values: number[]): number | null {
  if (!values.length) return null;
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}
