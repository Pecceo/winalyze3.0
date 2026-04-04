// File: src/modules/leagues/predictions/services/engine.ts
// Description: Pure prediction engine for leagues/predictions.
// Responsibility: Transform statistical packs into UI-ready prediction cards.

import {
  getPredictionMarketDefinition,
  getPredictionMarketDefinitionsByScope,
} from './marketRegistry';
import type {
  MatchMarketDefinition,
  PlayerMarketDefinition,
  PlayerPositionGroup,
  PredictionScope,
  RefereeMarketDefinition,
  TeamMarketDefinition,
} from './marketRegistry';

export type { PlayerPositionGroup, PredictionScope } from './marketRegistry';

export type TeamSide = 'home' | 'away';

export type TeamMarketKey =
  | 'team_shots'
  | 'team_shots_on_target'
  | 'team_corners'
  | 'team_fouls'
  | 'team_offsides'
  | 'team_cards_yellow'
  | 'team_cards_red'
  | 'team_possession_pct'
  | 'team_xg'
  | 'team_attacks'
  | 'team_dangerous_attacks'
  | 'team_crosses';

export type PlayerMarketKey =
  | 'player_shots'
  | 'player_shots_on_target'
  | 'player_tackles'
  | 'player_fouls_committed'
  | 'player_passes'
  | 'player_yellow_card'
  | 'player_saves'
  | 'player_key_passes'
  | 'player_interceptions'
  | 'player_fouls_drawn'
  | 'player_successful_dribbles'
  | 'player_duels_won'
  | 'player_aerials_won'
  | 'player_offsides'
  | 'player_xg'
  | 'player_xa';

export type RefereeMarketKey =
  | 'ref_match_fouls'
  | 'ref_match_yellow_cards'
  | 'ref_match_red_cards'
  | 'match_total_shots'
  | 'match_total_shots_on_target'
  | 'match_total_corners'
  | 'match_total_fouls'
  | 'match_total_offsides'
  | 'match_total_cards'
  | 'match_total_tackles';

export type MatchMarketKey =
  | 'match_total_shots'
  | 'match_total_shots_on_target'
  | 'match_total_corners'
  | 'match_total_fouls'
  | 'match_total_offsides'
  | 'match_total_cards'
  | 'match_total_tackles';

export type PredictionMarketKey =
  | TeamMarketKey
  | PlayerMarketKey
  | RefereeMarketKey
  | MatchMarketKey;

type ModelKind = 'count' | 'percent';
type TeamStatKey =
  | 'shots'
  | 'shots_on_target'
  | 'corners'
  | 'fouls'
  | 'offsides'
  | 'yellow_cards'
  | 'red_cards'
  | 'tackles'
  | 'xg'
  | 'attacks'
  | 'dangerous_attacks'
  | 'crosses'
  | 'possession_pct';

type PlayerStatKey =
  | 'shots'
  | 'shots_on_target'
  | 'key_passes'
  | 'tackles'
  | 'fouls'
  | 'interceptions'
  | 'fouls_drawn'
  | 'passes'
  | 'accurate_pass_pct'
  | 'yellow_cards'
  | 'saves'
  | 'successful_dribbles'
  | 'duels_won'
  | 'aerials_won'
  | 'offsides'
  | 'xg'
  | 'xa';

type RefStatKey =
  | 'fouls_total'
  | 'yellow_cards_total'
  | 'red_cards_total'
  | 'shots_total'
  | 'shots_on_target_total'
  | 'corners_total'
  | 'offsides_total'
  | 'cards_total'
  | 'tackles_total';

type MatchStatKey =
  | 'shots_total'
  | 'shots_on_target_total'
  | 'corners_total'
  | 'fouls_total'
  | 'offsides_total'
  | 'cards_total'
  | 'tackles_total';
export type PredictionDirection = 'over' | 'under';

export type PredictionCard = {
  id: string;
  scope: PredictionScope | 'team' | 'player' | 'referee' | 'match';
  marketKey: PredictionMarketKey;
  fixtureId: number;
  entityId: number;
  teamId?: number;
  side?: TeamSide;
  direction: PredictionDirection;
  line: number;
  expected: number;
  prob: number;
  probRaw?: number;
  confidence: number;
  calibratorId?: number;
  selectionScore?: number;
  title: string;
  subtitle: string;
  reasons: string[];
  tags: string[];
  playerImagePath?: string | null;
  settledOutcome?: 'win' | 'loss' | 'void';
  settledValue?: number;
};

export type MarketLikeSelectionTelemetry = {
  kind: 'selected' | 'skipped_tolerance';
  scope: PredictionCard['scope'];
  marketKey: PredictionMarketKey;
  expected: number;
  targetProb: number;
  targetTolerance: number;
  direction?: PredictionDirection;
  line?: number;
  prob?: number;
};

type ResolvedMarketLikePolicy = {
  targetProb: number;
  targetTolerance: number;
  minLine: number;
};

export interface TeamPack {
  teamId: number;
  teamName: string;
  side: TeamSide;
  sampleMatches: number;
  prior: Partial<Record<TeamStatKey, number>>;
  recent: Partial<Record<TeamStatKey, number>>;
  refereeFactor?: Partial<Record<'fouls' | 'yellow_cards' | 'red_cards', number>>;
}

export interface PlayerPack {
  playerId: number;
  playerName: string;
  playerImagePath?: string | null;
  teamId: number;
  teamName: string;
  isGoalkeeper?: boolean;
  positionGroup?: PlayerPositionGroup;
  sampleMatches: number;
  expectedMinutes: number;
  priorPer90: Partial<Record<PlayerStatKey, number>>;
  recentPer90: Partial<Record<PlayerStatKey, number>>;
  recentPct: Partial<Record<'accurate_pass_pct', number>>;
  priorPct: Partial<Record<'accurate_pass_pct', number>>;
  refereeFactor?: Partial<Record<'fouls' | 'yellow_cards', number>>;
}

export interface RefereePack {
  refereeId: number;
  refereeName: string;
  matchesCount: number;
  base: Partial<Record<RefStatKey, number>>;
  teamAdjusted: Partial<Record<RefStatKey, number>>;
}

export interface MatchPack {
  matchId: number;
  matchLabel: string;
  sampleMatches: number;
  base: Partial<Record<MatchStatKey, number>>;
  teamAdjusted: Partial<Record<MatchStatKey, number>>;
}

type TeamMarketDef = {
  key: TeamMarketKey;
  model: ModelKind;
  statKey: TeamStatKey;
  label: string;
  lines: number[];
};

type PlayerMarketDef = {
  key: PlayerMarketKey;
  model: ModelKind;
  statKey: PlayerStatKey;
  label: string;
  lines: number[];
};

type RefMarketDef = {
  key: RefereeMarketKey;
  label: string;
  statKey: RefStatKey;
  lines: number[];
};

