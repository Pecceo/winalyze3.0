import { ThemeProvider } from '@shopify/restyle';
import { render } from '@testing-library/react-native';
import React from 'react';

import { baseTheme } from '@/core/theme/theme';

jest.mock('@/core/analytics', () => ({ track: jest.fn() }));

import { PlayerDot } from '../components/PlayerDot';

describe('PlayerDot accessibility', () => {
  test('render base con solo nome visibile', () => {
    const { getByText, queryByText } = render(
      <ThemeProvider theme={baseTheme}>
        <PlayerDot id={10} number={1} name="Mario Rossi" />
      </ThemeProvider>,
    );
    expect(queryByText('1')).toBeNull();
    // Il componente formatta il nome in forma abbreviata (es. M. Rossi)
    expect(getByText(/M\. Rossi/)).toBeTruthy();
  });
});
