// File: src/modules/match/completed/formations/__tests__/useMatchSubstitutions.hook.test.ts
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import React, { createElement } from 'react';

import { ASSIST_EVENT_TYPE } from '@/shared/components/EventIcon';

import { useMatchSubstitutions } from '../hooks/useMatchSubstitutions';
import * as cardsSvc from '../services/getCardEvents';
import * as goalsSvc from '../services/getGoalEvents';
import * as subsSvc from '../services/getSubstitutionEvents';
import * as coachSvc from '../services/getTeamCoach';
import type { TCardEventRow, TGoalEventRow, TSubEventRow } from '../services/schemas';

const goalsSpy = jest.spyOn(goalsSvc, 'getGoalEvents');
const cardsSpy = jest.spyOn(cardsSvc, 'getCardEvents');
const subsSpy = jest.spyOn(subsSvc, 'getSubstitutionEvents');
const coachSpy = jest.spyOn(coachSvc, 'getTeamCoach');

beforeEach(() => {
  goalsSpy.mockResolvedValue([] as unknown as TGoalEventRow[]);
  cardsSpy.mockResolvedValue([] as unknown as TCardEventRow[]);
  coachSpy.mockResolvedValue(null);
  subsSpy.mockResolvedValue([
    {
      minute: 60,
      player: { id: 10, display_name: 'In' },
      related_player: { id: 20, display_name: 'Out', team_id: 1 },
    },
  ] as unknown as TSubEventRow[]);
});

function wrapper({ children }: { children: React.ReactNode }) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } });
  return createElement(QueryClientProvider, { client }, children as React.ReactNode);
}

describe('useMatchSubstitutions', () => {
  it('filters by home/away', async () => {
    const { result, rerender } = renderHook(
      () => useMatchSubstitutions({ fixtureId: 'f', homeTeamId: 1, awayTeamId: 2 }),
      { wrapper },
    );
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.all.length).toBe(1);

    // default home
    expect(result.current.filtered.length).toBe(1);
    // set home
    act(() => {
      result.current.setFilter('home');
    });
    rerender({});
    await waitFor(() => expect(result.current.filter).toBe('home'));
    expect(result.current.grouped.home.length).toBe(1);
    // set away
    act(() => {
      result.current.setFilter('away');
    });
    rerender({});
    await waitFor(() => expect(result.current.filter).toBe('away'));
    expect(result.current.grouped.away.length).toBe(0);
  });

  it('attaches goal, assist and card icons to incoming player', async () => {
    subsSpy.mockResolvedValue([
      {
        id: 1,
        minute: 75,
        team_id: 1,
        player: { id: 10, display_name: 'In' },
        related_player: { id: 20, display_name: 'Out' },
      },
    ] as unknown as TSubEventRow[]);

    goalsSpy.mockResolvedValue([
      { id: 101, player_id: 10, minute: 70, type: 14 },
      { id: 102, player_id: 99, related_player_id: 10, minute: 30, type: 14 },
    ] as unknown as TGoalEventRow[]);

    cardsSpy.mockResolvedValue([
      { id: 201, player_id: 10, minute: 10, type: 19 },
    ] as unknown as TCardEventRow[]);

    const { result } = renderHook(
      () => useMatchSubstitutions({ fixtureId: 'f', homeTeamId: 1, awayTeamId: 2 }),
      { wrapper },
    );

    await waitFor(() => expect(result.current.isLoading).toBe(false));

    const item = result.current.filtered[0];
    expect(item?.iconsIn).toEqual([
      { key: 'card-201-primary', typeId: 19, minute: 10 },
      { key: 'goal-102-assist', typeId: ASSIST_EVENT_TYPE, minute: 30 },
      { key: 'goal-101-primary', typeId: 14, minute: 70 },
    ]);
    expect(result.current.isEmpty).toBe(false);
  });

  it('uses the preloaded fixture batch only for the incoming player rating', async () => {
    subsSpy.mockResolvedValue([
      {
        id: 1,
        minute: 75,
        team_id: 1,
        player: { id: 10, display_name: 'In' },
        related_player: { id: 20, display_name: 'Out' },
      },
    ] as unknown as TSubEventRow[]);

    const { result } = renderHook(
      () =>
        useMatchSubstitutions({
          fixtureId: 'f',
          homeTeamId: 1,
          awayTeamId: 2,
          playerStats: [
            { fixture_id: 'f', player_id: 10, rating: 7.2 },
            { fixture_id: 'f', player_id: 20, rating: 4.1 },
          ],
        }),
      { wrapper },
    );

    await waitFor(() => expect(result.current.isLoading).toBe(false));

    expect(result.current.filtered[0]?.ratingIn).toBe(7.2);
  });

  it('keeps missing or zero incoming ratings unavailable across multiple substitutions', async () => {
    subsSpy.mockResolvedValue([
      {
        id: 1,
        minute: 60,
        team_id: 1,
        player: { id: 10, display_name: 'Rated in' },
        related_player: { id: 20, display_name: 'Out one' },
      },
      {
        id: 2,
        minute: 75,
        team_id: 1,
        player: { id: 11, display_name: 'Unrated in' },
        related_player: { id: 21, display_name: 'Out two' },
      },
    ] as unknown as TSubEventRow[]);

    const { result } = renderHook(
      () =>
        useMatchSubstitutions({
          fixtureId: 'f',
          homeTeamId: 1,
          awayTeamId: 2,
          playerStats: [
            { fixture_id: 'f', player_id: 10, rating: 6.4 },
            { fixture_id: 'f', player_id: 11, rating: 0 },
            { fixture_id: 'f', player_id: 21, rating: 9.9 },
          ],
        }),
      { wrapper },
    );

    await waitFor(() => expect(result.current.isLoading).toBe(false));

    expect(result.current.filtered.map((item) => item.ratingIn)).toEqual([6.4, null]);
  });

  it('sorts substitutions chronologically from earliest to latest', async () => {
    subsSpy.mockResolvedValue([
      {
        id: 1,
        minute: 75,
        team_id: 1,
        player: { id: 10, display_name: 'Late In' },
        related_player: { id: 20, display_name: 'Late Out' },
      },
      {
        id: 2,
        minute: '45+2',
        team_id: 1,
        player: { id: 11, display_name: 'Stoppage In' },
        related_player: { id: 21, display_name: 'Stoppage Out' },
      },
      {
        id: 3,
        minute: 30,
        team_id: 1,
        player: { id: 12, display_name: 'Early In' },
        related_player: { id: 22, display_name: 'Early Out' },
      },
      {
        id: 4,
        minute: 46,
        team_id: 1,
        player: { id: 13, display_name: 'Second Half In' },
        related_player: { id: 23, display_name: 'Second Half Out' },
      },
    ] as unknown as TSubEventRow[]);

    const { result } = renderHook(
      () => useMatchSubstitutions({ fixtureId: 'f', homeTeamId: 1, awayTeamId: 2 }),
      { wrapper },
    );

    await waitFor(() => expect(result.current.isLoading).toBe(false));

    expect(result.current.all.map((item) => item.minute)).toEqual([30, '45+2', 46, 75]);
    expect(result.current.filtered.map((item) => item.player?.display_name)).toEqual([
      'Early In',
      'Stoppage In',
      'Second Half In',
      'Late In',
    ]);
  });
});
