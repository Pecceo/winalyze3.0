import { ThemeProvider } from '@shopify/restyle';
import { render } from '@testing-library/react-native';
import React from 'react';

import { baseTheme } from '@/core/theme/theme';

import { LoadingState } from '../components/LoadingState';

const renderWithTheme = (ui: React.ReactElement) =>
  render(<ThemeProvider theme={baseTheme}>{ui}</ThemeProvider>);

describe('LoadingState', () => {
  it('renders label and accessibility attributes', () => {
    const { getByLabelText, getByText } = renderWithTheme(<LoadingState label="Caricamento..." />);

    expect(getByLabelText('Caricamento...')).toBeTruthy();
    expect(getByText('Caricamento...')).toBeTruthy();
  });
});
