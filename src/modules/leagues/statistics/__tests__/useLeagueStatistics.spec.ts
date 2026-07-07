import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react-native';
import React, { createElement } from 'react';

import { getPlayerCategories, useLeagueStatistics } from '../hooks/useLeagueStatistics';
import * as svc from '../services/queries';
import type { CategoryField } from '../services/schemas';

jest.mock('@/core/analytics', () => ({ track: jest.fn() }));

let queryClient: QueryClient;

function wrapper({ children }: { children: React.ReactNode }) {
  return createElement(QueryClientProvider, { client: queryClient }, children as React.ReactNode);
}

function createPlayer(field: CategoryField, index: number) {
  return {
    id: `${field}-${index}`,
    value: 10 - index,
    name: `Player ${index}`,
    display_name: `Player ${index}`,
    country_id: null,
    photo: 'x',
    team_name: 'Team',
    team_logo: 'logo',
  };
}

beforeEach(() => {
  jest.resetAllMocks();
  queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
      },
    },
  });
  jest.spyOn(svc, 'hasPlayerStatsBelowMinimumMatches').mockResolvedValue(false);
});

afterEach(() => {
  queryClient.clear();
  jest.useRealTimers();
});

describe('useLeagueStatistics', () => {
  it('places G+A after assists and before rating', () => {
    expect(
      getPlayerCategories()
        .map((category) => category.field)
        .slice(0, 4),
    ).toEqual(['total_goals', 'total_assists', 'goal_assist_total', 'rating_avg']);
  });

  it('returns top3 per category and success status', async () => {
    const fetchDataset = jest
      .spyOn(svc, 'fetchLeaguePlayerStatisticsDataset')
      .mockImplementation(async ({ categories }) => {
        return {
          categories: Object.fromEntries(
            categories.map((field) => [
              field,
              {
                list: [
                  createPlayer(field, 1),
                  createPlayer(field, 2),
                  createPlayer(field, 3),
                  createPlayer(field, 4),
                ],
                minMatchesBlocked: false,
                sampleCount: 4,
              },
            ]),
          ),
          failedCategories: [],
        };
      });

    const { result } = renderHook(() => useLeagueStatistics('L1', { seasonId: 2026 }), {
      wrapper,
    });
    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(fetchDataset).toHaveBeenCalledWith(
      expect.objectContaining({ leagueId: 'L1', seasonId: 2026 }),
    );
    expect(result.current.status).toBe('success');
    expect(result.current.failedCategories).toEqual([]);
    expect(result.current.minMatchesBlockedCategories).toEqual([]);

    Object.values(result.current.data).forEach((maybeArr) => {
      if (Array.isArray(maybeArr)) {
        expect(maybeArr).toHaveLength(3);
      }
    });
  });

  it('marks partial failures without losing healthy categories', async () => {
    jest
      .spyOn(svc, 'fetchLeaguePlayerStatisticsDataset')
      .mockImplementation(async ({ categories }) => {
        return {
          categories: Object.fromEntries(
            categories.map((field) => [
              field,
              {
                list:
                  field === 'shots_on_target_avg' || field === 'fouls_avg'
                    ? []
                    : [createPlayer(field, 1), createPlayer(field, 2), createPlayer(field, 3)],
                minMatchesBlocked: false,
                sampleCount: field === 'shots_on_target_avg' || field === 'fouls_avg' ? 0 : 3,
              },
            ]),
          ),
          failedCategories: ['shots_on_target_avg', 'fouls_avg'],
        };
      });

    const { result } = renderHook(() => useLeagueStatistics('L1'), { wrapper });
    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(result.current.status).toBe('partial-error');
    expect(result.current.partialError).toBeInstanceOf(Error);
    expect(result.current.failedCategories).toEqual(
      expect.arrayContaining(['shots_on_target_avg', 'fouls_avg']),
    );
    expect(result.current.data.total_goals).toHaveLength(3);
  });

  it('tracks categories blocked by the minimum matches rule', async () => {
    jest
      .spyOn(svc, 'fetchLeaguePlayerStatisticsDataset')
      .mockImplementation(async ({ categories }) => {
        return {
          categories: Object.fromEntries(
            categories.map((field) => [
              field,
              {
                list: field === 'rating_avg' ? [] : [createPlayer(field, 1)],
                minMatchesBlocked: field === 'rating_avg',
                sampleCount: field === 'rating_avg' ? 0 : 1,
              },
            ]),
          ),
          failedCategories: [],
        };
      });

    const { result } = renderHook(() => useLeagueStatistics('L1'), { wrapper });
    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(result.current.status).toBe('success');
    expect(result.current.minMatchesBlockedCategories).toEqual(['rating_avg']);
    expect(result.current.minimumMatchesRequired).toBe(5);
  });

  it('returns full-error when every category fails', async () => {
    jest.spyOn(svc, 'fetchLeaguePlayerStatisticsDataset').mockRejectedValue(new Error('boom'));

    const { result } = renderHook(() => useLeagueStatistics('L1'), { wrapper });
    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(result.current.status).toBe('full-error');
    expect(result.current.error).toBeInstanceOf(Error);
    expect(result.current.failedCategories).toEqual([]);
  });
});
