import { render } from '@testing-library/react-native';
import React from 'react';

import Route from '../standings';

const mockUseLeagueContext = jest.fn();

jest.mock('@/app-lib/league/LeagueContext', () => ({
  useLeagueContext: () => mockUseLeagueContext(),
}));

jest.mock('@/app-lib/league/LeagueTabFrame', () => ({
  LeagueTabFrame: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

jest.mock('@/modules/leagues/standings', () => ({
  StandingsScreen: () => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { Text } = require('react-native');

    return <Text testID="standings.screen">standings</Text>;
  },
}));

describe('league standings route', () => {
  it('renders StandingsScreen for non domestic_cup leagues', () => {
    mockUseLeagueContext.mockReturnValue({
      leagueId: '24',
      leagueData: { subType: 'domestic' },
    });

    const { getByTestId } = render(<Route />);

    expect(getByTestId('standings.screen')).toBeTruthy();
  });

  it('renders StandingsScreen also for domestic_cup leagues', () => {
    mockUseLeagueContext.mockReturnValue({
      leagueId: '24',
      leagueData: {
        subType: 'domestic_cup',
        season: 2025,
        backgroundColor: '#102A9C',
        textColor: '#F0F3FF',
      },
    });

    const { getByTestId } = render(<Route />);

    expect(getByTestId('standings.screen')).toBeTruthy();
  });
});
