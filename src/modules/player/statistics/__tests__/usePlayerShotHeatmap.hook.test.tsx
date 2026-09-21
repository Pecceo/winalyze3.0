import { render, screen } from '@testing-library/react-native';
import React from 'react';
import { Text } from 'react-native';

import { usePlayerShotHeatmap } from '../hooks/usePlayerShotHeatmap';

jest.mock('@/core/analytics', () => ({
  track: jest.fn(),
}));

jest.mock('@tanstack/react-query', () => ({
  __esModule: true,
  useQuery: jest.fn(() => ({
    data: [
      { playercoordinates_x: 10, playercoordinates_y: 20, shottype: 'shot' },
      { playercoordinates_x: 80, playercoordinates_y: 60, shottype: 'shot' },
    ],
    isLoading: false,
    error: null,
    refetch: jest.fn(),
  })),
}));

function TestComponent() {
  const heatmap = usePlayerShotHeatmap('42');
  return (
    <>
      <Text testID="count">{String(heatmap.densityPoints.length)}</Text>
      <Text testID="max">{String(heatmap.maxDensity)}</Text>
      <Text testID="raw">{String(heatmap.rawShots.length)}</Text>
    </>
  );
}

describe('usePlayerShotHeatmap', () => {
  it('returns player shot density data from player coordinates', () => {
    render(<TestComponent />);

    expect(Number(screen.getByTestId('count').props.children)).toBeGreaterThan(0);
    expect(Number(screen.getByTestId('max').props.children)).toBeGreaterThan(0);
    expect(screen.getByTestId('raw').props.children).toBe('2');
  });
});
