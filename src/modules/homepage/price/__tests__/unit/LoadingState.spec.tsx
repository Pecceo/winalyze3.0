import { ThemeProvider } from '@shopify/restyle';
import { render } from '@testing-library/react-native';
import React from 'react';

import { baseTheme } from '@/core/theme/theme';

import { LoadingState } from '../../components/LoadingState';

jest.mock('../../i18n/register', () => ({
  hp: (_k: string, d?: string) => d ?? _k,
}));

describe('LoadingState', () => {
  it('renders the loading label', () => {
    const { getByLabelText, getByText } = render(
      <ThemeProvider theme={baseTheme}>
        <LoadingState />
      </ThemeProvider>,
    );

    expect(getByLabelText('Caricamento piani...')).toBeTruthy();
    expect(getByText('Caricamento piani...')).toBeTruthy();
  });
});
