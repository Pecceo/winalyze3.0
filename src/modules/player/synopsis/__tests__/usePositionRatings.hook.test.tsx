import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react-native';
import React, { createElement } from 'react';

jest.mock('../services/getLineups', () => ({
  getLineups: jest.fn(),
}));

jest.mock('../services/getMatchRatings', () => ({
  getMatchRatings: jest.fn(),
}));

import {
  getTacticalRowAnchor,
  normalizeLineupPosition,
  parseFormationField,
  usePositionRatings,
} from '../hooks/usePositionRatings';
import { getLineups } from '../services/getLineups';
import { getMatchRatings } from '../services/getMatchRatings';

const mockedGetLineups = jest.mocked(getLineups);
const mockedGetMatchRatings = jest.mocked(getMatchRatings);

function createHookHarness() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
      },
    },
  });

  const wrapper = ({ children }: { children: React.ReactNode }) =>
    createElement(QueryClientProvider, { client: queryClient }, children);

  return { queryClient, wrapper };
}

describe('usePositionRatings', () => {
  beforeEach(() => {
    mockedGetLineups.mockReset();
    mockedGetMatchRatings.mockReset();
  });

  it('parses formation_field as row:col', () => {
    expect(parseFormationField('2:3')).toEqual({ row: 2, col: 3 });
    expect(parseFormationField('4-2-3-1#2-3')).toEqual({ row: 2, col: 3 });
  });

  it('reconstructs row slot counts from formation digits', () => {
    expect(
      normalizeLineupPosition({
        formation_field: '3:2',
        team_id: 10,
        type_id: 11,
        fixture: {
          home_team_id: 10,
          away_team_id: 20,
          lineups_home: '433',
          lineups_away: '352',
        },
      }),
    ).toEqual({
      key: '3:2:3',
      row: 3,
      col: 2,
      colCount: 3,
      rowCount: 4,
    });

    expect(
      normalizeLineupPosition({
        formation_field: '3:5',
        team_id: 20,
        type_id: 11,
        fixture: {
          home_team_id: 10,
          away_team_id: 20,
          lineups_home: '433',
          lineups_away: '352',
        },
      }),
    ).toEqual({
      key: '3:5:5',
      row: 3,
      col: 5,
      colCount: 5,
      rowCount: 4,
    });
  });

  it('mirrors home rows into the neutral player-field perspective', () => {
    expect(
      normalizeLineupPosition({
        formation_field: '2:4',
        team_id: 10,
        type_id: 11,
        fixture: {
          home_team_id: 10,
          away_team_id: 20,
          lineups_home: '4231',
          lineups_away: '4231',
        },
      }),
    ).toEqual({
      key: '2:1:4',
      row: 2,
      col: 1,
      colCount: 4,
      rowCount: 5,
    });

    expect(
      normalizeLineupPosition({
        formation_field: '2:1',
        team_id: 20,
        type_id: 11,
        fixture: {
          home_team_id: 10,
          away_team_id: 20,
          lineups_home: '4231',
          lineups_away: '4231',
        },
      }),
    ).toEqual({
      key: '2:1:4',
      row: 2,
      col: 1,
      colCount: 4,
      rowCount: 5,
    });
  });

  it('keeps two-slot rows neutral', () => {
    expect(
      normalizeLineupPosition({
        formation_field: '4:1',
        team_id: 20,
        type_id: 11,
        fixture: {
          home_team_id: 10,
          away_team_id: 20,
          lineups_home: '433',
          lineups_away: '352',
        },
      }),
    ).toEqual({
      key: '4:1:2',
      row: 4,
      col: 1,
      colCount: 2,
      rowCount: 4,
    });
  });

  it('anchors four-line midfield rows below advanced bands', () => {
    expect(getTacticalRowAnchor(3, 4)).toBeGreaterThan(getTacticalRowAnchor(4, 5));
    expect(getTacticalRowAnchor(3, 4)).toBeLessThan(0.5);
  });

  it('merges home and away provider slots into one tactical bucket', async () => {
    mockedGetLineups.mockResolvedValue([
      {
        fixture_id: 'home-1',
        formation_field: '2:4',
        team_id: 1087,
        type_id: 11,
        fixture: {
          id: 101,
          date: '2025-01-15T19:45:00.000Z',
          status: 'FT',
          round: '21',
          home_team_id: 1087,
          away_team_id: 340,
          score_home: 2,
          score_away: 0,
          lineups_home: '4231',
          lineups_away: '4231',
          home_team: { id: 1087, name: 'Alpha', logo: null },
          away_team: { id: 340, name: 'Beta', logo: null },
        },
      },
      {
        fixture_id: 'away-1',
        formation_field: '2:1',
        team_id: 1087,
        type_id: 11,
        fixture: {
          id: 102,
          date: '2025-02-01T19:45:00.000Z',
          status: 'FT',
          round: '22',
          home_team_id: 357,
          away_team_id: 1087,
          score_home: 1,
          score_away: 1,
          lineups_home: '4231',
          lineups_away: '4231',
          home_team: { id: 357, name: 'Gamma', logo: null },
          away_team: { id: 1087, name: 'Alpha', logo: null },
        },
      },
    ]);
    mockedGetMatchRatings.mockResolvedValue([
      { fixture_id: 'home-1', rating: 6.5 },
      { fixture_id: 'away-1', rating: 7.5 },
    ]);

    const { queryClient, wrapper } = createHookHarness();
    const { result, unmount } = renderHook(() => usePositionRatings('361906'), {
      wrapper,
    });

    await waitFor(() => expect(result.current.data).toHaveLength(1));
    expect(result.current.data[0]).toEqual(
      expect.objectContaining({
        position: '2:1:4',
        row: 2,
        col: 1,
        colCount: 4,
        rowCount: 5,
        displayY: 0.69,
        averageRating: 7,
        matchesPlayed: 2,
      }),
    );
    expect(result.current.data[0]?.matches.map((entry) => entry.fixtureId)).toEqual([
      'away-1',
      'home-1',
    ]);
    await waitFor(() => expect(queryClient.isFetching()).toBe(0));
    unmount();
    queryClient.clear();
  });

  it('derives position ratings only from canonical-final lineups supplied by Synopsis', async () => {
    mockedGetLineups.mockResolvedValue([
      {
        fixture_id: 'final-aet',
        formation_field: '2:1',
        team_id: 1087,
        type_id: 11,
        fixture: {
          id: 201,
          date: '2025-02-01T19:45:00.000Z',
          status: 'AET',
          home_team_id: 1087,
          away_team_id: 340,
          lineups_home: '433',
          lineups_away: '352',
        },
      },
      {
        fixture_id: 'final-pen',
        formation_field: '2:1',
        team_id: 1087,
        type_id: 11,
        fixture: {
          id: 202,
          date: '2025-02-08T19:45:00.000Z',
          status: 'PEN',
          home_team_id: 1087,
          away_team_id: 340,
          lineups_home: '433',
          lineups_away: '352',
        },
      },
    ]);
    mockedGetMatchRatings.mockResolvedValue([
      { fixture_id: 'final-aet', rating: 6.5 },
      { fixture_id: 'final-pen', rating: 7.5 },
    ]);

    const { queryClient, wrapper } = createHookHarness();
    const { result, unmount } = renderHook(() => usePositionRatings('361906'), {
      wrapper,
    });

    await waitFor(() => expect(result.current.data).toHaveLength(1));
    expect(mockedGetMatchRatings).toHaveBeenCalledWith(
      '361906',
      ['final-aet', 'final-pen'],
      expect.anything(),
    );
    expect(result.current.data[0]).toMatchObject({ matchesPlayed: 2, averageRating: 7 });
    await waitFor(() => expect(queryClient.isFetching()).toBe(0));
    unmount();
    queryClient.clear();
  });
});
