import { ThemeProvider } from '@shopify/restyle';
import { render } from '@testing-library/react-native';
import React from 'react';

import { baseTheme } from '@/core/theme/theme';
import { NextMatchCard } from '@/modules/team/overview/components/NextMatchCard';
import type { FixtureRow } from '@/modules/team/overview/types';

jest.mock('expo-router', () => ({
  useRouter: () => ({ push: jest.fn() }),
}));

const renderWithTheme = (ui: React.ReactElement) =>
  render(<ThemeProvider theme={baseTheme}>{ui}</ThemeProvider>);

const match: FixtureRow = {
  id: 10,
  date: '2024-02-01T20:00:00.000Z',
  status: 'NS',
  home_team_id: 5,
  away_team_id: 6,
  score_home: null,
  score_away: null,
  home_team: { id: 5, name: 'Alpha', logo: 'alpha.png' },
  away_team: { id: 6, name: 'Beta', logo: 'beta.png' },
};

describe('NextMatchCard', () => {
  it('renders next match details', () => {
    const { getByText } = renderWithTheme(<NextMatchCard match={match} />);

    expect(getByText('Prossima Partita')).toBeTruthy();
    expect(getByText('Alpha')).toBeTruthy();
    expect(getByText('Beta')).toBeTruthy();
    expect(getByText('VS')).toBeTruthy();
  });
});
