// File: src/modules/leagues/performance/__tests__/PerformanceGrid.test.tsx
// Descrizione: Test UI della griglia heatmap: celle valore/percentuale, header leggibili,
//   ordinamento su header, selezione riga.

import { ThemeProvider } from '@shopify/restyle';
import { fireEvent, render } from '@testing-library/react-native';
import React from 'react';

import { baseTheme } from '@/core/theme/theme';

jest.mock('expo-image', () => ({ Image: 'Image' }));
jest.mock('@/core/i18n', () => ({
  t: (_key: string, fallback?: string) => fallback ?? _key,
  getLocale: () => 'it',
}));

import { PerformanceGrid } from '../components/PerformanceGrid';
import { RawTeamStatsSchema, adaptTeamStats, type TeamStats } from '../services/schemas';
import { getCategoryByKey } from '../utils/grid';

function team(over: Partial<TeamStats>): TeamStats {
  const base = adaptTeamStats(
    RawTeamStatsSchema.parse({ team_id: over.team_id ?? 'x', league_id: 'l' }),
  );
  return { ...base, ...over };
}

const rows: TeamStats[] = [
  team({
    team_id: 'tA',
    team: { id: 'tA', name: 'Alpha', logo: null },
    matches_played: 20,
    avg_shots_for: 10,
    avg_shots_on_target_for: 5,
    avg_shots_inside_for: 6,
    avg_shots_blocked_for: 2,
    avg_dangerous_attacks_for: 44,
  }),
  team({
    team_id: 'tB',
    team: { id: 'tB', name: 'Beta', logo: null },
    matches_played: 2,
    avg_shots_for: 0,
    avg_shots_on_target_for: 0,
    avg_dangerous_attacks_for: null,
  }),
];

function renderGrid(overrides: Partial<React.ComponentProps<typeof PerformanceGrid>> = {}) {
  const props: React.ComponentProps<typeof PerformanceGrid> = {
    rows,
    category: getCategoryByKey('attacco'),
    sortColumnKey: 'shot_accuracy',
    bestFirst: true,
    onSortChange: jest.fn(),
    isSelected: () => false,
    onToggleTeam: jest.fn(),
    ...overrides,
  };
  return render(
    <ThemeProvider theme={baseTheme}>
      <PerformanceGrid {...props} />
    </ThemeProvider>,
  );
}

describe('PerformanceGrid', () => {
  it('mostra metriche derivate, trattino per valori mancanti e header descrittivi', () => {
    const { getByTestId, getByText, getAllByText, queryByTestId } = renderGrid();
    expect(getByTestId('league.performance.grid')).toBeTruthy();
    expect(getByText('50%')).toBeTruthy();
    expect(getAllByText('—').length).toBeGreaterThan(0);
    expect(getByText('Tiri\nprecisi')).toBeTruthy();
    expect(getByTestId('league.performance.col.shot_accuracy').props.accessibilityLabel).toBe(
      'Precisione tiri',
    );
    expect(queryByTestId('league.performance.lowsample.tB')).toBeNull();
  });

  it('il tap su un header di colonna ordina', () => {
    const onSortChange = jest.fn();
    const { getByTestId } = renderGrid({ onSortChange });
    fireEvent.press(getByTestId('league.performance.col.dangerous_attacks'));
    expect(onSortChange).toHaveBeenCalledWith('dangerous_attacks');
  });

  it('il tap su una riga seleziona la squadra', () => {
    const onToggleTeam = jest.fn();
    const { getByTestId } = renderGrid({ onToggleTeam });
    fireEvent.press(getByTestId('league.performance.row.tA'));
    expect(onToggleTeam).toHaveBeenCalledWith('tA');
  });
});