const TEAM_MARKETS: TeamMarketDef[] = [
  {
    key: 'team_shots',
    model: 'count',
    statKey: 'shots',
    label: 'Tiri squadra',
    lines: [5.5, 7.5, 9.5, 11.5, 13.5, 15.5, 17.5, 19.5],
  },
  {
    key: 'team_shots_on_target',
    model: 'count',
    statKey: 'shots_on_target',
    label: 'Tiri in porta squadra',
    lines: [1.5, 2.5, 3.5, 4.5, 5.5, 6.5, 7.5],
  },
  {
    key: 'team_corners',
    model: 'count',
    statKey: 'corners',
    label: 'Corner squadra',
    lines: [2.5, 3.5, 4.5, 5.5, 6.5, 7.5, 8.5, 9.5],
  },
  {
    key: 'team_fouls',
    model: 'count',
    statKey: 'fouls',
    label: 'Falli squadra',
    lines: [6.5, 8.5, 10.5, 12.5, 14.5, 16.5, 18.5, 20.5, 22.5, 24.5],
  },
  {
    key: 'team_offsides',
    model: 'count',
    statKey: 'offsides',
    label: 'Fuorigioco squadra',
    lines: [0.5, 1.5, 2.5, 3.5],
  },
  {
    key: 'team_cards_yellow',
    model: 'count',
    statKey: 'yellow_cards',
    label: 'Cartellini gialli squadra',
    lines: [1.5, 2.5, 3.5, 4.5],
  },
  {
    key: 'team_cards_red',
    model: 'count',
    statKey: 'red_cards',
    label: 'Cartellini rossi squadra',
    lines: [0.5],
  },
  {
    key: 'team_possession_pct',
    model: 'percent',
    statKey: 'possession_pct',
    label: 'Possesso palla squadra',
    lines: [45, 47, 49, 51, 53, 55, 57, 59, 61],
  },
];

const PLAYER_MARKETS: PlayerMarketDef[] = [
  {
    key: 'player_shots',
    model: 'count',
    statKey: 'shots',
    label: 'Tiri',
    lines: [0.5, 1.5, 2.5, 3.5],
  },
  {
    key: 'player_shots_on_target',
    model: 'count',
    statKey: 'shots_on_target',
    label: 'Tiri in porta',
    lines: [0.5, 1.5, 2.5],
  },
  {
    key: 'player_tackles',
    model: 'count',
    statKey: 'tackles',
    label: 'Contrasti',
    lines: [1.5, 2.5, 3.5],
  },
  {
    key: 'player_fouls_committed',
    model: 'count',
    statKey: 'fouls',
    label: 'Falli commessi',
    lines: [0.5, 1.5, 2.5, 3.5],
  },
  {
    key: 'player_passes',
    model: 'count',
    statKey: 'passes',
    label: 'Passaggi tentati',
    lines: [
      12.5, 15.5, 18.5, 21.5, 24.5, 27.5, 29.5, 32.5, 35.5, 38.5, 41.5, 44.5, 47.5, 50.5, 53.5,
      56.5, 59.5, 62.5, 65.5, 68.5, 71.5, 74.5, 77.5, 80.5,
    ],
  },
  {
    key: 'player_yellow_card',
    model: 'count',
    statKey: 'yellow_cards',
    label: 'Cartellino giallo',
    lines: [0.5],
  },
  {
    key: 'player_saves',
    model: 'count',
    statKey: 'saves',
    label: 'Parate',
    lines: [0.5, 1.5, 2.5, 3.5, 4.5],
  },
];

const REFEREE_MARKETS: RefMarketDef[] = [
  {
    key: 'match_total_shots',
    statKey: 'shots_total',
    label: 'Tiri totali',
    lines: [15.5, 17.5, 19.5, 21.5, 23.5, 25.5, 27.5, 29.5],
  },
  {
    key: 'match_total_shots_on_target',
    statKey: 'shots_on_target_total',
    label: 'Tiri in porta totali',
    lines: [4.5, 5.5, 6.5, 7.5, 8.5, 9.5],
  },
  {
    key: 'match_total_corners',
    statKey: 'corners_total',
    label: 'Corner totali',
    lines: [6.5, 7.5, 8.5, 9.5, 10.5, 11.5, 12.5],
  },
  {
    key: 'match_total_fouls',
    statKey: 'fouls_total',
    label: 'Falli commessi totali',
    lines: [18.5, 20.5, 22.5, 24.5, 26.5, 28.5, 30.5],
  },
  {
    key: 'match_total_offsides',
    statKey: 'offsides_total',
    label: 'Fuorigioco totali',
    lines: [1.5, 2.5, 3.5, 4.5, 5.5],
  },
  {
    key: 'match_total_cards',
    statKey: 'cards_total',
    label: 'Cartellini totali',
    lines: [2.5, 3.5, 4.5, 5.5, 6.5],
  },
  {
    key: 'match_total_tackles',
    statKey: 'tackles_total',
    label: 'Contrasti totali',
    lines: [20.5, 22.5, 24.5, 26.5, 28.5, 30.5, 32.5],
  },
];

const SAFE_MAX_CDF_K = 600;
const MIN_NORMAL_STD = 1e-6;
const LAMBDA_WINDOW_BELOW = 2;
const LAMBDA_WINDOW_ABOVE = 2;
const VALUE_PROBABILITY_THRESHOLD = 0.5;
const LINE_SELECTION_EPSILON = 1e-9;
const MARKET_LIKE_DEFAULT_TARGET_PROB = 0.5;
const MARKET_LIKE_DEFAULT_TOLERANCE = 0.12;
const MARKET_LIKE_DYNAMIC_MIN_LINE_FLOOR = 1.5;
const MARKET_LIKE_TARGET_PROB_OVERRIDES: Partial<Record<PredictionMarketKey, number>> = {
  player_fouls_committed: 0.55,
  player_saves: 0.55,
  match_total_offsides: 0.45,
};

