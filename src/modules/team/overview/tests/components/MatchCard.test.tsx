import { ThemeProvider } from '@shopify/restyle';
import { render } from '@testing-library/react-native';
import React from 'react';

import { baseTheme } from '@/core/theme/theme';
import { MatchCard } from '@/modules/team/overview/components/MatchCard';
import type { FixtureRow } from '@/modules/team/overview/services/schemas';

jest.mock('expo-router', () => ({
  useRouter: () => ({ push: jest.fn() }),
}));

const renderWithTheme = (ui: React.ReactElement) =>
  render(<ThemeProvider theme={baseTheme}>{ui}</ThemeProvider>);

const baseMatch: FixtureRow = {
  id: 1,
  date: '2024-01-10T15:00:00.000Z',
  status: 'NS',
  home_team_id: 10,
  away_team_id: 20,
  score_home: null,
  score_away: null,
  home_team: { id: 10, name: 'Home', logo: 'home.png' },
  away_team: { id: 20, name: 'Away', logo: 'away.png' },
};

describe('MatchCard', () => {
  it('shows VS when match is not finished', () => {
    const { getByText } = renderWithTheme(
      <MatchCard match={baseMatch} teamId="10" clickable={false} />,
    );

    expect(getByText('VS')).toBeTruthy();
    expect(getByText('Home')).toBeTruthy();
    expect(getByText('Away')).toBeTruthy();
  });

  it('shows score for finished match', () => {
    const finishedMatch: FixtureRow = {
      ...baseMatch,
      status: 'FT',
      score_home: 2,
      score_away: 1,
    };

    const { getByText } = renderWithTheme(
      <MatchCard match={finishedMatch} teamId="10" clickable />,
    );

    expect(getByText('2 - 1')).toBeTruthy();
  });

  it('handles draw result', () => {
    const drawMatch: FixtureRow = {
      ...baseMatch,
      status: 'FT',
      score_home: 1,
      score_away: 1,
    };

    const { getByText } = renderWithTheme(
      <MatchCard match={drawMatch} teamId="20" clickable={false} />,
    );

    expect(getByText('1 - 1')).toBeTruthy();
  });
});
