// File: src/modules/team/statistics/__tests__/StatsTable.spec.tsx
// Descrizione: Test component per StatsTable (vuoto vs con dati, formattazione valori).

// Import librerie di base
import { ThemeProvider } from '@shopify/restyle';
import { render, screen } from '@testing-library/react-native';
import React from 'react';
import { StyleSheet } from 'react-native';

// Import componenti/moduli interni
import { baseTheme } from '@/core/theme/theme';
import { StatsTable } from '@/modules/team/statistics/components/StatsTable';
import type { LeagueTeamStatsRow } from '@/modules/team/statistics/services/schemas';

// Import helper/utilità
jest.mock('@/core/i18n', () => ({
  __esModule: true,
  t: (_k: string, fallback?: string) => fallback ?? '',
}));

describe('StatsTable', () => {
  it('renders empty state when stats is null', () => {
    render(
      <ThemeProvider theme={baseTheme}>
        <StatsTable stats={null} xgStatus="available" />
      </ThemeProvider>,
    );
    expect(screen.getByText('Nessuna statistica')).toBeTruthy();
  });

  it('formats possession as percentage with one decimal', () => {
    render(
      <ThemeProvider theme={baseTheme}>
        <StatsTable stats={{ avg_possession: 55.1234 }} xgStatus="available" />
      </ThemeProvider>,
    );
    expect(screen.getByText('Possesso medio')).toBeTruthy();
    expect(screen.getByText('55.1%')).toBeTruthy();
  });

  it('formats integer values without decimals', () => {
    render(
      <ThemeProvider theme={baseTheme}>
        <StatsTable stats={{ avg_shots_for: 7 }} xgStatus="available" />
      </ThemeProvider>,
    );
    expect(screen.getByText('Tiri effettuati')).toBeTruthy();
    expect(screen.getByText('7')).toBeTruthy();
  });

  it('formats small averages with two decimals and highlights favorable values', () => {
    render(
      <ThemeProvider theme={baseTheme}>
        <StatsTable stats={{ avg_tackles_for: 5.234 }} xgStatus="available" />
      </ThemeProvider>,
    );
    expect(screen.getByText('Contrasti effettuati')).toBeTruthy();
    expect(screen.getByText('5.23')).toBeTruthy();
  });

  it('renders simplified league ranking legend labels', () => {
    render(
      <ThemeProvider theme={baseTheme}>
        <StatsTable stats={{ avg_possession: 55 }} xgStatus="available" />
      </ThemeProvider>,
    );

    expect(screen.getByText('Tra le prime 5 del campionato.')).toBeTruthy();
    expect(screen.getByText('Tra le ultime 5 del campionato.')).toBeTruthy();
  });

  it('marks bottom five regular performed stats as negative', () => {
    const leagueStats = Array.from({ length: 10 }, (_, index) => ({
      team_id: String(index + 1),
      avg_shots_for: 10 - index,
    })) as LeagueTeamStatsRow[];

    render(
      <ThemeProvider theme={baseTheme}>
        <StatsTable
          stats={{ avg_shots_for: 1 }}
          xgStatus="available"
          teamId="10"
          leagueStats={leagueStats}
        />
      </ThemeProvider>,
    );

    expect(getTextColor('1')).toBe(baseTheme.colors.danger);
  });

  it('marks bottom five reversed performed stats as positive', () => {
    const leagueStats = Array.from({ length: 10 }, (_, index) => ({
      team_id: String(index + 1),
      avg_fouls_for: 10 - index,
    })) as LeagueTeamStatsRow[];

    render(
      <ThemeProvider theme={baseTheme}>
        <StatsTable
          stats={{ avg_fouls_for: 1 }}
          xgStatus="available"
          teamId="10"
          leagueStats={leagueStats}
        />
      </ThemeProvider>,
    );

    expect(getTextColor('1')).toBe(baseTheme.colors.success);
  });

  it('marks top five reversed against stats as positive', () => {
    const leagueStats = Array.from({ length: 10 }, (_, index) => ({
      team_id: String(index + 1),
      avg_fouls_against: 10 - index,
    })) as LeagueTeamStatsRow[];

    render(
      <ThemeProvider theme={baseTheme}>
        <StatsTable
          stats={{ avg_fouls_against: 10 }}
          xgStatus="available"
          teamId="1"
          leagueStats={leagueStats}
        />
      </ThemeProvider>,
    );

    expect(getTextColor('10')).toBe(baseTheme.colors.success);
  });

  it.each(['empty', 'error'] as const)('shows the neutral xG notice for %s', (xgStatus) => {
    render(
      <ThemeProvider theme={baseTheme}>
        <StatsTable stats={{ avg_possession: 55 }} xgStatus={xgStatus} />
      </ThemeProvider>,
    );

    expect(screen.getByTestId('team.statistics.xg-unavailable').props.children).toBe(
      'Metriche xG non disponibili per questa selezione.',
    );
    expect(screen.getByText('Possesso medio')).toBeTruthy();
  });

  it('does not show the xG notice when the source is available', () => {
    render(
      <ThemeProvider theme={baseTheme}>
        <StatsTable stats={{ avg_xg_for: 1.4, avg_xgot_for: 1.2 }} xgStatus="available" />
      </ThemeProvider>,
    );

    expect(screen.queryByTestId('team.statistics.xg-unavailable')).toBeNull();
    expect(screen.getByText('xG effettuati')).toBeTruthy();
    expect(screen.getByText('1.40')).toBeTruthy();
    expect(screen.getByText('xGOT effettuati')).toBeTruthy();
    expect(screen.getByText('1.20')).toBeTruthy();
  });
});

function getTextColor(text: string) {
  return StyleSheet.flatten(screen.getByText(text).props.style)?.color;
}
