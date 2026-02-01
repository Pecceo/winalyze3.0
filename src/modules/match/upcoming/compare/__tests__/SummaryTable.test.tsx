// File: src/modules/match/upcoming/compare/__tests__/SummaryTable.test.tsx
// Descrizione: Test UI per SummaryTable.
// Responsabilità: Validare header e celle base della tabella riassuntiva.
// Utilizzo: Garantisce che le label e la struttura rimangano coerenti.

// Import librerie di base
import { ThemeProvider } from '@shopify/restyle';
import { render } from '@testing-library/react-native';
import React from 'react';

import { baseTheme } from '@/core/theme/theme';

// Mock expo-image to avoid native dependency in tests
jest.mock('expo-image', () => ({ Image: 'Image' }));

// Import componenti/moduli interni
import { SummaryTable } from '../components/SummaryTable';

const renderWithTheme = (ui: React.ReactElement) =>
  render(<ThemeProvider theme={baseTheme}>{ui}</ThemeProvider>);

describe('SummaryTable', () => {
  it('renders header and rows', () => {
    const statCards = [
      {
        id: 'shotsTotal',
        title: 'Tiri Totali',
        homeFor: 10,
        awayFor: 8,
        homeAgainst: 9,
        awayAgainst: 7,
        forColorLogic: 'higher' as const,
        againstColorLogic: 'lower' as const,
        hasExpectedValues: true,
        forLabel: 'Effettuati',
        againstLabel: 'Subiti',
      },
    ];

    const homeTeam = { name: 'Home', logo: 'http://home' };
    const awayTeam = { name: 'Away', logo: 'http://away' };

    const { getByText } = renderWithTheme(
      <SummaryTable statCards={statCards} homeTeam={homeTeam} awayTeam={awayTeam} />,
    );

    expect(getByText(/Tabella Riassuntiva Valori Attesi/i)).toBeTruthy();
    expect(getByText(/Statistica/i)).toBeTruthy();
    expect(getByText(/Casa/i)).toBeTruthy();
    expect(getByText(/Partita/i)).toBeTruthy();
    expect(getByText(/Trasferta/i)).toBeTruthy();
  });

  it('returns null when no stats are provided', () => {
    const { queryByText } = renderWithTheme(
      <SummaryTable
        statCards={[]}
        homeTeam={{ name: 'Home', logo: '' }}
        awayTeam={{ name: 'Away', logo: '' }}
      />,
    );

    expect(queryByText(/Tabella Riassuntiva Valori Attesi/i)).toBeNull();
  });
});
