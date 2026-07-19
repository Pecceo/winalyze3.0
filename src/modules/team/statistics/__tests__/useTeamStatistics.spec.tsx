// File: src/modules/team/statistics/__tests__/useTeamStatistics.spec.tsx
// Descrizione: Test minimo per il hook useTeamStatistics (happy path + cambio filtro).

// Import librerie di base
import { render, screen, fireEvent } from '@testing-library/react-native';
import React from 'react';
import { Text } from 'react-native';

// Import componenti/moduli interni
import { useTeamStatistics } from '@/modules/team/statistics/hooks';

// Import helper/utilità
jest.mock('@tanstack/react-query', () => ({
  __esModule: true,
  useQuery: jest.fn(() => ({
    data: {
      stats: { avg_possession: 50 },
      optionalSources: { xg: 'empty' },
    },
    isLoading: false,
    error: null,
  })),
}));

function TestComp() {
  const h = useTeamStatistics('T1');
  return (
    <>
      <Text testID="filter">{h.filter}</Text>
      <Text testID="possession">{String(h.data?.avg_possession ?? '')}</Text>
      <Text testID="xg-status">{h.xgStatus}</Text>
      <Text testID="set-home" onPress={() => h.setFilter('home')}>
        set-home
      </Text>
    </>
  );
}

describe('useTeamStatistics', () => {
  it('returns data and default filter', () => {
    render(<TestComp />);
    expect(screen.getByTestId('filter').props.children).toBe('all');
    expect(screen.getByTestId('possession').props.children).toBe('50');
    expect(screen.getByTestId('xg-status').props.children).toBe('empty');
  });

  it('updates filter on setFilter', () => {
    render(<TestComp />);
    fireEvent.press(screen.getByTestId('set-home'));
    expect(screen.getByTestId('filter').props.children).toBe('home');
  });
});
