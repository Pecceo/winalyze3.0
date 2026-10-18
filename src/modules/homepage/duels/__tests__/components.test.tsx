import { ThemeProvider } from '@shopify/restyle';
import { fireEvent, render } from '@testing-library/react-native';
import React from 'react';

import { baseTheme } from '@/core/theme/theme';

import { Confirmation, LeagueGrid, TeamGrid } from '../components/DuelsWizard';
import { LoadingState } from '../components/LoadingState';

jest.mock('@/src/core/i18n', () => ({
  t: (key: string, fallback?: string) => fallback ?? key,
}));

jest.mock('../i18n/register', () => ({
  hd: (key: string, fallback?: string) => fallback ?? key,
  registerHomepageDuelsI18n: jest.fn(),
}));

describe('homepage/duels components', () => {
  const renderWithTheme = (ui: React.ReactElement) =>
    render(<ThemeProvider theme={baseTheme}>{ui}</ThemeProvider>);

  it('renders LoadingState and grid skeleton', () => {
    const { getAllByLabelText, getByText } = renderWithTheme(
      <>
        <LoadingState message="Loading list" />
        <LoadingState variant="grid" items={2} />
      </>,
    );

    expect(getByText('Loading list')).toBeTruthy();
    expect(getAllByLabelText('Caricamento').length).toBeGreaterThan(0);
  });

  it('renders LeagueGrid and TeamGrid with selections', () => {
    const onLeagueSelect = jest.fn();
    const onTeamSelect = jest.fn();
    const leagues = [
      { id: '1', name: 'Serie A', country: 'IT', logo: null, seasonId: '2026' },
      { id: '2', name: 'La Liga', country: 'ES', logo: null, seasonId: '2026' },
    ];
    const teams = [
      { id: '10', name: 'Team A', shortCode: null, logo: null },
      { id: '20', name: 'Team B', shortCode: null, logo: null },
    ];

    const { getByLabelText } = renderWithTheme(
      <>
        <LeagueGrid leagues={leagues} selectedId="1" onSelect={onLeagueSelect} />
        <TeamGrid teams={teams} selectedId="20" onSelect={onTeamSelect} />
      </>,
    );

    expect(getByLabelText('Serie A selezionata')).toBeTruthy();
    fireEvent.press(getByLabelText('La Liga'));
    expect(onLeagueSelect).toHaveBeenCalledWith(leagues[1]);

    expect(getByLabelText('Team B selezionata')).toBeTruthy();
    fireEvent.press(getByLabelText('Team A'));
    expect(onTeamSelect).toHaveBeenCalledWith(teams[0]);
  });

  it('renders Confirmation and proceeds', () => {
    const onProceed = jest.fn();
    const homeTeam = { id: '10', name: 'Team A', shortCode: null, logo: null };
    const awayTeam = { id: '20', name: 'Team B', shortCode: null, logo: null };
    const homeLeague = { id: '1', name: 'Serie A', country: 'IT', logo: null, seasonId: '2026' };
    const awayLeague = { id: '2', name: 'La Liga', country: 'ES', logo: null, seasonId: '2026' };

    const { getByText, getByTestId } = renderWithTheme(
      <Confirmation
        homeTeam={homeTeam}
        awayTeam={awayTeam}
        homeLeague={homeLeague}
        awayLeague={awayLeague}
        onProceed={onProceed}
      />,
    );

    expect(getByText('common.vs')).toBeTruthy();
    fireEvent.press(getByTestId('duelsTeams.proceed'));
    expect(onProceed).toHaveBeenCalled();
  });
});
