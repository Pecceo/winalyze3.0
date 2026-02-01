import { ThemeProvider } from '@shopify/restyle';
import { render } from '@testing-library/react-native';
import React from 'react';

import { baseTheme } from '@/core/theme/theme';

import { AnalysisModeChips } from '../components/AnalysisModeChips';

const renderWithTheme = (ui: React.ReactElement) =>
  render(<ThemeProvider theme={baseTheme}>{ui}</ThemeProvider>);

describe('AnalysisModeChips', () => {
  it('renders modes and highlights the selected one', () => {
    const { getByTestId } = renderWithTheme(
      <AnalysisModeChips value={'U/O Squadra'} onChange={() => {}} />,
    );

    const selected = getByTestId('analysis-mode-U/O Squadra');
    const other = getByTestId('analysis-mode-U/O Partita');

    expect(selected.props.accessibilityState).toEqual({ selected: true });
    expect(other.props.accessibilityState).toEqual({ selected: false });

    expect(selected).toBeTruthy();
    expect(getByTestId('analysis-mode-1X2')).toBeTruthy();
  });
});
