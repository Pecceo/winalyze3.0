// File: src/modules/team/statistics/__tests__/FiltersToggle.spec.tsx
// Descrizione: Test component per FiltersToggle (render etichette e callback onChange).

// Import librerie di base
import { ThemeProvider } from '@shopify/restyle';
import { fireEvent, render, screen } from '@testing-library/react-native';
import React from 'react';

// Import componenti/moduli interni
import { baseTheme } from '@/core/theme/theme';
import { FiltersToggle } from '@/modules/team/statistics/components/FiltersToggle';

// Import helper/utilità
jest.mock('@/core/i18n', () => ({
  __esModule: true,
  t: (_k: string, fallback?: string) => fallback ?? '',
}));

describe('FiltersToggle', () => {
  it('renders labels and triggers onChange', () => {
    const onChange = jest.fn();
    render(
      <ThemeProvider theme={baseTheme}>
        <FiltersToggle value="all" onChange={onChange} />
      </ThemeProvider>,
    );

    expect(screen.getByText('GENERALE')).toBeTruthy();
    expect(screen.getByText('CASA')).toBeTruthy();
    expect(screen.getByText('TRASFERTA')).toBeTruthy();

    fireEvent.press(screen.getByText('CASA'));
    expect(onChange).toHaveBeenCalledWith('home');
  });
});
