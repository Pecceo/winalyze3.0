// File: src/modules/leagues/teams/__tests__/TeamList.spec.tsx
// Descrizione: Test UI basilari per TeamList (render e onPress).

import { ThemeProvider } from '@shopify/restyle';
import { render, screen, fireEvent } from '@testing-library/react-native';
import React from 'react';

import { baseTheme } from '@/core/theme/theme';

import { TeamList } from '../components/TeamList';

// Mock i18n per evitare dipendenza dalle risorse
jest.mock('@/core/i18n', () => ({
  t: (_key: string, fallback?: string) => fallback ?? _key,
}));

describe('TeamList', () => {
  const renderWithTheme = (ui: React.ReactElement) =>
    render(<ThemeProvider theme={baseTheme}>{ui}</ThemeProvider>);

  it('renders loading skeleton', () => {
    renderWithTheme(<TeamList teams={[]} loading error={null} onTeamPress={() => {}} />);
    expect(screen.getByTestId('teams-skeleton-list')).toBeTruthy();
  });

  it('renders empty state', () => {
    renderWithTheme(<TeamList teams={[]} loading={false} error={null} onTeamPress={() => {}} />);
    expect(screen.getByText(/Nessuna squadra trovata/i)).toBeTruthy();
  });

  it('calls onTeamPress when item pressed', () => {
    const onPress = jest.fn();
    renderWithTheme(
      <TeamList
        teams={[
          { id: '1', name: 'Team A', logo: null },
          { id: '2', name: 'Team B', logo: null },
        ]}
        loading={false}
        error={null}
        onTeamPress={onPress}
      />,
    );
    fireEvent.press(screen.getByTestId('team-hero-1'));
    expect(onPress).toHaveBeenCalledWith('1');
  });
});
