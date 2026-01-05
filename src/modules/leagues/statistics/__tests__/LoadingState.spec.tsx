import { ThemeProvider } from '@shopify/restyle';
import { render, screen } from '@testing-library/react-native';
import React from 'react';

import { baseTheme } from '@/core/theme/theme';

import { LoadingState } from '../components/LoadingState';

describe('LoadingState', () => {
  it('renders default caption and progressbar role', () => {
    render(
      <ThemeProvider theme={baseTheme}>
        <LoadingState />
      </ThemeProvider>,
    );
    const progress = screen.getByLabelText('Caricamento statistiche...');
    expect(progress).toBeTruthy();
    expect(screen.getByText('Caricamento statistiche...')).toBeTruthy();
  });

  it('renders custom label', () => {
    render(
      <ThemeProvider theme={baseTheme}>
        <LoadingState label="Caricamento custom" />
      </ThemeProvider>,
    );
    expect(screen.getByText('Caricamento custom')).toBeTruthy();
  });
});
