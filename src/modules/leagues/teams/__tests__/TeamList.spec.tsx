// File: src/modules/leagues/teams/__tests__/TeamList.spec.tsx
// Descrizione: Test UI per TeamList (vetrina TeamsCarousel: hero, pannello dati, onPress).

import { ThemeProvider } from '@shopify/restyle';
import { render, screen, fireEvent } from '@testing-library/react-native';
import React from 'react';

import { baseTheme } from '@/core/theme/theme';

import { TeamList } from '../components/TeamList';
import type { TeamDirectoryRow } from '../hooks/useTeamsDirectory';

jest.mock('@/core/i18n', () => ({
  getLocale: () => 'it',
  t: (_key: string, fallback?: string, params?: Record<string, unknown>) => {
    const base = fallback ?? _key;
    if (!params) return base;
    return Object.entries(params).reduce(
      (text, [key, value]) => text.replace(`{{${key}}}`, String(value)),
      base,
    );
  },
}));
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, left: 0, right: 0, bottom: 0 }),
}));
jest.mock('@/shared/media/rightsSafeRemoteMedia', () => ({
  isRemoteImageSourceAllowed: () => true,
}));

const row = (over: Partial<TeamDirectoryRow> = {}): TeamDirectoryRow =>
  ({
    id: '1',
    name: 'Team A',
    logo: null,
    position: 1,
    points: 27,
    form: 'WWDWL',
    formScore: 10,
    nextFixture: {
      fixtureId: 'f1',
      date: '2026-07-12T17:15:00Z',
      isHome: false,
      opponentId: '9',
      opponentName: 'Sarpsborg 08',
    },
    ...over,
  }) as TeamDirectoryRow;

const baseProps = {
  loading: false,
  error: null,
  onTeamPress: jest.fn(),
};

describe('TeamList', () => {
  const renderWithTheme = (ui: React.ReactElement) =>
    render(<ThemeProvider theme={baseTheme}>{ui}</ThemeProvider>);

  it('renders loading skeleton', () => {
    renderWithTheme(<TeamList {...baseProps} rows={[]} loading />);
    expect(screen.getByTestId('screen.league.teams.loading')).toBeTruthy();
  });

  it('renders empty state', () => {
    renderWithTheme(<TeamList {...baseProps} rows={[]} />);
    expect(screen.getByText(/Nessuna squadra trovata/i)).toBeTruthy();
  });

  it('renders the active team hero with data panel and handles press', () => {
    const onPress = jest.fn();
    const { queryByText } = renderWithTheme(
      <TeamList
        {...baseProps}
        rows={[row(), row({ id: '2', name: 'Team B', position: 2, points: 25 })]}
        onTeamPress={onPress}
      />,
    );

    // Vetrina montata, squadra attiva = prima (Aâ€“Z)
    expect(screen.getByTestId('teams.directory')).toBeTruthy();
    expect(screen.getByText('Team A')).toBeTruthy();
    expect(screen.getByText(/27 pt/)).toBeTruthy();
    expect(screen.getByText(/27 pt/)).toBeTruthy();
    expect(queryByText(/Prossima:/i)).toBeNull();
    expect(queryByText(/Sarpsborg 08/i)).toBeNull();

    // Tap sullo stemma grande naviga alla squadra
    fireEvent.press(screen.getByTestId('team-card-1'));
    expect(onPress).toHaveBeenCalledWith('1');
  });

  it('each hero navigates to its own team', () => {
    const onPress = jest.fn();
    renderWithTheme(
      <TeamList
        {...baseProps}
        rows={[row(), row({ id: '2', name: 'Team B' })]}
        onTeamPress={onPress}
      />,
    );

    fireEvent.press(screen.getByTestId('team-card-2'));
    expect(onPress).toHaveBeenCalledWith('2');
  });

  it('filters locally without regard to accents or case', () => {
    renderWithTheme(
      <TeamList
        {...baseProps}
        rows={[row({ name: 'Montréal' }), row({ id: '2', name: 'Team B' })]}
      />,
    );
    fireEvent.changeText(screen.getByLabelText('Cerca squadra...'), 'montreal');
    expect(screen.getByText('Montréal')).toBeTruthy();
    expect(screen.queryByText('Team B')).toBeNull();
  });

  it('lets the user clear an empty search and retry a standings failure', () => {
    const retry = jest.fn();
    const membershipRetry = jest.fn();
    renderWithTheme(
      <TeamList
        {...baseProps}
        rows={[row()]}
        standingsError
        onRefresh={membershipRetry}
        onStandingsRetry={retry}
      />,
    );
    fireEvent.press(screen.getByText('Classifica non disponibile. Tocca per riprovare.'));
    expect(retry).toHaveBeenCalledTimes(1);
    expect(membershipRetry).not.toHaveBeenCalled();
    fireEvent.changeText(screen.getByLabelText('Cerca squadra...'), 'does-not-exist');
    fireEvent.press(screen.getByText('Cancella ricerca'));
    expect(screen.getByText('Team A')).toBeTruthy();
  });

  it('describes recent results from oldest to newest without inventing unknown results', () => {
    renderWithTheme(<TeamList {...baseProps} rows={[row({ form: 'W?DLW' })]} />);
    expect(screen.getByTestId('team-card-1').props.accessibilityLabel).toContain(
      'Vittoria, Sconfitta, Pareggio, Vittoria',
    );
  });

  it('uses the neutral shield when a logo cannot be loaded', () => {
    renderWithTheme(
      <TeamList {...baseProps} rows={[row({ logo: 'https://cdn.sportmonks.com/team.png' })]} />,
    );
    fireEvent(screen.getByTestId('team.logo.image'), 'error');
    expect(screen.getByTestId('team.logo.fallback')).toBeTruthy();
  });
});
