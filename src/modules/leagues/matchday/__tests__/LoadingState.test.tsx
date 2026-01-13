// File: src/modules/leagues/matchday/__tests__/LoadingState.test.tsx
/* eslint-disable import/order */
import { render } from '@testing-library/react-native';
import { ThemeProvider } from '@shopify/restyle';

import React from 'react';

import { baseTheme } from '@/core/theme/theme';

import { LoadingState } from '../components/LoadingState';

describe('LoadingState (matchday)', () => {
  it('renders spinner and default message', () => {
    const { getByText } = render(
      <ThemeProvider theme={baseTheme}>
        <LoadingState />
      </ThemeProvider>,
    );
    expect(getByText(/Caricamento|loading/i)).toBeTruthy();
  });
});