export function generateTeamPredictionCards(params: {
  fixtureId: number;
  team: TeamPack;
  onMarketLikeTelemetry?: (event: MarketLikeSelectionTelemetry) => void;
}): PredictionCard[] {
  const { fixtureId, team, onMarketLikeTelemetry } = params;
  const cards: PredictionCard[] = [];
  const sampleWeight = clamp(team.sampleMatches / 10, 0, 1);

  for (const market of getPredictionMarketDefinitionsByScope(
    'team',
  ) as readonly TeamMarketDefinition[]) {
    const priorVal = safeNum(team.prior[market.statKey as TeamStatKey]);
    const recentVal = safeNum(team.recent[market.statKey as TeamStatKey]);
    const hasPrior = Number.isFinite(priorVal);
    const hasRecent = Number.isFinite(recentVal);
    if (!hasPrior && !hasRecent) continue;

    const minSampleMatches = getMinSampleMatches('team', market.key, market.model);
    const lowSample = team.sampleMatches < minSampleMatches;
    if (lowSample && !hasPrior) continue;

    const expectedRaw = blend(priorVal, recentVal, sampleWeight);

    const refereeFactor =
      market.statKey === 'fouls'
        ? safeNum(team.refereeFactor?.fouls, 1)
        : market.statKey === 'yellow_cards'
          ? safeNum(team.refereeFactor?.yellow_cards, 1)
          : market.statKey === 'red_cards'
            ? safeNum(team.refereeFactor?.red_cards, 1)
            : 1;

    const expected =
      market.model === 'percent'
        ? clamp(expectedRaw, 0, 100)
        : clamp(expectedRaw * refereeFactor, 0, 999);
    const marketLikePolicy = resolveMarketLikePolicy(market.key);
    const lambdaLines = market.lines.filter((line) => line >= market.minLine);
    if (!lambdaLines.length) continue;
    const probabilities =
      market.model === 'count'
        ? probOverLinesCount(expected, lambdaLines, getCountDispersion(market.key))
        : probOverLinesPercent(expected, lambdaLines, team.sampleMatches);
    const candidates = selectDirectionalLineCandidates({
      scope: 'team',
      marketKey: market.key,
      lines: lambdaLines,
      overProbabilities: probabilities,
      marketLikePolicy,
      expected,
      ...(onMarketLikeTelemetry ? { onMarketLikeTelemetry } : {}),
    });
    const reasons = buildTeamReasons({
      team,
      market,
      priorVal,
      recentVal,
      expected,
      refereeFactor,
    });

    for (const candidate of candidates) {
      const { line, prob, direction } = candidate;
      const confidence = computeConfidence({
        hasPrior,
        hasRecent,
        probability: prob,
        sampleMatches: team.sampleMatches,
        hasRefFactor: refereeFactor !== 1,
        refFactorWeight: market.key === 'team_cards_red' ? 0.25 : 1,
      });

      cards.push({
        id: `${market.key}:${fixtureId}:${team.teamId}:${team.side}:${direction}:${line}`,
        scope: 'team',
        marketKey: market.key,
        fixtureId,
        entityId: team.teamId,
        teamId: team.teamId,
        side: team.side,
        direction,
        line,
        expected,
        prob,
        confidence,
        title: `${formatDirectionLabel(direction)} ${formatLine(line, market.model)} ${formatTeamTitleLabel(market.label)} · Prob. ${formatProbability(prob)}`,
        subtitle:
          market.model === 'percent'
            ? `Atteso ${Math.round(expected)}% · Conf ${confidence}%`
            : `Atteso ${formatCount(expected)} · Conf ${confidence}%`,
        reasons,
        tags: [...buildTags(prob, confidence, direction), ...(lowSample ? ['low_sample'] : [])],
      });
    }
  }

  return cards;
}

export function generatePlayerPredictionCards(params: {
  fixtureId: number;
  player: PlayerPack;
  onMarketLikeTelemetry?: (event: MarketLikeSelectionTelemetry) => void;
}): PredictionCard[] {
  const { fixtureId, player, onMarketLikeTelemetry } = params;
  const cards: PredictionCard[] = [];
  const sampleWeight = clamp(player.sampleMatches / 10, 0, 1);
  const priorPassesPer90 = safeNum(player.priorPer90.passes);
  const recentPassesPer90 = safeNum(player.recentPer90.passes);
  const expectedPasses = clamp(
    blend(priorPassesPer90, recentPassesPer90, sampleWeight) * (player.expectedMinutes / 90),
    2,
    140,
  );

  for (const market of getPredictionMarketDefinitionsByScope(
    'player',
  ) as readonly PlayerMarketDefinition[]) {
    if (market.key === 'player_saves' && !player.isGoalkeeper) continue;
    if (market.playerAffinities?.length) {
      if (!player.positionGroup || !market.playerAffinities.includes(player.positionGroup)) {
        continue;
      }
    }

    const priorValCount = safeNum(player.priorPer90[market.statKey as PlayerStatKey]);
    const recentValCount = safeNum(player.recentPer90[market.statKey as PlayerStatKey]);

    const refereeFactor =
      market.statKey === 'fouls'
        ? safeNum(player.refereeFactor?.fouls, 1)
        : market.statKey === 'yellow_cards'
          ? safeNum(player.refereeFactor?.yellow_cards, 1)
          : 1;

    const expectedCountPer90 = blend(priorValCount, recentValCount, sampleWeight);
    const expectedCount = clamp(
      expectedCountPer90 * (player.expectedMinutes / 90) * refereeFactor,
      0,
      999,
    );

    const priorPct = safeNum(player.priorPct.accurate_pass_pct);
    const recentPct = safeNum(player.recentPct.accurate_pass_pct);
    const expectedPct = clamp(blend(priorPct, recentPct, sampleWeight), 0, 100);

    const hasPrior =
      market.model === 'count' ? Number.isFinite(priorValCount) : Number.isFinite(priorPct);
    const hasRecent =
      market.model === 'count' ? Number.isFinite(recentValCount) : Number.isFinite(recentPct);
    if (!hasPrior && !hasRecent) continue;

    const minSampleMatches = getMinSampleMatches('player', market.key, market.model);
    const lowSample = player.sampleMatches < minSampleMatches;
    if (lowSample && !hasPrior) continue;

    const minExpectedMinutes = getMinExpectedMinutesForMarket(market.key);
    if (player.expectedMinutes < minExpectedMinutes) continue;

    const minTrials = getMinTrialsForMarket(market.key);
    if (market.model === 'percent' && expectedPasses < minTrials) continue;
    const expected = market.model === 'count' ? expectedCount : expectedPct;
    const marketLikePolicy = resolveMarketLikePolicy(market.key);
    const lambdaLines = market.lines.filter((line) => line >= market.minLine);
    if (!lambdaLines.length) continue;
    const probabilities =
      market.model === 'count'
        ? probOverLinesCount(expected, lambdaLines, getCountDispersion(market.key))
        : probOverLinesPercent(expected, lambdaLines, player.sampleMatches, expectedPasses);
    const candidates = selectDirectionalLineCandidates({
      scope: 'player',
      marketKey: market.key,
      lines: lambdaLines,
      overProbabilities: probabilities,
      marketLikePolicy,
      expected,
      ...(onMarketLikeTelemetry ? { onMarketLikeTelemetry } : {}),
    });
    const reasons = buildPlayerReasons({
      player,
      market,
      priorVal: market.model === 'count' ? priorValCount : priorPct,
      recentVal: market.model === 'count' ? recentValCount : recentPct,
      expected,
      refereeFactor,
    });

    for (const candidate of candidates) {
      const { line, prob, direction } = candidate;
      const confidence = computeConfidence({
        hasPrior,
        hasRecent,
        probability: prob,
        sampleMatches: player.sampleMatches,
        expectedMinutes: player.expectedMinutes,
        hasRefFactor: refereeFactor !== 1,
      });

      cards.push({
        id: `${market.key}:${fixtureId}:${player.playerId}:na:${direction}:${line}`,
        scope: 'player',
        marketKey: market.key,
        fixtureId,
        entityId: player.playerId,
        teamId: player.teamId,
        ...(player.playerImagePath ? { playerImagePath: player.playerImagePath } : {}),
        direction,
        line,
        expected,
        prob,
        confidence,
        title:
          market.key === 'player_yellow_card'
            ? `${player.playerName}: Ammonito · Prob. ${formatProbability(prob)}`
            : `${player.playerName}: ${formatDirectionLabel(direction)} ${formatLine(line, market.model)} ${market.label.toLowerCase()} · Prob. ${formatProbability(prob)}`,
        subtitle:
          market.model === 'percent'
            ? `Atteso ${Math.round(expected)}% · Conf ${confidence}%`
            : `Atteso ${formatCount(expected)} · Conf ${confidence}%`,
        reasons,
        tags: [...buildTags(prob, confidence, direction), ...(lowSample ? ['low_sample'] : [])],
      });
    }
  }

  return cards;
}

