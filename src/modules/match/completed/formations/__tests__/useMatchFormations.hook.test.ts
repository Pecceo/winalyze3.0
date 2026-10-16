import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react-native';
import React, { createElement } from 'react';

import { logger } from '@/core/logger/logger';
import { ASSIST_EVENT_TYPE } from '@/shared/components/EventIcon';

import { useMatchFormations } from '../hooks/useMatchFormations';
import * as cardsSvc from '../services/getCardEvents';
import * as goalsSvc from '../services/getGoalEvents';
import * as lineupsSvc from '../services/getLineups';
import * as statsSvc from '../services/getPlayerMatchStats';
import type {
  TCardEventRow,
  TGoalEventRow,
  TLineupRow,
  TPlayerMatchStatsRow,
} from '../services/schemas';

jest.mock('@/core/analytics', () => ({ track: jest.fn() }));
jest.mock('@/core/i18n', () => ({ t: (_k: string, d?: string) => d ?? _k }));
jest.mock('@/core/logger/logger', () => ({
  logger: { error: jest.fn(), warn: jest.fn(), info: jest.fn() },
}));

type HookWrapperProps = { children: React.ReactNode };

function wrapper({ children }: HookWrapperProps) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: 0 } },
  });
  return createElement(QueryClientProvider, { client }, children as React.ReactNode);
}

describe('useMatchFormations', () => {
  it('builds players, formations, events and MVP', async () => {
    jest.spyOn(lineupsSvc, 'getLineups').mockResolvedValue([
      {
        fixture_id: 1,
        team_id: 10,
        player_id: 1,
        formation_field: '1:1',
        captain: true,
        player: { id: 1, display_name: 'Home GK', jersey: 1, image_path: 'home.png', team_id: 10 },
      },
      {
        fixture_id: 1,
        team_id: 10,
        player_id: 4,
        formation_field: '2:1',
        captain: false,
        player: { id: 4, display_name: 'Home DEF', jersey: 4, image_path: null, team_id: 10 },
      },
      {
        fixture_id: 1,
        team_id: 20,
        player_id: 2,
        formation_field: '2:1',
        captain: false,
        player: { id: 2, display_name: 'Away DEF', jersey: 5, image_path: 'away.png', team_id: 20 },
      },
      {
        fixture_id: 1,
        team_id: 10,
        player_id: 99,
        formation_field: 'bad',
        captain: false,
        player: { id: 99, display_name: 'Invalid', jersey: 99, team_id: 10 },
      },
    ] as TLineupRow[]);

    jest.spyOn(statsSvc, 'getPlayerMatchStats').mockResolvedValue([
      { fixture_id: 1, player_id: 1, rating: 7.5, goals: 1, assist: 0 },
      { fixture_id: 1, player_id: 2, rating: 6.1, goals: 0, assist: 0 },
    ] as TPlayerMatchStatsRow[]);

    jest
      .spyOn(goalsSvc, 'getGoalEvents')
      .mockResolvedValue([
        { id: 101, player_id: 1, related_player_id: 2, minute: 10, type: 14 },
      ] as TGoalEventRow[]);

    jest
      .spyOn(cardsSvc, 'getCardEvents')
      .mockResolvedValue([{ id: 201, player_id: 1, minute: 5, type: 19 }] as TCardEventRow[]);

    const { result } = renderHook(
      () => useMatchFormations({ fixtureId: 1, homeTeamId: 10, awayTeamId: 20 }),
      { wrapper },
    );

    await waitFor(() => expect(result.current.isLoading).toBe(false));

    expect(result.current.playersHome).toHaveLength(2);
    expect(result.current.playersAway).toHaveLength(1);
    expect(result.current.formationHome).toBe('1');
    expect(result.current.formationAway).toBe('1');
    expect(result.current.mvpPlayerId).toBe(1);

    const homeGK = result.current.playersHome.find((p) => p.id === 1);
    expect(homeGK?.eventIcons).toEqual([
      { key: 'card-201-primary', typeId: 19, minute: 5 },
      { key: 'goal-101-primary', typeId: 14, minute: 10 },
    ]);

    const awayDef = result.current.playersAway.find((p) => p.id === 2);
    expect(awayDef?.eventIcons).toEqual([
      { key: 'goal-101-assist', typeId: ASSIST_EVENT_TYPE, minute: 10 },
    ]);
    expect(awayDef?.row).toBe(2);

    expect(logger.warn).toHaveBeenCalled();
  });
});
