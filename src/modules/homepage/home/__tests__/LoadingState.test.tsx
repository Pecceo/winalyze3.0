import { ThemeProvider } from '@shopify/restyle';
import { render } from '@testing-library/react-native';
import React from 'react';

import { baseTheme } from '@/core/theme/theme';

import { LoadingState } from '../components/LoadingState';

describe('LoadingState', () => {
  it('renders message label', () => {
    const { getByText, getByLabelText } = render(
      <ThemeProvider theme={baseTheme}>
        <LoadingState message="Caricamento" />
      </ThemeProvider>,
    );

    expect(getByText('Caricamento')).toBeTruthy();
    expect(getByLabelText('Caricamento')).toBeTruthy();
  });
});
