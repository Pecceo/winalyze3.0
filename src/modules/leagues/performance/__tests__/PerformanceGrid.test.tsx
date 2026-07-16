// File: src/modules/leagues/performance/__tests__/PerformanceGrid.test.tsx
// Descrizione: Test UI della griglia heatmap: celle valore/percentuale, badge campione ridotto,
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
    avg_goals_for: 2,
    avg_goals_against: 1,
    avg_possession: 60,
    avg_shots_for: 15,
  }),
  team({
    team_id: 'tB',
    team: { id: 'tB', name: 'Beta', logo: null },
    matches_played: 2,
    avg_goals_for: 1,
    avg_goals_against: 2,
    avg_possession: 45,
    avg_shots_for: 9,
  }),
];

function renderGrid(overrides: Partial<React.ComponentProps<typeof PerformanceGrid>> = {}) {
  const props: React.ComponentProps<typeof PerformanceGrid> = {
    rows,
    category: getCategoryByKey('sintesi'),
    sortColumnKey: 'goals_for',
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
  it('mostra celle (percentuale possesso) e badge campione ridotto', () => {
    const { getByTestId, getByText } = renderGrid();
    expect(getByTestId('league.performance.grid')).toBeTruthy();
    expect(getByText('60%')).toBeTruthy();
    expect(getByText('45%')).toBeTruthy();
    // tB ha 2 partite < soglia → badge
    expect(getByTestId('league.performance.lowsample.tB')).toBeTruthy();
  });

  it('il tap su un header di colonna ordina', () => {
    const onSortChange = jest.fn();
    const { getByTestId } = renderGrid({ onSortChange });
    fireEvent.press(getByTestId('league.performance.col.possession'));
    expect(onSortChange).toHaveBeenCalledWith('possession');
  });

  it('il tap su una riga seleziona la squadra', () => {
    const onToggleTeam = jest.fn();
    const { getByTestId } = renderGrid({ onToggleTeam });
    fireEvent.press(getByTestId('league.performance.row.tA'));
    expect(onToggleTeam).toHaveBeenCalledWith('tA');
  });
});
