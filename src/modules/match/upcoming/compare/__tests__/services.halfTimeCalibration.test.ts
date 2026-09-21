import { describe, expect, it } from '@jest/globals';

import { getHalfTimeCalibration } from '../services/getHalfTimeCalibration';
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

  it('scopes fetched calibration rows to league and season', async () => {
    const eqCalls: Array<[string, string | number]> = [];
    type QueryMock = {
      or: jest.Mock<QueryMock, [string]>;
      eq: jest.Mock<QueryMock, [string, string | number]>;
      order: jest.Mock<QueryMock, [string, { ascending: boolean }]>;
      limit: jest.Mock<QueryMock, [number]>;
      abortSignal: jest.Mock<Promise<{ data: never[]; error: null }>, [AbortSignal]>;
    };
    const query = {} as QueryMock;
    query.or = jest.fn((_filter: string) => query);
    query.eq = jest.fn((column: string, value: string | number) => {
      eqCalls.push([column, value]);
      return query;
    });
    query.order = jest.fn((_field: string, _options: { ascending: boolean }) => query);
    query.limit = jest.fn((_count: number) => query);
    query.abortSignal = jest.fn(async (_signal: AbortSignal) => ({ data: [], error: null }));
    const client = {
      from: jest.fn(() => ({
        select: jest.fn(() => query),
      })),
    };

    await getHalfTimeCalibration({
      homeTeamId: '10',
      awayTeamId: '20',
      leagueId: '390',
      seasonId: 2026,
      client: client as never,
    });

    expect(eqCalls).toEqual([
      ['status', 'FT'],
      ['league_id', 390],
      ['season_id', 2026],
      ['status', 'FT'],
      ['league_id', 390],
      ['season_id', 2026],
      ['league_id', 390],
      ['status', 'FT'],
      ['season_id', 2026],
    ]);
  });
});
