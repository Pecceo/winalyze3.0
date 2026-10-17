import { ThemeProvider } from '@shopify/restyle';
import { render } from '@testing-library/react-native';
import React from 'react';

import { baseTheme } from '@/core/theme/theme';

import { LoadingState } from '../components/LoadingState';
import { Per90Toggle } from '../components/Per90Toggle';

describe('Player statistics components UI', () => {
  it('renders loading rows', () => {
    const { getByTestId } = render(
      <ThemeProvider theme={baseTheme}>
        <LoadingState rows={3} />
      </ThemeProvider>,
    );

    expect(getByTestId('player-statistics-loading')).toBeTruthy();
    expect(getByTestId('loading-row-0')).toBeTruthy();
    expect(getByTestId('loading-row-1')).toBeTruthy();
    expect(getByTestId('loading-row-2')).toBeTruthy();
  });

  it('renders heatmap loading skeleton', () => {
    const { getByTestId } = render(
      <ThemeProvider theme={baseTheme}>
        <LoadingState variant="heatmap" />
      </ThemeProvider>,
    );

    expect(getByTestId('player-statistics-heatmap-loading')).toBeTruthy();
  });

  it('renders per90 toggle labels', () => {
    const { getByText, rerender } = render(
      <ThemeProvider theme={baseTheme}>
        <Per90Toggle value={false} onChange={() => {}} />
      </ThemeProvider>,
    );

    expect(getByText('Media')).toBeTruthy();
    expect(getByText('x90’')).toBeTruthy();

    rerender(
      <ThemeProvider theme={baseTheme}>
        <Per90Toggle value onChange={() => {}} />
      </ThemeProvider>,
    );
    expect(getByText('Media')).toBeTruthy();
    expect(getByText('x90’')).toBeTruthy();
  });
});
