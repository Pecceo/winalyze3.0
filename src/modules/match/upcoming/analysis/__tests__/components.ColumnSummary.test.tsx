import { ThemeProvider } from '@shopify/restyle';
import { render } from '@testing-library/react-native';
import React from 'react';

import { baseTheme } from '@/core/theme/theme';

import { ColumnSummary } from '../components/ColumnSummary';

const renderWithTheme = (ui: React.ReactElement) =>
  render(<ThemeProvider theme={baseTheme}>{ui}</ThemeProvider>);

describe('ColumnSummary', () => {
  it('renders fraction and clamps percentage', () => {
    const { getByLabelText, getByText } = renderWithTheme(
      <ColumnSummary fraction="8/12" percentage={142} label="Commessi" color="#00ff88" />,
    );

    expect(getByLabelText('Commessi: 8/12')).toBeTruthy();
    expect(getByText('8/12')).toBeTruthy();
    expect(getByText('100%')).toBeTruthy();
  });

  it('handles non numeric percentage', () => {
    const { getByText } = renderWithTheme(
      <ColumnSummary fraction="0/0" percentage={Number.NaN} label="Subiti" />,
    );

    expect(getByText('0%')).toBeTruthy();
  });
});