export function generateRefereePredictionCards(params: {
  fixtureId: number;
  referee: RefereePack;
  onMarketLikeTelemetry?: (event: MarketLikeSelectionTelemetry) => void;
}): PredictionCard[] {
  const { fixtureId, referee, onMarketLikeTelemetry } = params;
  const cards: PredictionCard[] = [];

  for (const market of getPredictionMarketDefinitionsByScope(
    'referee',
  ) as readonly RefereeMarketDefinition[]) {
    const base = safeNum(referee.base[market.statKey as RefStatKey]);
    const adjusted = safeNum(referee.teamAdjusted[market.statKey as RefStatKey]);
    const hasPrior = Number.isFinite(base);
    const hasRecent = Number.isFinite(adjusted);
    if (!hasPrior && !hasRecent) continue;

    const minSampleMatches = getMinSampleMatches('referee', market.key, 'count');
    const lowSample = referee.matchesCount < minSampleMatches;
    if (lowSample && !hasPrior) continue;

    const expected = blend(base, adjusted, 0.55);
    const marketLikePolicy = resolveMarketLikePolicy(market.key);
    const lambdaLines = market.lines.filter((line) => line >= market.minLine);
    if (!lambdaLines.length) continue;
    const probabilities = probOverLinesCount(expected, lambdaLines, getCountDispersion(market.key));
    const candidates = selectDirectionalLineCandidates({
      scope: 'referee',
      marketKey: market.key,
      lines: lambdaLines,
      overProbabilities: probabilities,
      marketLikePolicy,
      expected,
      ...(onMarketLikeTelemetry ? { onMarketLikeTelemetry } : {}),
    });
    const reasons = buildRefereeReasons({ referee, base, adjusted, expected });

    for (const candidate of candidates) {
      const { line, prob, direction } = candidate;
      const confidence = computeConfidence({
        hasPrior,
        hasRecent,
        probability: prob,
        sampleMatches: Math.min(referee.matchesCount, 14),
      });

      cards.push({
        id: `${market.key}:${fixtureId}:${referee.refereeId}:na:${direction}:${line}`,
        scope: 'referee',
        marketKey: market.key,
        fixtureId,
        entityId: referee.refereeId,
        direction,
        line,
        expected,
        prob,
        confidence,
        title: `${formatDirectionLabel(direction)} ${formatLine(line, 'count')} ${market.label} · Prob. ${formatProbability(prob)}`,
        subtitle: `Atteso ${formatCount(expected)} · Conf ${confidence}%`,
        reasons,
        tags: [...buildTags(prob, confidence, direction), ...(lowSample ? ['low_sample'] : [])],
      });
    }
  }

  return cards;
}

export function generateMatchPredictionCards(params: {
  fixtureId: number;
  match: MatchPack;
  onMarketLikeTelemetry?: (event: MarketLikeSelectionTelemetry) => void;
}): PredictionCard[] {
  const { fixtureId, match, onMarketLikeTelemetry } = params;
  const cards: PredictionCard[] = [];

  for (const market of getPredictionMarketDefinitionsByScope(
    'match',
  ) as readonly MatchMarketDefinition[]) {
    const base = safeNum(match.base[market.statKey as MatchStatKey]);
    const adjusted = safeNum(match.teamAdjusted[market.statKey as MatchStatKey]);
    const hasPrior = Number.isFinite(base);
    const hasRecent = Number.isFinite(adjusted);
    if (!hasPrior && !hasRecent) continue;

    const minSampleMatches = getMinSampleMatches('match', market.key, 'count');
    const lowSample = match.sampleMatches < minSampleMatches;
    if (lowSample && !hasPrior) continue;

    const expected = blend(base, adjusted, 0.55);
    const marketLikePolicy = resolveMarketLikePolicy(market.key);
    const lambdaLines = market.lines.filter((line) => line >= market.minLine);
    if (!lambdaLines.length) continue;
    const probabilities = probOverLinesCount(expected, lambdaLines, getCountDispersion(market.key));
    const candidates = selectDirectionalLineCandidates({
      scope: 'match',
      marketKey: market.key,
      lines: lambdaLines,
      overProbabilities: probabilities,
      marketLikePolicy,
      expected,
      ...(onMarketLikeTelemetry ? { onMarketLikeTelemetry } : {}),
    });

    const reasons = [
      `Fixture: ${match.matchLabel}`,
      `Baseline squadre: ${formatCount(base)}`,
      `Trend aggregato: ${formatCount(adjusted)}`,
      `Campione utile: ${match.sampleMatches} match`,
      `Atteso modello: ${formatCount(expected)}`,
    ].filter((reason) => !reason.includes('NaN'));

    for (const candidate of candidates) {
      const { line, prob, direction } = candidate;
      const confidence = computeConfidence({
        hasPrior,
        hasRecent,
        probability: prob,
        sampleMatches: Math.min(match.sampleMatches, 16),
      });

      cards.push({
        id: `${market.key}:${fixtureId}:${match.matchId}:na:${direction}:${line}`,
        scope: 'match',
        marketKey: market.key,
        fixtureId,
        entityId: match.matchId,
        direction,
        line,
        expected,
        prob,
        confidence,
        title: `${formatDirectionLabel(direction)} ${formatLine(line, 'count')} ${market.label} · Prob. ${formatProbability(prob)}`,
        subtitle: `Atteso ${formatCount(expected)} · Conf ${confidence}%`,
        reasons,
        tags: [...buildTags(prob, confidence, direction), ...(lowSample ? ['low_sample'] : [])],
      });
    }
  }

  return cards;
}

export function sortPredictionCards(cards: PredictionCard[]): PredictionCard[] {
  return [...cards].sort((a, b) => {
    if (b.prob !== a.prob) return b.prob - a.prob;
    if (b.confidence !== a.confidence) return b.confidence - a.confidence;
    return scoreCard(b) - scoreCard(a);
  });
}

function scoreCard(card: PredictionCard) {
  const edge = Math.abs(card.prob - 0.5);
  return edge * (card.confidence / 100) * 100;
}

