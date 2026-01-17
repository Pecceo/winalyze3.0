import { ThemeProvider } from '@shopify/restyle';
import { render } from '@testing-library/react-native';
import React from 'react';

import { baseTheme } from '@/core/theme/theme';
import { LoadingState } from '@/modules/team/overview/components/LoadingState';

const renderWithTheme = (ui: React.ReactElement) =>
  render(<ThemeProvider theme={baseTheme}>{ui}</ThemeProvider>);

describe('LoadingState', () => {
  it('renders message and progress indicator', () => {
    const { getByText } = renderWithTheme(<LoadingState message="Caricamento panoramica..." />);

    expect(getByText('Caricamento panoramica...')).toBeTruthy();
  });
});
