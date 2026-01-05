/* eslint-disable @typescript-eslint/no-explicit-any */
import React from 'react';
import TestRenderer, { act, create } from 'react-test-renderer';

jest.mock('../../hooks/useTeamOverview', () => ({
  useTeamOverview: () => ({
    loading: false,
    error: null,
    form: { results: ['W', 'D', 'L'], wins: 1, draws: 1, losses: 1 },
    performanceHighlights: [
      {
        key: 'avg_possession',
        label: 'Possesso',
        position: 2,
        total: 20,
        value: 60,
        direction: 'top',
        format: 'percent',
      },
    ],
    leaders: {
      goals: { id: '1', name: 'Player 1', metric: 'goals', value: 5, matchesPlayed: 10 },
      assists: null,
      rating: null,
    },
    insights: [{ message: 'm', type: 'increase', period: 'last10', context: 'generale' }],
    refetchAll: jest.fn(),
  }),
}));

// Mock expo-image Image to avoid RN native linking in tests
jest.mock('expo-image', () => ({ Image: 'ExpoImageMock' }));

import { TeamOverviewTabScreen } from '@/modules/team/overview/screens/TeamOverviewTabScreen';

describe('TeamOverviewTabScreen', () => {
  test('renders overview content', async () => {
    let tree: TestRenderer.ReactTestRenderer;
    await act(async () => {
      tree = create(
        <TeamOverviewTabScreen teamId={'10'} teamData={{ name: 'Team X' }} leagueId={99} />,
      );
    });
    expect(tree!.toJSON()).toBeTruthy();
  });
});