function selectDirectionalLineCandidates(params: {
  scope: PredictionCard['scope'];
  marketKey: PredictionMarketKey;
  lines: number[];
  overProbabilities: number[];
  marketLikePolicy?: ResolvedMarketLikePolicy | null;
  expected?: number;
  onMarketLikeTelemetry?: (event: MarketLikeSelectionTelemetry) => void;
}) {
  const {
    scope,
    marketKey,
    lines,
    overProbabilities,
    marketLikePolicy,
    expected,
    onMarketLikeTelemetry,
  } = params;
  const directions = getAllowedDirections(scope, marketKey);
  const out: Array<{ line: number; prob: number; direction: PredictionDirection }> = [];

  if (marketLikePolicy) {
    const targetProb = marketLikePolicy.targetProb;
    const tolerance = marketLikePolicy.targetTolerance;
    const tolerantCandidates: Array<{
      line: number;
      prob: number;
      direction: PredictionDirection;
      delta: number;
    }> = [];

    for (const direction of directions) {
      const directional = lines
        .map((line, index) => {
          const overProb = clamp(overProbabilities[index] ?? 0, 0, 1);
          const prob = direction === 'over' ? overProb : 1 - overProb;
          return { line, prob };
        })
        .filter((item) => Number.isFinite(item.line))
        .sort((a, b) => a.line - b.line);

      if (!directional.length) continue;

      let candidate = directional[0];
      if (!candidate) continue;

      for (let index = 1; index < directional.length; index += 1) {
        const current = directional[index];
        if (!current) continue;

        const currentDelta = Math.abs(current.prob - targetProb);
        const candidateDelta = Math.abs(candidate.prob - targetProb);

        if (currentDelta + LINE_SELECTION_EPSILON < candidateDelta) {
          candidate = current;
          continue;
        }

        if (Math.abs(currentDelta - candidateDelta) <= LINE_SELECTION_EPSILON) {
          const isPreferredLine =
            direction === 'over' ? current.line > candidate.line : current.line < candidate.line;
          if (
            isPreferredLine ||
            (current.line === candidate.line && current.prob > candidate.prob)
          ) {
            candidate = current;
          }
        }
      }

      const candidateDelta = Math.abs(candidate.prob - targetProb);
      if (candidateDelta <= tolerance + LINE_SELECTION_EPSILON) {
        tolerantCandidates.push({
          line: candidate.line,
          prob: candidate.prob,
          direction,
          delta: candidateDelta,
        });
      }
    }

    if (!tolerantCandidates.length) {
      onMarketLikeTelemetry?.({
        kind: 'skipped_tolerance',
        scope,
        marketKey,
        expected: typeof expected === 'number' && Number.isFinite(expected) ? expected : Number.NaN,
        targetProb,
        targetTolerance: tolerance,
      });
      return [];
    }

    let best = tolerantCandidates[0];
    if (!best) return [];
    for (let index = 1; index < tolerantCandidates.length; index += 1) {
      const current = tolerantCandidates[index];
      if (!current) continue;

      if (current.delta + LINE_SELECTION_EPSILON < best.delta) {
        best = current;
        continue;
      }

      if (Math.abs(current.delta - best.delta) > LINE_SELECTION_EPSILON) continue;

      if (current.direction === best.direction) {
        const isPreferredLine =
          current.direction === 'over' ? current.line > best.line : current.line < best.line;
        if (isPreferredLine) {
          best = current;
          continue;
        }
      }

      if (current.prob > best.prob + LINE_SELECTION_EPSILON) {
        best = current;
        continue;
      }

      if (
        Math.abs(current.prob - best.prob) <= LINE_SELECTION_EPSILON &&
        current.direction === 'over' &&
        best.direction === 'under'
      ) {
        best = current;
      }
    }

    onMarketLikeTelemetry?.({
      kind: 'selected',
      scope,
      marketKey,
      expected: typeof expected === 'number' && Number.isFinite(expected) ? expected : Number.NaN,
      targetProb,
      targetTolerance: tolerance,
      direction: best.direction,
      line: best.line,
      prob: best.prob,
    });
    return [{ line: best.line, prob: best.prob, direction: best.direction }];
  }

  for (const direction of directions) {
    const directional = lines
      .map((line, index) => {
        const overProb = clamp(overProbabilities[index] ?? 0, 0, 1);
        const prob = direction === 'over' ? overProb : 1 - overProb;
        return { line, prob };
      })
      .filter((item) => Number.isFinite(item.line))
      .sort((a, b) => a.line - b.line);

    if (!directional.length) continue;

    const valuable = directional.filter((item) => item.prob >= VALUE_PROBABILITY_THRESHOLD);
    const pool = valuable.length ? valuable : directional;
    let candidate = pool[0];
    if (!candidate) continue;

    for (let index = 1; index < pool.length; index += 1) {
      const current = pool[index];
      if (!current) continue;

      if (valuable.length) {
        const isHarder =
          direction === 'over' ? current.line > candidate.line : current.line < candidate.line;
        if (isHarder || (current.line === candidate.line && current.prob > candidate.prob)) {
          candidate = current;
        }
        continue;
      }

      if (current.prob > candidate.prob) {
        candidate = current;
        continue;
      }

      if (current.prob === candidate.prob) {
        const isHarder =
          direction === 'over' ? current.line > candidate.line : current.line < candidate.line;
        if (isHarder) candidate = current;
      }
    }

    out.push({ line: candidate.line, prob: candidate.prob, direction });
  }

  if (!out.length) return [];
  const best = [...out].sort((a, b) => {
    if (b.prob !== a.prob) return b.prob - a.prob;
    if (a.direction !== b.direction) return a.direction === 'over' ? -1 : 1;
    if (a.direction === 'over') return b.line - a.line;
    return a.line - b.line;
  })[0];
  return best ? [best] : [];
}

function resolveMarketLikePolicy(marketKey: PredictionMarketKey) {
  const definition = getPredictionMarketDefinition(marketKey);
  if (!definition) {
    const targetProb =
      MARKET_LIKE_TARGET_PROB_OVERRIDES[marketKey] ?? MARKET_LIKE_DEFAULT_TARGET_PROB;
    return {
      targetProb: clamp(targetProb, 0, 1),
      targetTolerance: clamp(MARKET_LIKE_DEFAULT_TOLERANCE, 0, 0.5),
      minLine: MARKET_LIKE_DYNAMIC_MIN_LINE_FLOOR,
    } satisfies ResolvedMarketLikePolicy;
  }

  return {
    targetProb: clamp(definition.targetProb, 0, 1),
    targetTolerance: clamp(definition.targetTolerance, 0, 0.5),
    minLine: definition.minLine,
  } satisfies ResolvedMarketLikePolicy;
}

function dynamicMinLineFromExpected(expected: number) {
  if (!Number.isFinite(expected)) return MARKET_LIKE_DYNAMIC_MIN_LINE_FLOOR;
  return Math.max(MARKET_LIKE_DYNAMIC_MIN_LINE_FLOOR, Math.floor(expected) - 0.5);
}

export function dynamicMinLineMatchTotalOffsides(expected: number) {
  const marketFloor = resolveMarketLikePolicy('match_total_offsides')?.minLine ?? 2.5;
  return Math.max(marketFloor, dynamicMinLineFromExpected(expected));
}

function getAllowedDirections(
  _scope: PredictionCard['scope'],
  marketKey: PredictionMarketKey,
): PredictionDirection[] {
  const definition = getPredictionMarketDefinition(marketKey);
  if (!definition) return ['over', 'under'];
  return definition.directionPolicy === 'over-only' ? ['over'] : ['over', 'under'];
}

function formatDirectionLabel(direction: PredictionDirection) {
  return direction === 'over' ? 'Over' : 'Under';
}

function formatTeamTitleLabel(rawLabel: string) {
  return rawLabel
    .replace(/\s+squadra\b/gi, '')
    .trim()
    .toLocaleLowerCase('it-IT');
}

function buildLambdaLines(expected: number, model: ModelKind, minCountLine = 0.5) {
  if (!Number.isFinite(expected)) return [];

  if (model === 'percent') {
    const center = Math.round(clamp(expected, 0, 100));
    const out: number[] = [];
    for (let delta = -LAMBDA_WINDOW_BELOW; delta <= LAMBDA_WINDOW_ABOVE; delta += 1) {
      out.push(clamp(center + delta, 0, 100));
    }
    return Array.from(new Set(out)).sort((a, b) => a - b);
  }

  const center = Math.floor(Math.max(0, expected)) + 0.5;
  const minLine = Math.max(0.5, minCountLine);
  const out: number[] = [];
  for (let delta = -LAMBDA_WINDOW_BELOW; delta <= LAMBDA_WINDOW_ABOVE; delta += 1) {
    out.push(Math.max(minLine, center + delta));
  }
  return Array.from(new Set(out)).sort((a, b) => a - b);
}

