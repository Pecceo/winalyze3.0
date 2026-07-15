// File: src/modules/leagues/performance/__tests__/PerformanceRanking.test.tsx
// Descrizione: Test UI PerformanceRanking (pill ordinamento, metrica senza "subiti", toggle selezione).

import { ThemeProvider } from '@shopify/restyle';
import { fireEvent, render } from '@testing-library/react-native';
import React from 'react';

import { baseTheme } from '@/core/theme/theme';

jest.mock('expo-image', () => ({ Image: 'Image' }));

import { PerformanceRanking } from '../components/PerformanceRanking';
import type { TeamStats } from '../services/schemas';
import type { MetricDef } from '../utils/metrics';

const rows = [
  {
    team_id: 't1',
    league_id: 'l1',
    avg_corners_for: 4,
    avg_corners_against: 3,
    avg_possession: 55,
    team: { id: 't1', name: 'Team 1', logo: null },
  },
  {
    team_id: 't2',
    league_id: 'l1',
    avg_corners_for: 3,
    avg_corners_against: 2,
    avg_possession: 48,
    team: { id: 't2', name: 'Team 2', logo: null },
  },
] as unknown as TeamStats[];

const cornersMetric: MetricDef = {
  key: 'corners',
  title: 'Corner',
  forKey: 'avg_corners_for',
  againstKey: 'avg_corners_against',
  format: (v) => String(v),
};

const possessionMetric: MetricDef = {
  key: 'possession',
  title: 'Possesso',
  forKey: 'avg_possession',
  againstKey: null,
  format: (v) => `${v}%`,
};

function renderRanking(
  metric: MetricDef,
  extra?: Partial<React.ComponentProps<typeof PerformanceRanking>>,
) {
  const onSortChange = jest.fn();
  const onToggleTeam = jest.fn();
  const utils = render(
    <ThemeProvider theme={baseTheme}>
      <PerformanceRanking
        rows={rows}
        metric={metric}
        sortBy="total"
        onSortChange={onSortChange}
        isSelected={() => false}
        onToggleTeam={onToggleTeam}
        {...extra}
      />
    </ThemeProvider>,
  );
  return { ...utils, onSortChange, onToggleTeam };
}

describe('PerformanceRanking', () => {
  it('mostra le pill di ordinamento per una metrica con "subiti" e inoltra la scelta', () => {
    const { getByTestId, onSortChange } = renderRanking(cornersMetric);
    expect(getByTestId('league.performance.sort.for')).toBeTruthy();
    expect(getByTestId('league.performance.sort.against')).toBeTruthy();
    expect(getByTestId('league.performance.sort.total')).toBeTruthy();

    fireEvent.press(getByTestId('league.performance.sort.for'));
    expect(onSortChange).toHaveBeenCalledWith('for');
  });

  it('nasconde le pill di ordinamento per una metrica senza "subiti" (possesso)', () => {
    const { queryByTestId } = renderRanking(possessionMetric);
    expect(queryByTestId('league.performance.sort.for')).toBeNull();
    expect(queryByTestId('league.performance.sort.against')).toBeNull();
  });

  it('inoltra il toggle della squadra al press della riga', () => {
    const { getByTestId, onToggleTeam } = renderRanking(cornersMetric);
    fireEvent.press(getByTestId('league.performance.row.t2'));
    expect(onToggleTeam).toHaveBeenCalledWith('t2');
  });
});
