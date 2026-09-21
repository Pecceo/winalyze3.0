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
  it('uses the shared outline chips and preserves filter changes', () => {
    const onChange = jest.fn();
    render(
      <ThemeProvider theme={baseTheme}>
        <FiltersToggle value="all" onChange={onChange} />
      </ThemeProvider>,
    );

    expect(screen.getByTestId('team.statistics.filters.scroll')).toBeTruthy();
    expect(screen.getByText('Generale')).toBeTruthy();
    expect(screen.getByText('Casa')).toBeTruthy();
    expect(screen.getByText('Trasferta')).toBeTruthy();
    expect(screen.getByTestId('team.statistics.filter.all').props.accessibilityState).toEqual({
      selected: true,
      disabled: false,
    });

    fireEvent.press(screen.getByTestId('team.statistics.filter.home'));
    expect(onChange).toHaveBeenCalledWith('home');
  });
});