function buildTags(
  probability: number,
  confidence: number,
  direction: PredictionDirection,
): string[] {
  const tags: string[] = [];
  if (confidence >= 75) tags.push('high_confidence');
  if (probability >= 0.65) tags.push(direction === 'over' ? 'strong_over' : 'strong_under');
  if (probability >= 0.57 && confidence >= 60) tags.push('value');
  return tags;
}

function buildTeamReasons(params: {
  team: TeamPack;
  market: TeamMarketDef;
  priorVal: number;
  recentVal: number;
  expected: number;
  refereeFactor: number;
}): string[] {
  const { team, market, priorVal, recentVal, expected, refereeFactor } = params;
  const reasons: string[] = [];

  reasons.push(team.side === 'home' ? 'Squadra nel match: HOME' : 'Squadra nel match: AWAY');

  if (Number.isFinite(priorVal)) {
    reasons.push(
      market.model === 'percent'
        ? `Media stagione: ${Math.round(priorVal)}%`
        : `Media stagione: ${formatCount(priorVal)}`,
    );
  }

  if (Number.isFinite(recentVal) && team.sampleMatches > 0) {
    reasons.push(
      market.model === 'percent'
        ? `Trend recente (${team.sampleMatches}): ${Math.round(recentVal)}%`
        : `Trend recente (${team.sampleMatches}): ${formatCount(recentVal)}`,
    );
  }

  if (refereeFactor !== 1) {
    const delta = Math.round((refereeFactor - 1) * 100);
    reasons.push(`Fattore arbitro: ${delta > 0 ? '+' : ''}${delta}%`);
  }

  reasons.push(
    market.model === 'percent'
      ? `Atteso modello: ${Math.round(expected)}%`
      : `Atteso modello (lambda): ${formatCount(expected)}`,
  );

  return reasons.slice(0, 5);
}

function buildPlayerReasons(params: {
  player: PlayerPack;
  market: PlayerMarketDef;
  priorVal: number;
  recentVal: number;
  expected: number;
  refereeFactor: number;
}): string[] {
  const { player, market, priorVal, recentVal, expected, refereeFactor } = params;
  const reasons: string[] = [];

  reasons.push(`Minuti attesi: ~${Math.round(player.expectedMinutes)}'`);

  if (Number.isFinite(priorVal)) {
    reasons.push(
      market.model === 'percent'
        ? `Media stagione: ${Math.round(priorVal)}%`
        : `Media stagione: ${formatCount(priorVal)}/90`,
    );
  }

  if (Number.isFinite(recentVal) && player.sampleMatches > 0) {
    reasons.push(
      market.model === 'percent'
        ? `Trend recente (${player.sampleMatches}): ${Math.round(recentVal)}%`
        : `Trend recente (${player.sampleMatches}): ${formatCount(recentVal)}/90`,
    );
  }

  if (refereeFactor !== 1) {
    const delta = Math.round((refereeFactor - 1) * 100);
    reasons.push(`Fattore arbitro: ${delta > 0 ? '+' : ''}${delta}%`);
  }

  reasons.push(
    market.model === 'percent'
      ? `Atteso modello: ${Math.round(expected)}%`
      : `Atteso modello (lambda): ${formatCount(expected)}`,
  );

  return reasons.slice(0, 5);
}

function buildRefereeReasons(params: {
  referee: RefereePack;
  base: number;
  adjusted: number;
  expected: number;
}): string[] {
  const { referee, base, adjusted, expected } = params;
  const reasons: string[] = [];

  if (Number.isFinite(base)) {
    reasons.push(`Media storica: ${formatCount(base)} per match`);
  }
  if (Number.isFinite(adjusted)) {
    reasons.push(`Trend squadre: ${formatCount(adjusted)}`);
  }
  reasons.push(`Campione: ${referee.matchesCount} match`);
  reasons.push(`Atteso modello (lambda): ${formatCount(expected)}`);

  return reasons.slice(0, 5);
}

function computeConfidence(params: {
  hasPrior: boolean;
  hasRecent: boolean;
  probability: number;
  sampleMatches: number;
  hasRefFactor?: boolean;
  refFactorWeight?: number;
  expectedMinutes?: number;
  confidenceWeight?: number;
}) {
  const {
    hasPrior,
    hasRecent,
    probability,
    sampleMatches,
    hasRefFactor,
    refFactorWeight,
    expectedMinutes,
    confidenceWeight,
  } = params;
  let confidence = 35;
  confidence += Math.min(sampleMatches, 10) * 3.4;
  if (hasPrior) confidence += 10;
  if (hasRecent) confidence += 10;
  if (hasRefFactor) confidence += 4 * clamp(refFactorWeight ?? 1, 0, 1);
  if (expectedMinutes !== undefined) {
    confidence += clamp(expectedMinutes, 30, 90) / 18;
  }
  confidence += Math.abs(probability - 0.5) * 35;
  confidence *= clamp(confidenceWeight ?? 1, 0.6, 1);
  return Math.round(clamp(confidence, 30, 96));
}

function blend(prior: number, recent: number, recentWeight: number): number {
  const hasPrior = Number.isFinite(prior);
  const hasRecent = Number.isFinite(recent);
  if (hasPrior && hasRecent) {
    const w = clamp(recentWeight, 0, 1);
    return prior * (1 - w) + recent * w;
  }
  if (hasRecent) return recent;
  if (hasPrior) return prior;
  return 0;
}

function formatLine(line: number, model: ModelKind): string {
  if (model === 'percent') return `${Math.round(line)}%`;
  if (Math.abs(line) >= 10) return Number.isInteger(line) ? String(line) : line.toFixed(1);
  if (line % 1 === 0) return line.toFixed(0);
  if (line % 1 === 0.5) return line.toFixed(1);
  return line.toFixed(2);
}

function formatCount(value: number): string {
  return (Math.round(value * 100) / 100).toFixed(2);
}

function formatProbability(probability: number): string {
  return `${Math.round(clamp(probability, 0, 1) * 100)}%`;
}

function probOverLinesPercent(
  expectedPct: number,
  lines: number[],
  sampleMatches: number,
  effectiveTrials?: number,
): number[] {
  if (!lines.length) return [];

  const modelSigma = clamp(18 / Math.sqrt(Math.max(1, sampleMatches)), 3.5, 18);
  const trials = Number.isFinite(effectiveTrials) ? clamp(Number(effectiveTrials), 5, 200) : null;
  const p = clamp(expectedPct / 100, 0.01, 0.99);

  if (trials !== null) {
    const n = Math.max(1, Math.round(trials));
    const params = betaParamsFromModelSigma(p, modelSigma);
    if (params) {
      const cutoffs = lines.map((line) => Math.floor((clamp(line, 0, 100) / 100) * n));
      const cdfByCutoff = betaBinomialCdfBatch(cutoffs, n, params.alpha, params.beta);
      return cutoffs.map((cutoff) => clamp(1 - (cdfByCutoff.get(cutoff) ?? 1), 0, 1));
    }
  }

  let sigma = modelSigma;
  if (trials !== null) {
    const binomialSigma = Math.sqrt((p * (1 - p)) / trials) * 100;
    sigma = Math.sqrt(modelSigma * modelSigma + binomialSigma * binomialSigma);
  }

  sigma = clamp(sigma, 2.5, 22);
  return lines.map((line) => {
    const z = (expectedPct - line) / sigma;
    return normalCdf(z);
  });
}

