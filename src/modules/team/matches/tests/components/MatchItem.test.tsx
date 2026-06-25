import { ThemeProvider } from '@shopify/restyle';
import { render } from '@testing-library/react-native';
import React from 'react';

import { baseTheme } from '@/core/theme/theme';
import { MatchItem } from '@/modules/team/matches/components/MatchItem';
import type { TeamMatch } from '@/modules/team/matches/types';

jest.mock('expo-router', () => ({
  useRouter: () => ({ push: jest.fn() }),
}));

const renderWithTheme = (ui: React.ReactElement) =>
  render(<ThemeProvider theme={baseTheme}>{ui}</ThemeProvider>);

const baseMatch: TeamMatch = {
  id: 1,
  date: '2024-01-10T15:00:00.000Z',
  status: 'FT',
  round: '12',
  league_id: 1,
  season_id: 1,
  home_team_id: 10,
  away_team_id: 20,
  score_home: 2,
  score_away: 1,
  home_team: { id: 10, name: 'Home', logo: undefined },
  away_team: { id: 20, name: 'Away', logo: undefined },
  league: { id: 1, name: 'Serie A', logo: undefined },
};

describe('MatchItem', () => {
  it('renders opponent name and score', () => {
    const { getByText } = renderWithTheme(<MatchItem match={baseMatch} teamId="10" />);

    expect(getByText('Away')).toBeTruthy();
    expect(getByText('2 - 1')).toBeTruthy();
    expect(getByText('Giornata 12')).toBeTruthy();
  });

  it('renders VS for scheduled match', () => {
    const scheduled: TeamMatch = { ...baseMatch, status: 'NS', score_home: null, score_away: null };

    const { getByText } = renderWithTheme(<MatchItem match={scheduled} teamId="10" />);

    expect(getByText('VS')).toBeTruthy();
  });

  it('does not render raw FTP status for upcoming match', () => {
    const scheduled: TeamMatch = {
      ...baseMatch,
      status: 'FTP',
      score_home: null,
      score_away: null,
    };

    const { getByText, queryByText } = renderWithTheme(<MatchItem match={scheduled} teamId="10" />);

    expect(queryByText('FTP')).toBeNull();
    expect(getByText('VS')).toBeTruthy();
  });
});
