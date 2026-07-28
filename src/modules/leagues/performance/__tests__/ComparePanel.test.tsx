// File: src/modules/leagues/performance/__tests__/ComparePanel.test.tsx
// Descrizione: Test del pannello di confronto 1-vs-1: 2 squadre → valori per colonna + reset;
//   1 squadra → hint; 0 → nulla.

import { ThemeProvider } from '@shopify/restyle';
import { fireEvent, render } from '@testing-library/react-native';
import React from 'react';
import { StyleSheet } from 'react-native';

import { baseTheme } from '@/core/theme/theme';

jest.mock('@/core/i18n', () => ({
  t: (_key: string, fallback?: string) => fallback ?? _key,
  getLocale: () => 'it',
}));

import { ComparePanel } from '../components/ComparePanel';
import { RawTeamStatsSchema, adaptTeamStats, type TeamStats } from '../services/schemas';
import { getCategoryByKey } from '../utils/grid';

function team(over: Partial<TeamStats>): TeamStats {
  const base = adaptTeamStats(
    RawTeamStatsSchema.parse({ team_id: over.team_id ?? 'x', league_id: 'l' }),
  );
  return { ...base, ...over };
}

const teamA = team({
  team_id: 'tA',
  team: { id: 'tA', name: 'Alpha', logo: null },
  avg_goals_for: 2,
  avg_goals_against: 1,
  avg_possession: 60,
  avg_shots_for: 15,
  avg_shots_on_target_for: 6,
  avg_passes_for: 410,
});
const teamB = team({
  team_id: 'tB',
  team: { id: 'tB', name: 'Beta', logo: null },
  avg_goals_for: 1,
  avg_goals_against: 2,
  avg_possession: 45,
  avg_shots_for: 9,
  avg_shots_on_target_for: 3,
  avg_passes_for: 320,
});

function renderPanel(teams: TeamStats[], onReset = jest.fn()) {
  return render(
    <ThemeProvider theme={baseTheme}>
      <ComparePanel teams={teams} category={getCategoryByKey('attacco')} onReset={onReset} />
    </ThemeProvider>,
  );
}

describe('ComparePanel', () => {
  it('due squadre: pannello con valori per colonna e reset', () => {
    const onReset = jest.fn();
    const { getByTestId, getByText } = renderPanel([teamA, teamB], onReset);
    expect(getByTestId('performance-compare-panel')).toBeTruthy();
    expect(getByText('40%')).toBeTruthy();
    expect(getByText('33,3%')).toBeTruthy();
    fireEvent.press(getByTestId('performance-compare-reset'));
    expect(onReset).toHaveBeenCalled();
  });

  it('una squadra: mostra hint per la seconda', () => {
    const { getByTestId } = renderPanel([teamA]);
    expect(getByTestId('performance-compare-hint')).toBeTruthy();
  });

  it('nessuna squadra: non renderizza nulla', () => {
    const { queryByTestId } = renderPanel([]);
    expect(queryByTestId('performance-compare-panel')).toBeNull();
    expect(queryByTestId('performance-compare-hint')).toBeNull();
  });

  it('un valore disponibile batte un valore mancante nel confronto', () => {
    const missingPasses = team({ ...teamB, avg_passes_for: null });
    const { getAllByText, getByText } = render(
      <ThemeProvider theme={baseTheme}>
        <ComparePanel
          teams={[teamA, missingPasses]}
          category={getCategoryByKey('costruzione')}
          onReset={jest.fn()}
        />
      </ThemeProvider>,
    );

    expect(StyleSheet.flatten(getByText('410').props.style).color).toBe(baseTheme.colors.accent);
    expect(getAllByText('—').length).toBeGreaterThan(0);
  });
});