function betaParamsFromModelSigma(meanP: number, modelSigmaPct: number) {
  const p = clamp(meanP, 0.01, 0.99);
  const maxVar = p * (1 - p) * 0.98;
  if (!(maxVar > 0)) return null;

  const targetVar = clamp((modelSigmaPct / 100) ** 2, 1e-6, maxVar);
  let kappa = (p * (1 - p)) / targetVar - 1;
  if (!Number.isFinite(kappa) || kappa <= 0) return null;
  kappa = clamp(kappa, 1.5, 250);

  return {
    alpha: p * kappa,
    beta: (1 - p) * kappa,
  };
}

function betaBinomialCdfBatch(kValues: number[], n: number, alpha: number, beta: number) {
  const keys = sortedUniqueIntegers(kValues);
  const out = new Map<number, number>();
  if (!keys.length) return out;

  const boundedN = Math.max(1, Math.trunc(n));
  let maxK = -1;
  for (const k of keys) {
    if (k >= 0 && k < boundedN) maxK = Math.max(maxK, k);
  }
  if (maxK > SAFE_MAX_CDF_K) {
    return approximateBetaBinomialCdfMap(keys, boundedN, alpha, beta);
  }

  let cdf: number[] = [];
  if (maxK >= 0) {
    cdf = new Array<number>(maxK + 1);
    const baseLogBeta = logBeta(alpha, beta);
    let term = Math.exp(logBeta(alpha, beta + boundedN) - baseLogBeta); // P(X=0)
    let sum = term;
    cdf[0] = clamp(sum, 0, 1);

    for (let x = 0; x < maxK; x += 1) {
      if (term !== 0) {
        const ratio = ((boundedN - x) / (x + 1)) * ((x + alpha) / (boundedN - x - 1 + beta));
        term *= ratio;
      }
      sum += term;
      if (!Number.isFinite(sum)) sum = 1;
      cdf[x + 1] = clamp(sum, 0, 1);
      if (sum >= 1 || term === 0) {
        const frozenCdf = cdf[x + 1] ?? 1;
        for (let fill = x + 2; fill <= maxK; fill += 1) {
          cdf[fill] = frozenCdf;
        }
        break;
      }
    }
  }

  for (const k of keys) {
    if (k < 0) {
      out.set(k, 0);
      continue;
    }
    if (k >= boundedN) {
      out.set(k, 1);
      continue;
    }
    out.set(k, cdf[k] ?? 1);
  }

  return out;
}

function logBeta(a: number, b: number) {
  return logGamma(a) + logGamma(b) - logGamma(a + b);
}

function logGamma(z: number): number {
  const coefficients = [
    676.5203681218851, -1259.1392167224028, 771.3234287776531, -176.6150291621406,
    12.507343278686905, -0.13857109526572012, 9.984369578019572e-6, 1.5056327351493116e-7,
  ];

  if (z < 0.5) {
    return Math.log(Math.PI) - Math.log(Math.sin(Math.PI * z)) - logGamma(1 - z);
  }

  let x = 0.9999999999998099;
  const adjusted = z - 1;
  for (let index = 0; index < coefficients.length; index += 1) {
    const coefficient = coefficients[index] ?? 0;
    x += coefficient / (adjusted + index + 1);
  }

  const t = adjusted + coefficients.length - 0.5;
  return 0.5 * Math.log(2 * Math.PI) + (adjusted + 0.5) * Math.log(t) - t + Math.log(x);
}

function probOverLinesCount(expected: number, lines: number[], dispersionFactor = 1): number[] {
  if (!lines.length) return [];
  if (!Number.isFinite(expected) || expected <= 0) return lines.map(() => 0);

  const cutoffs = lines.map((line) => Math.floor(line));
  const dispersion = clamp(dispersionFactor, 1, 2.5);
  const cdfByCutoff =
    dispersion <= 1.08
      ? poissonCdfBatch(cutoffs, expected)
      : negativeBinomialCdfBatch(cutoffs, expected, dispersion);

  return cutoffs.map((cutoff) => clamp(1 - (cdfByCutoff.get(cutoff) ?? 1), 0, 1));
}

function negativeBinomialCdfBatch(kValues: number[], mean: number, dispersionFactor: number) {
  const keys = sortedUniqueIntegers(kValues);
  if (!keys.length) return new Map<number, number>();
  if (!Number.isFinite(mean) || mean <= 0) {
    return new Map(keys.map((k) => [k, k >= 0 ? 1 : 0]));
  }

  const variance = mean * clamp(dispersionFactor, 1, 2.5);
  if (!(variance > mean)) return poissonCdfBatch(keys, mean);

  // NB parametrization via mean/variance:
  // variance = mean + mean^2 / size  =>  size = mean^2 / (variance - mean)
  const size = (mean * mean) / (variance - mean);
  if (!Number.isFinite(size) || size <= 0 || size < 0.15) {
    return poissonCdfBatch(keys, mean);
  }

  const maxK = keys[keys.length - 1] ?? -1;
  if (maxK < 0) return new Map(keys.map((k) => [k, 0]));
  if (maxK > SAFE_MAX_CDF_K) {
    return approximateDiscreteCdfMap(keys, mean, variance);
  }

  const p = clamp(size / (size + mean), 1e-9, 1 - 1e-9);
  const q = 1 - p;
  const cdf = new Array<number>(maxK + 1);
  let term = Math.exp(size * Math.log(p)); // PMF at x = 0
  let sum = term;
  cdf[0] = clamp(sum, 0, 1);

  for (let x = 0; x < maxK; x += 1) {
    if (term !== 0) {
      const ratio = ((x + size) / (x + 1)) * q;
      term *= ratio;
    }
    sum += term;
    if (!Number.isFinite(sum)) sum = 1;
    cdf[x + 1] = clamp(sum, 0, 1);
    if (sum >= 1 || term === 0) {
      const frozenCdf = cdf[x + 1] ?? 1;
      for (let fill = x + 2; fill <= maxK; fill += 1) {
        cdf[fill] = frozenCdf;
      }
      break;
    }
  }

  const out = new Map<number, number>();
  for (const k of keys) {
    if (k < 0) {
      out.set(k, 0);
      continue;
    }
    out.set(k, cdf[k] ?? 1);
  }
  return out;
}

