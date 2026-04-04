// File: src/modules/leagues/predictions/services/queries.helpers.ts
// Description: Pure helper utilities for leagues/predictions query orchestration.

import type { MarketLikeSelectionTelemetry, PlayerPositionGroup, PredictionCard } from './engine';

const FINAL_STATUSES = new Set(['FT', 'AET', 'PEN']);
const DEFAULT_GK_POSITION_ID = 24;
const DEFAULT_SCOPE = 'leagues.predictions';

export type TeamFixtureRow = {
  id?: number | null;
  home_team_id?: number | null;
  away_team_id?: number | null;
  date?: string | null;
};

export type MatchStatRow = {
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

export type PlayerLineupRow = {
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

export type PlayerPer90Row = {
  player_id?: number | null;
  team_id?: number | null;
  minutes_played?: number | null;
  season_id?: number | null;
  shots_total_per90?: number | null;
  shots_on_target_per90?: number | null;
  key_passes_per90?: number | null;
  tackles_per90?: number | null;
  fouls_per90?: number | null;
  fouls_drawn_per90?: number | null;
  interceptions_per90?: number | null;
  passes_per90?: number | null;
  accurate_passes_percentage_per90?: number | null;
  successful_dribbles_per90?: number | null;
  duels_won_per90?: number | null;
  aerials_won_per90?: number | null;
  offsides_per90?: number | null;
  yellow_cards_per90?: number | null;
  saves_per90?: number | null;
  expected_goals_per90?: number | null;
  expected_assists_per90?: number | null;
  player?: {
    id?: number | null;
    display_name?: string | null;
    name?: string | null;
    image_path?: string | null;
    position_id?: number | null;
  } | null;
};

export type PlayerRecentRow = {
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
  fouls_drawn?: number | null;
  interceptions?: number | null;
  passes?: number | null;
  accurate_passes_percentage?: number | null;
  successful_dribbles?: number | null;
  duels_won?: number | null;
  aerials_won?: number | null;
  offsides?: number | null;
  yellow_cards?: number | null;
  saves?: number | null;
  expected_goals?: number | null;
  expected_assists?: number | null;
};

export type PlayerCandidate = {
  playerId: number;
  playerName: string;
  playerImagePath?: string | null;
  teamId: number;
  teamName: string;
  isStarter: boolean;
  isGoalkeeper: boolean;
  positionGroup?: PlayerPositionGroup;
};

export type MinimalFixtureContext = {
  fixtureId: number;
  homeTeamId: number;
  awayTeamId: number;
};

export function buildFixtureTeamOrFilter(teamId: number, scope = DEFAULT_SCOPE) {
  const safeTeamId = Math.trunc(teamId);
  if (!Number.isFinite(safeTeamId) || safeTeamId <= 0) {
    throw new Error(`[${scope}] invalid teamId in fixture filter: ${String(teamId)}`);
  }
  return `home_team_id.eq.${safeTeamId},away_team_id.eq.${safeTeamId}`;
}

export function uniqNumbers(values: number[]) {
  const safe = values
    .filter((value) => Number.isFinite(value) && value > 0)
    .map((value) => Math.trunc(value));
  return Array.from(new Set(safe));
}

export function chunkNumbers(values: number[], chunkSize: number) {
  if (chunkSize <= 0) return [values];
  const out: number[][] = [];
  for (let index = 0; index < values.length; index += chunkSize) {
    out.push(values.slice(index, index + chunkSize));
  }
  return out;
}

export function chunkStrings(values: string[], chunkSize: number) {
  if (chunkSize <= 0) return [values];
  const out: string[][] = [];
  for (let index = 0; index < values.length; index += chunkSize) {
    out.push(values.slice(index, index + chunkSize));
  }
  return out;
}

export function sumMaybe(
  left: number | null | undefined,
  right: number | null | undefined,
): number | null {
  const leftValue = asNumberNullable(left);
  const rightValue = asNumberNullable(right);
  if (leftValue === null && rightValue === null) return null;
  return (leftValue ?? 0) + (rightValue ?? 0);
}

export function setIfNumber<K extends string>(
  target: Partial<Record<K, number>>,
  key: K,
  value: number | null,
) {
  if (value === null) return;
  target[key] = value;
}

export function per90(total: number, minutes: number): number {
  if (!Number.isFinite(minutes) || minutes <= 0) return 0;
  return (total / minutes) * 90;
}

export function asNumber(value: unknown, fallback: number): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

export function asNumberNullable(value: unknown): number | null {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

export function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value));
}

