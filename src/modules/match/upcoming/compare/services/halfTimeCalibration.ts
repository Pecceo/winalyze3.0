export const DEFAULT_FIRST_HALF_SHARE = 0.45;
const MIN_FIRST_HALF_SHARE = 0.3;
const MAX_FIRST_HALF_SHARE = 0.65;

export type HalfTimeCalibrationRow = {
  home_team_id?: number | string | null;
  away_team_id?: number | string | null;
  score_home?: number | null;
  score_away?: number | null;
  ht_home?: number | null;
  ht_away?: number | null;
};

export type TeamHalfTimeShare = {
  share: number | null;
  validMatches: number;
};

export type CompareHalfTimeCalibration = {
  homeShare: number;
  awayShare: number;
  leagueShare: number | null;
  homeTeamShare: number | null;
  awayTeamShare: number | null;
  homeValidMatches: number;
  awayValidMatches: number;
};

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));

const toScore = (value: number | null | undefined): number | null => {
  const numeric = Number(value);
  if (!Number.isFinite(numeric) || numeric < 0 || !Number.isInteger(numeric)) return null;
  return numeric;
};

const toId = (value: number | string | null | undefined): string | null => {
  if (value === null || value === undefined) return null;
  const normalized = String(value).trim();
  return normalized.length > 0 ? normalized : null;
};

export function isValidHalfTimeCalibrationRow(row: HalfTimeCalibrationRow): boolean {
  const scoreHome = toScore(row.score_home);
  const scoreAway = toScore(row.score_away);
  const htHome = toScore(row.ht_home);
  const htAway = toScore(row.ht_away);
  if (scoreHome === null || scoreAway === null || htHome === null || htAway === null) return false;
  if (htHome > scoreHome || htAway > scoreAway) return false;
  if (scoreHome + scoreAway <= 0) return false;
  return true;
}

export function computeTeamHalfTimeShare(
  rows: HalfTimeCalibrationRow[],
  teamId: string,
): TeamHalfTimeShare {
  let htGoals = 0;
  let ftGoals = 0;
  let validMatches = 0;

  rows.forEach((row) => {
    if (!isValidHalfTimeCalibrationRow(row)) return;

    const homeTeamId = toId(row.home_team_id);
    const awayTeamId = toId(row.away_team_id);
    const isHomeTeam = homeTeamId === teamId;
    const isAwayTeam = awayTeamId === teamId;
    if (!isHomeTeam && !isAwayTeam) return;

    const scoreHome = toScore(row.score_home);
    const scoreAway = toScore(row.score_away);
    const htHome = toScore(row.ht_home);
    const htAway = toScore(row.ht_away);
    if (scoreHome === null || scoreAway === null || htHome === null || htAway === null) return;

    validMatches += 1;
    if (isHomeTeam) {
      ftGoals += scoreHome;
      htGoals += htHome;
    } else {
      ftGoals += scoreAway;
      htGoals += htAway;
    }
  });

  if (ftGoals <= 0) {
    return { share: null, validMatches };
  }

  return { share: htGoals / ftGoals, validMatches };
}

export function computeLeagueHalfTimeShare(rows: HalfTimeCalibrationRow[]): number | null {
  let htGoals = 0;
  let ftGoals = 0;

  rows.forEach((row) => {
    if (!isValidHalfTimeCalibrationRow(row)) return;

    const scoreHome = toScore(row.score_home);
    const scoreAway = toScore(row.score_away);
    const htHome = toScore(row.ht_home);
    const htAway = toScore(row.ht_away);
    if (scoreHome === null || scoreAway === null || htHome === null || htAway === null) return;

    ftGoals += scoreHome + scoreAway;
    htGoals += htHome + htAway;
  });

  if (ftGoals <= 0) return null;
  return htGoals / ftGoals;
}

export function blendHalfTimeShare(params: {
  teamShare: number | null;
  leagueShare: number | null;
  validMatches: number;
}): number {
  const baseShare = params.leagueShare ?? DEFAULT_FIRST_HALF_SHARE;
  if (params.teamShare === null) {
    return clamp(baseShare, MIN_FIRST_HALF_SHARE, MAX_FIRST_HALF_SHARE);
  }

  const weight = clamp(params.validMatches / 20, 0, 1);
  const blended = baseShare * (1 - weight) + params.teamShare * weight;
  return clamp(blended, MIN_FIRST_HALF_SHARE, MAX_FIRST_HALF_SHARE);
}

export function buildHalfTimeCalibrationFromRows(params: {
  homeRows: HalfTimeCalibrationRow[];
  awayRows: HalfTimeCalibrationRow[];
  leagueRows: HalfTimeCalibrationRow[];
  homeTeamId: string;
  awayTeamId: string;
}): CompareHalfTimeCalibration {
  const leagueShare = computeLeagueHalfTimeShare(params.leagueRows);
  const homeTeamShare = computeTeamHalfTimeShare(params.homeRows, params.homeTeamId);
  const awayTeamShare = computeTeamHalfTimeShare(params.awayRows, params.awayTeamId);

  return {
    homeShare: blendHalfTimeShare({
      teamShare: homeTeamShare.share,
      leagueShare,
      validMatches: homeTeamShare.validMatches,
    }),
    awayShare: blendHalfTimeShare({
      teamShare: awayTeamShare.share,
      leagueShare,
      validMatches: awayTeamShare.validMatches,
    }),
    leagueShare,
    homeTeamShare: homeTeamShare.share,
    awayTeamShare: awayTeamShare.share,
    homeValidMatches: homeTeamShare.validMatches,
    awayValidMatches: awayTeamShare.validMatches,
  };
}