function poissonCdfBatch(kValues: number[], lambda: number) {
  const keys = sortedUniqueIntegers(kValues);
  const out = new Map<number, number>();
  if (!keys.length) return out;
  if (!Number.isFinite(lambda) || lambda <= 0) {
    for (const k of keys) out.set(k, k >= 0 ? 1 : 0);
    return out;
  }

  const maxK = keys[keys.length - 1] ?? -1;
  if (maxK < 0) {
    for (const k of keys) out.set(k, 0);
    return out;
  }
  if (maxK > SAFE_MAX_CDF_K) {
    return approximateDiscreteCdfMap(keys, lambda, lambda);
  }

  const cdf = new Array<number>(maxK + 1);
  let term = Math.exp(-lambda);
  let sum = term;
  cdf[0] = clamp(sum, 0, 1);

  for (let i = 1; i <= maxK; i += 1) {
    if (term !== 0) term *= lambda / i;
    sum += term;
    if (!Number.isFinite(sum)) sum = 1;
    cdf[i] = clamp(sum, 0, 1);
    if (sum >= 1 || term === 0) {
      const frozenCdf = cdf[i] ?? 1;
      for (let fill = i + 1; fill <= maxK; fill += 1) {
        cdf[fill] = frozenCdf;
      }
      break;
    }
  }

  for (const k of keys) {
    if (k < 0) {
      out.set(k, 0);
      continue;
    }
    out.set(k, cdf[k] ?? 1);
  }
  return out;
}

function approximateBetaBinomialCdfMap(keys: number[], n: number, alpha: number, beta: number) {
  const out = new Map<number, number>();
  const alphaBeta = alpha + beta;
  if (!(alphaBeta > 0)) {
    for (const k of keys) out.set(k, k >= n ? 1 : 0);
    return out;
  }

  const mean = (n * alpha) / alphaBeta;
  const variance = (n * alpha * beta * (alphaBeta + n)) / (alphaBeta * alphaBeta * (alphaBeta + 1));

  for (const k of keys) {
    if (k < 0) {
      out.set(k, 0);
      continue;
    }
    if (k >= n) {
      out.set(k, 1);
      continue;
    }
    out.set(k, approximateDiscreteCdf(k, mean, variance));
  }

  return out;
}

function approximateDiscreteCdfMap(keys: number[], mean: number, variance: number) {
  const out = new Map<number, number>();
  for (const k of keys) {
    out.set(k, approximateDiscreteCdf(k, mean, variance));
  }
  return out;
}

function approximateDiscreteCdf(k: number, mean: number, variance: number) {
  if (k < 0) return 0;
  if (!Number.isFinite(mean)) return 0;
  if (!(variance > MIN_NORMAL_STD)) return k >= mean ? 1 : 0;

  const std = Math.sqrt(variance);
  const z = (k + 0.5 - mean) / std;
  return normalCdf(z);
}

function sortedUniqueIntegers(values: number[]) {
  const unique = Array.from(
    new Set(values.map((value) => Math.trunc(value)).filter((value) => Number.isFinite(value))),
  );
  unique.sort((left, right) => left - right);
  return unique;
}

function getCountDispersion(marketKey: PredictionMarketKey): number {
  switch (marketKey) {
    case 'team_shots':
    case 'match_total_shots':
    case 'team_corners':
    case 'match_total_corners':
    case 'player_passes':
    case 'ref_match_fouls':
    case 'team_attacks':
      return 1.2;
    case 'team_shots_on_target':
    case 'team_fouls':
    case 'match_total_shots_on_target':
    case 'match_total_tackles':
    case 'team_dangerous_attacks':
    case 'team_crosses':
      return 1.28;
    case 'team_offsides':
    case 'player_offsides':
    case 'match_total_offsides':
      return 1.35;
    case 'team_cards_yellow':
    case 'ref_match_yellow_cards':
    case 'player_shots':
    case 'player_tackles':
    case 'player_fouls_committed':
    case 'player_key_passes':
    case 'player_interceptions':
    case 'player_fouls_drawn':
    case 'player_duels_won':
    case 'player_aerials_won':
    case 'match_total_cards':
      return 1.45;
    case 'team_cards_red':
    case 'ref_match_red_cards':
    case 'player_yellow_card':
    case 'player_saves':
      return 1.9;
    case 'player_shots_on_target':
    case 'player_successful_dribbles':
      return 1.55;
    case 'team_xg':
    case 'player_xg':
    case 'player_xa':
      return 1.65;
    case 'match_total_fouls':
      return 1.25;
    default:
      return 1.25;
  }
}

function getMinSampleMatches(
  scope: PredictionCard['scope'],
  marketKey: PredictionMarketKey,
  model: ModelKind,
): number {
  const definition = getPredictionMarketDefinition(marketKey);
  if (definition) return definition.minSampleMatches;
  if (scope === 'referee') return 5;
  if (model === 'percent') return 4;
  if (marketKey.includes('red')) return 5;
  return 3;
}

function getMinExpectedMinutesForMarket(marketKey: PlayerMarketKey): number {
  const definition = getPredictionMarketDefinition(marketKey);
  if (definition && definition.scope === 'player') return definition.minExpectedMinutes;
  if (marketKey === 'player_saves') return 55;
  return 30;
}

function getMinTrialsForMarket(_marketKey: PredictionMarketKey): number {
  return 0;
}

// Poisson cumulative probability P(X <= k)
export function poissonCdf(k: number, lambda: number): number {
  if (lambda <= 0) return k >= 0 ? 1 : 0;
  if (k < 0) return 0;

  let term = Math.exp(-lambda);
  let sum = term;

  for (let i = 1; i <= k; i += 1) {
    if (term !== 0) term *= lambda / i;
    sum += term;
    if (!Number.isFinite(sum)) return 1;
    if (term === 0) break;
  }

  return clamp(sum, 0, 1);
}

export function probOverLinePoisson(lambda: number, line: number): number {
  const firstWinValue = Math.floor(line) + 1;
  const cdf = poissonCdf(firstWinValue - 1, lambda);
  return clamp(1 - cdf, 0, 1);
}

function normalCdf(z: number): number {
  return clamp(0.5 * (1 + erf(z / Math.SQRT2)), 0, 1);
}

function safeNum(value: number | null | undefined, fallback = Number.NaN): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

// Abramowitz-Stegun approximation (sufficient for UI prediction scoring)
function erf(x: number): number {
  const sign = Math.sign(x);
  const absX = Math.abs(x);
  const a1 = 0.254829592;
  const a2 = -0.284496736;
  const a3 = 1.421413741;
  const a4 = -1.453152027;
  const a5 = 1.061405429;
  const p = 0.3275911;
  const t = 1 / (1 + p * absX);
  const y = 1 - ((((a5 * t + a4) * t + a3) * t + a2) * t + a1) * t * Math.exp(-absX * absX);
  return sign * y;
}

// Internal-only surface for branch-heavy unit tests.
// Not exported from module barrel.
export const __engineInternals = {
  selectDirectionalLineCandidates,
  resolveMarketLikePolicy,
  getAllowedDirections,
  buildLambdaLines,
  computeConfidence,
  blend,
  formatLine,
  probOverLinesPercent,
  betaParamsFromModelSigma,
  betaBinomialCdfBatch,
  probOverLinesCount,
  negativeBinomialCdfBatch,
  poissonCdfBatch,
  approximateBetaBinomialCdfMap,
  approximateDiscreteCdf,
  approximateDiscreteCdfMap,
  sortedUniqueIntegers,
  getCountDispersion,
  getMinSampleMatches,
  getMinExpectedMinutesForMarket,
  normalCdf,
  safeNum,
  clamp,
  erf,
};
