import { describe, expect, it } from '@jest/globals';

import {
  DEFAULT_FIRST_HALF_SHARE,
  blendHalfTimeShare,
  buildHalfTimeCalibrationFromRows,
  computeLeagueHalfTimeShare,
  computeTeamHalfTimeShare,
  isValidHalfTimeCalibrationRow,
} from '../services/halfTimeCalibration';

describe('halfTimeCalibration', () => {
  it('validates coherent FT/HT rows', () => {
    expect(
      isValidHalfTimeCalibrationRow({
        score_home: 2,
        score_away: 1,
        ht_home: 1,
        ht_away: 0,
      }),
    ).toBe(true);

    expect(
      isValidHalfTimeCalibrationRow({
        score_home: 1,
        score_away: 0,
        ht_home: 2,
        ht_away: 0,
      }),
    ).toBe(false);
  });

  it('computes team and league shares from valid rows only', () => {
    const rows = [
      {
        home_team_id: 10,
        away_team_id: 20,
        score_home: 2,
        score_away: 1,
        ht_home: 1,
        ht_away: 0,
      },
      {
        home_team_id: 30,
        away_team_id: 10,
        score_home: 1,
        score_away: 3,
        ht_home: 1,
        ht_away: 2,
      },
      {
        home_team_id: 10,
        away_team_id: 40,
        score_home: 0,
        score_away: 0,
        ht_home: 0,
        ht_away: 0,
      }, // excluded: denominator 0
    ];

    const teamShare = computeTeamHalfTimeShare(rows, '10');
    const leagueShare = computeLeagueHalfTimeShare(rows);

    expect(teamShare.validMatches).toBe(2);
    expect(teamShare.share).toBeCloseTo(3 / 5, 8);
    expect(leagueShare).toBeCloseTo(4 / 7, 8);
  });

  it('blends team share with league baseline and clamps', () => {
    expect(
      blendHalfTimeShare({
        teamShare: null,
        leagueShare: null,
        validMatches: 0,
      }),
    ).toBeCloseTo(DEFAULT_FIRST_HALF_SHARE, 8);

    const blended = blendHalfTimeShare({
      teamShare: 0.62,
      leagueShare: 0.5,
      validMatches: 20,
    });
    expect(blended).toBeCloseTo(0.62, 8);
  });

  it('builds calibration for both teams with hybrid logic', () => {
    const homeRows = [
      {
        home_team_id: 1,
        away_team_id: 2,
        score_home: 2,
        score_away: 1,
        ht_home: 1,
        ht_away: 0,
      },
    ];
    const awayRows = [
      {
        home_team_id: 4,
        away_team_id: 2,
        score_home: 0,
        score_away: 2,
        ht_home: 0,
        ht_away: 1,
      },
    ];
    const leagueRows = [...homeRows, ...awayRows];

    const out = buildHalfTimeCalibrationFromRows({
      homeRows,
      awayRows,
      leagueRows,
      homeTeamId: '1',
      awayTeamId: '2',
    });

    expect(out.homeShare).toBeGreaterThan(0.3);
    expect(out.homeShare).toBeLessThan(0.65);
    expect(out.awayShare).toBeGreaterThan(0.3);
    expect(out.awayShare).toBeLessThan(0.65);
    expect(out.homeValidMatches).toBe(1);
    expect(out.awayValidMatches).toBe(1);
  });
});