export function average(values: number[]): number | null {
  if (!values.length) return null;
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

export function normalizeLineupCandidates(params: {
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
      positionGroup: resolvePlayerPositionGroup(
        asNumberNullable(row.player?.position_id),
        isGoalkeeperCandidate({
          positionId: asNumberNullable(row.player?.position_id),
        }),
      ),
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

export function pickPlayerName(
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

export function normalizeImagePath(imagePath: unknown) {
  if (typeof imagePath !== 'string') return null;
  const normalized = imagePath.trim();
  return normalized.length > 0 ? normalized : null;
}

export function isGoalkeeperCandidate(params: {
  positionId?: number | null;
  savesPer90?: number | null;
  goalkeeperPositionId?: number;
}) {
  const { positionId, savesPer90, goalkeeperPositionId = DEFAULT_GK_POSITION_ID } = params;
  if (positionId === goalkeeperPositionId) return true;
  if (Number.isFinite(savesPer90) && Number(savesPer90) >= 0.35) return true;
  return false;
}

export function resolvePlayerPositionGroup(
  positionId?: number | null,
  isGoalkeeper = false,
): PlayerPositionGroup {
  if (isGoalkeeper) return 'gk';
  const safePositionId = asNumberNullable(positionId);
  if (safePositionId === DEFAULT_GK_POSITION_ID || safePositionId === 1) return 'gk';
  if ([2, 3, 4, 5, 6, 17, 18].includes(safePositionId ?? -1)) return 'def';
  if ([7, 8, 9, 10, 19, 20, 21].includes(safePositionId ?? -1)) return 'mid';
  if ([11, 12, 13, 14, 15, 16, 22, 23].includes(safePositionId ?? -1)) return 'att';
  return 'unknown';
}

export function summarizeRecentRows(rows: PlayerRecentRow[]) {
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
    fouls_drawn: 0,
    interceptions: 0,
    passes: 0,
    successful_dribbles: 0,
    duels_won: 0,
    aerials_won: 0,
    offsides: 0,
    yellow_cards: 0,
    saves: 0,
    xg: 0,
    xa: 0,
  };

  const passPctValues: number[] = [];

  for (const row of rows) {
    totals.shots += asNumber(row.shots_total, 0);
    totals.shots_on_target += asNumber(row.shots_on_target, 0);
    totals.key_passes += asNumber(row.key_passes, 0);
    totals.tackles += asNumber(row.tackles, 0);
    totals.fouls += asNumber(row.fouls, 0);
    totals.fouls_drawn += asNumber(row.fouls_drawn, 0);
    totals.interceptions += asNumber(row.interceptions, 0);
    totals.passes += asNumber(row.passes, 0);
    totals.successful_dribbles += asNumber(row.successful_dribbles, 0);
    totals.duels_won += asNumber(row.duels_won, 0);
    totals.aerials_won += asNumber(row.aerials_won, 0);
    totals.offsides += asNumber(row.offsides, 0);
    totals.yellow_cards += asNumber(row.yellow_cards, 0);
    totals.saves += asNumber(row.saves, 0);
    totals.xg += asNumber(row.expected_goals, 0);
    totals.xa += asNumber(row.expected_assists, 0);

    const passPct = asNumberNullable(row.accurate_passes_percentage);
    if (passPct !== null) passPctValues.push(passPct);
  }

  const recentPer90: {
    shots?: number;
    shots_on_target?: number;
    key_passes?: number;
    tackles?: number;
    fouls?: number;
    fouls_drawn?: number;
    interceptions?: number;
    passes?: number;
    successful_dribbles?: number;
    duels_won?: number;
    aerials_won?: number;
    offsides?: number;
    yellow_cards?: number;
    saves?: number;
    xg?: number;
    xa?: number;
  } = {};
  const minutes = totals.minutes;
  if (minutes > 0) {
    recentPer90.shots = per90(totals.shots, minutes);
    recentPer90.shots_on_target = per90(totals.shots_on_target, minutes);
    recentPer90.key_passes = per90(totals.key_passes, minutes);
    recentPer90.tackles = per90(totals.tackles, minutes);
    recentPer90.fouls = per90(totals.fouls, minutes);
    recentPer90.fouls_drawn = per90(totals.fouls_drawn, minutes);
    recentPer90.interceptions = per90(totals.interceptions, minutes);
    recentPer90.passes = per90(totals.passes, minutes);
    recentPer90.successful_dribbles = per90(totals.successful_dribbles, minutes);
    recentPer90.duels_won = per90(totals.duels_won, minutes);
    recentPer90.aerials_won = per90(totals.aerials_won, minutes);
    recentPer90.offsides = per90(totals.offsides, minutes);
    recentPer90.yellow_cards = per90(totals.yellow_cards, minutes);
    recentPer90.saves = per90(totals.saves, minutes);
    recentPer90.xg = per90(totals.xg, minutes);
    recentPer90.xa = per90(totals.xa, minutes);
  }

  const recentPct: { accurate_pass_pct?: number } = {};
  const recentPassPct = average(passPctValues);
  if (recentPassPct !== null) recentPct.accurate_pass_pct = recentPassPct;

  return {
    sampleMatches,
    expectedMinutes,
    recentPer90,
    recentPct,
  };
}

export function getRecentRowSortTime(row: PlayerRecentRow) {
  const fixtureDateTs = Date.parse(String(row.fixture?.date ?? ''));
  if (Number.isFinite(fixtureDateTs)) return fixtureDateTs;
  const updatedAtTs = Date.parse(String(row.updated_at ?? ''));
  if (Number.isFinite(updatedAtTs)) return updatedAtTs;
  return 0;
}

export function fallbackExpectedMinutes(candidate: PlayerCandidate) {
  return candidate.isStarter ? 76 : 58;
}

export function playerCandidateKey(playerId: number, teamId: number) {
  return `${teamId}:${playerId}`;
}

export function resolveSettledActualValue(params: {
  card: PredictionCard;
  context: MinimalFixtureContext;
  matchStats: MatchStatRow;
  playerRowsByKey: Map<string, PlayerRecentRow>;
}) {
  const { card, context, matchStats, playerRowsByKey } = params;
  const totalCards = sumMaybe(
    sumMaybe(matchStats.yellow_cards_home, matchStats.yellow_cards_away),
    sumMaybe(matchStats.red_cards_home, matchStats.red_cards_away),
  );

  if (card.scope === 'match') {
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

  if (card.scope === 'referee') {
    if (card.marketKey === 'ref_match_fouls') {
      return sumMaybe(matchStats.fouls_home, matchStats.fouls_away);
    }
    if (card.marketKey === 'ref_match_yellow_cards') {
      return sumMaybe(matchStats.yellow_cards_home, matchStats.yellow_cards_away);
    }
    if (card.marketKey === 'ref_match_red_cards') {
      return sumMaybe(matchStats.red_cards_home, matchStats.red_cards_away);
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
    if (card.marketKey === 'player_fouls_drawn') return asNumberNullable(row.fouls_drawn);
    if (card.marketKey === 'player_interceptions') return asNumberNullable(row.interceptions);
    if (card.marketKey === 'player_passes') return asNumberNullable(row.passes);
    if (card.marketKey === 'player_key_passes') return asNumberNullable(row.key_passes);
    if (card.marketKey === 'player_successful_dribbles') {
      return asNumberNullable(row.successful_dribbles);
    }
    if (card.marketKey === 'player_duels_won') return asNumberNullable(row.duels_won);
    if (card.marketKey === 'player_aerials_won') return asNumberNullable(row.aerials_won);
    if (card.marketKey === 'player_offsides') return asNumberNullable(row.offsides);
    if (card.marketKey === 'player_yellow_card') return asNumberNullable(row.yellow_cards);
    if (card.marketKey === 'player_saves') return asNumberNullable(row.saves);
    if (card.marketKey === 'player_xg') return asNumberNullable(row.expected_goals);
    if (card.marketKey === 'player_xa') return asNumberNullable(row.expected_assists);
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
  if (card.marketKey === 'team_xg') {
    return pickSideValue(matchStats.expected_goals_home, matchStats.expected_goals_away);
  }
  if (card.marketKey === 'team_attacks') {
    return pickSideValue(matchStats.attacks_home, matchStats.attacks_away);
  }
  if (card.marketKey === 'team_dangerous_attacks') {
    return pickSideValue(matchStats.dangerous_attacks_home, matchStats.dangerous_attacks_away);
  }
  if (card.marketKey === 'team_crosses') {
    return pickSideValue(matchStats.total_crosses_home, matchStats.total_crosses_away);
  }
  return null;
}

export function isFinalFixtureStatus(status: string | null) {
  const normalized = String(status ?? '')
    .trim()
    .toUpperCase();
  return normalized ? FINAL_STATUSES.has(normalized) : false;
}

export function roundProbability(probability: number) {
  return Math.round(clamp(probability, 0, 1) * 100);
}

export function createMarketLikeTelemetryCollector() {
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

export function formatTelemetryLine(line: number) {
  if (!Number.isFinite(line)) return 'na';
  return (Math.round(line * 10) / 10).toFixed(1);
}

export function limitPredictionCards<T extends { scope: 'team' | 'player' | 'referee' | 'match' }>(
  cards: T[],
) {
  const maxTotal = 640;
  const maxPlayer = 360;
  const maxTeam = 140;
  const maxMatch = 80;
  const maxReferee = 60;

  const out: T[] = [];
  let playerCount = 0;
  let teamCount = 0;
  let matchCount = 0;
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

    if (card.scope === 'match') {
      if (matchCount >= maxMatch) continue;
      out.push(card);
      matchCount += 1;
      continue;
    }

    if (refereeCount >= maxReferee) continue;
    out.push(card);
    refereeCount += 1;
  }

  return out;
}

export function compressPredictionCards<T>(cards: T[]) {
  return cards;
}
