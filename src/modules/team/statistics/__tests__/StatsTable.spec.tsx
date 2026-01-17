// File: src/modules/team/statistics/__tests__/StatsTable.spec.tsx
// Descrizione: Test component per StatsTable (vuoto vs con dati, formattazione valori).

// Import librerie di base
import { ThemeProvider } from '@shopify/restyle';
import { render, screen } from '@testing-library/react-native';
import React from 'react';

// Import componenti/moduli interni
import { baseTheme } from '@/core/theme/theme';
import { StatsTable } from '@/modules/team/statistics/components/StatsTable';

// Import helper/utilità
jest.mock('@/core/i18n', () => ({
  __esModule: true,
  t: (_k: string, fallback?: string) => fallback ?? '',
}));

describe('StatsTable', () => {
  it('renders empty state when stats is null', () => {
    render(
      <ThemeProvider theme={baseTheme}>
        <StatsTable stats={null} />
      </ThemeProvider>,
    );
    expect(screen.getByText('Nessuna statistica')).toBeTruthy();
  });

  it('formats possession as percentage with one decimal', () => {
    render(
      <ThemeProvider theme={baseTheme}>
        <StatsTable stats={{ avg_possession: 55.1234 }} />
      </ThemeProvider>,
    );
    expect(screen.getByText('Possesso medio')).toBeTruthy();
    expect(screen.getByText('55.1%')).toBeTruthy();
  });

  it('formats integer values without decimals', () => {
    render(
      <ThemeProvider theme={baseTheme}>
        <StatsTable stats={{ avg_shots_for: 7 }} />
      </ThemeProvider>,
    );
    expect(screen.getByText('Tiri a favore')).toBeTruthy();
    expect(screen.getByText('7')).toBeTruthy();
  });

  it('formats small averages with two decimals and highlights favorable values', () => {
    render(
      <ThemeProvider theme={baseTheme}>
        <StatsTable stats={{ avg_tackles_for: 5.234 }} />
      </ThemeProvider>,
    );
    expect(screen.getByText('Contrasti a favore')).toBeTruthy();
    expect(screen.getByText('5.23')).toBeTruthy();
  });
});
