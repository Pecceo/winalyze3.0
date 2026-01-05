// File: src/modules/team/statistics/__tests__/useShotHeatmap.spec.tsx
// Descrizione: Test minimo per il hook useShotHeatmap (deriva densità da coordinate).

// Import librerie di base
import { render, screen } from '@testing-library/react-native';
import React from 'react';
import { Text } from 'react-native';

// Import componenti/moduli interni
import { useShotHeatmap } from '@/modules/team/statistics/hooks';

// Import helper/utilità
jest.mock('@tanstack/react-query', () => ({
  __esModule: true,
  useQuery: jest.fn(() => ({
    data: [
      { playercoordinates_x: 10, playercoordinates_y: 20, shottype: 'A' },
      { playercoordinates_x: 80, playercoordinates_y: 60, shottype: 'B' },
    ],
    isLoading: false,
    error: null,
  })),
}));

function TestComp() {
  const h = useShotHeatmap('T1');
  return (
    <>
      <Text testID="count">{String(h.densityPoints.length)}</Text>
      <Text testID="max">{String(h.maxDensity)}</Text>
    </>
  );
}

describe('useShotHeatmap', () => {
  it('returns non-empty density and positive max', () => {
    render(<TestComp />);
    const count = Number(screen.getByTestId('count').props.children);
    const max = Number(screen.getByTestId('max').props.children);
    expect(count).toBeGreaterThan(0);
    expect(max).toBeGreaterThan(0);
  });
});
