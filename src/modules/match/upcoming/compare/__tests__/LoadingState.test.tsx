// File: src/modules/match/upcoming/compare/__tests__/LoadingState.test.tsx
// Descrizione: Test UI per LoadingState.
// Responsabilità: Verificare rendering del testo.

import { ThemeProvider } from '@shopify/restyle';
import { render } from '@testing-library/react-native';
import React from 'react';

import { baseTheme } from '@/core/theme/theme';

import { LoadingState } from '../components/LoadingState';

const renderWithTheme = (ui: React.ReactElement) =>
  render(<ThemeProvider theme={baseTheme}>{ui}</ThemeProvider>);

describe('LoadingState', () => {
  it('renders label', () => {
    const { getByText } = renderWithTheme(<LoadingState label="Caricamento" />);
    expect(getByText('Caricamento')).toBeTruthy();
  });
});
