// File: src/modules/match/upcoming/compare/__tests__/StatCard.test.tsx
// Descrizione: Test UI per StatCard.
// Responsabilità: Verificare la presenza delle label attese e sezione Valori Attesi.
// Utilizzo: Protegge da regressioni sui testi principali della card.

// Import librerie di base
import { ThemeProvider } from '@shopify/restyle';
import { render } from '@testing-library/react-native';
import React from 'react';

import { baseTheme } from '@/core/theme/theme';

// Import componenti/moduli interni
import { StatCard } from '../components/StatCard';

const renderWithTheme = (ui: React.ReactElement) =>
  render(<ThemeProvider theme={baseTheme}>{ui}</ThemeProvider>);

describe('StatCard', () => {
  it('renders with expected values block', () => {
    const card = {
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
    };

    const { getByText } = renderWithTheme(<StatCard card={card} />);

    // Title and expected labels
    expect(getByText(/Tiri Totali/i)).toBeTruthy();
    expect(getByText(/Valori Attesi/i)).toBeTruthy();
    expect(getByText(/Casa/i)).toBeTruthy();
    expect(getByText(/Partita/i)).toBeTruthy();
    expect(getByText(/Trasferta/i)).toBeTruthy();
  });
});
