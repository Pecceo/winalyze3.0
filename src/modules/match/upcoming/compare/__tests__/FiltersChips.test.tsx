// File: src/modules/match/upcoming/compare/__tests__/FiltersChips.test.tsx
// Descrizione: Test UI per il componente FiltersChips.
// Responsabilità: Verificare label e callback di cambio filtro.
// Utilizzo: Garantisce regressione zero sul selettore di filtri.

// Import librerie di base
import { ThemeProvider } from '@shopify/restyle';
import { render, fireEvent } from '@testing-library/react-native';
import React from 'react';

import { baseTheme } from '@/core/theme/theme';

// Import componenti/moduli interni
import { FiltersChips } from '../components/FiltersChips';

const renderWithTheme = (ui: React.ReactElement) =>
  render(<ThemeProvider theme={baseTheme}>{ui}</ThemeProvider>);

describe('FiltersChips', () => {
  it('renders three chips and calls onChange', () => {
    const onChange = jest.fn();

    const { getByText } = renderWithTheme(<FiltersChips filterMode="tutte" onChange={onChange} />);

    // Labels (with i18n fallback)
    const all = getByText(/Tutte/i);
    const last5 = getByText(/Ultime 5/i);
    const last10 = getByText(/Ultime 10/i);

    expect(all).toBeTruthy();
    expect(last5).toBeTruthy();
    expect(last10).toBeTruthy();

    fireEvent.press(last5);
    expect(onChange).toHaveBeenCalledWith('ultime5');
  });
});
