import { ThemeProvider } from '@shopify/restyle';
import { render } from '@testing-library/react-native';
import React from 'react';

import { baseTheme } from '@/core/theme/theme';
import { TeamMatchesTabScreen } from '@/modules/team/matches/screens/TeamMatchesTabScreen';
import type { TeamMatch } from '@/modules/team/matches/types';

jest.mock('../../hooks/useTeamMatches', () => ({
  useTeamMatches: () => ({
    matches: [
      {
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
      } as TeamMatch,
      {
        id: 2,
        date: '2099-01-10T15:00:00.000Z',
        status: 'NS',
        round: '13',
        league_id: 1,
        season_id: 1,
        home_team_id: 10,
        away_team_id: 30,
        score_home: null,
        score_away: null,
        home_team: { id: 10, name: 'Home', logo: undefined },
        away_team: { id: 30, name: 'Near Next', logo: undefined },
        league: { id: 1, name: 'Serie A', logo: undefined },
      } as TeamMatch,
      {
        id: 3,
        date: '2099-02-10T15:00:00.000Z',
        status: 'NS',
        round: '14',
        league_id: 1,
        season_id: 1,
        home_team_id: 10,
        away_team_id: 40,
        score_home: null,
        score_away: null,
        home_team: { id: 10, name: 'Home', logo: undefined },
        away_team: { id: 40, name: 'Far Future', logo: undefined },
        league: { id: 1, name: 'Serie A', logo: undefined },
      } as TeamMatch,
    ],
    loading: false,
    error: null,
    seasonName: '2024/25',
    refetch: jest.fn(),
  }),
}));

jest.mock('expo-router', () => ({
  useRouter: () => ({ push: jest.fn() }),
}));

const renderWithTheme = (ui: React.ReactElement) =>
  render(<ThemeProvider theme={baseTheme}>{ui}</ThemeProvider>);

describe('TeamMatchesTabScreen', () => {
  it('renders matches list without season summary', () => {
    const { getByText, queryByText, toJSON } = renderWithTheme(
      <TeamMatchesTabScreen
        teamId="10"
        competitionScope={{
          mode: 'single',
          pairs: [{ leagueId: 99, seasonId: 1 }],
          cacheKey: 'single:99:1',
        }}
      />,
    );

    expect(queryByText('Stagione 2024/25')).toBeNull();
    expect(getByText('Away')).toBeTruthy();
    const tree = JSON.stringify(toJSON());
    expect(tree.indexOf('Far Future')).toBeLessThan(tree.indexOf('Near Next'));
    expect(tree.indexOf('Near Next')).toBeLessThan(tree.indexOf('Away'));
  });
});
