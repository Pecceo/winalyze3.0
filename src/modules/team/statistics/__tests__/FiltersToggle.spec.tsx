// File: src/modules/team/statistics/__tests__/FiltersToggle.spec.tsx
// Descrizione: Test component per FiltersToggle (render etichette e callback onChange).

// Import librerie di base
import { render, screen, fireEvent } from '@testing-library/react-native';
import React from 'react';

// Import componenti/moduli interni
import { FiltersToggle } from '@/modules/team/statistics/components/FiltersToggle';

// Import helper/utilità
jest.mock('@/core/i18n', () => ({
  __esModule: true,
  t: (_k: string, fallback?: string) => fallback ?? '',
}));

describe('FiltersToggle', () => {
  it('renders labels and triggers onChange', () => {
    const onChange = jest.fn();
    render(<FiltersToggle value="all" onChange={onChange} />);

    expect(screen.getByText('Tutte')).toBeTruthy();
    expect(screen.getByText('Casa')).toBeTruthy();
    expect(screen.getByText('Trasferta')).toBeTruthy();

    fireEvent.press(screen.getByText('Casa'));
    expect(onChange).toHaveBeenCalledWith('home');
  });
});
