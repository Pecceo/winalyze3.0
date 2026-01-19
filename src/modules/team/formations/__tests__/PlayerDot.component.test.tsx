import { ThemeProvider } from '@shopify/restyle';
import { fireEvent, render } from '@testing-library/react-native';
import { router } from 'expo-router';
import React from 'react';

import { baseTheme } from '@/core/theme/theme';

import { PlayerDot } from '../components/PlayerDot';

jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));

describe('PlayerDot', () => {
  test('navigates to player on press', () => {
    const { getByRole } = render(
      <ThemeProvider theme={baseTheme}>
        <PlayerDot id={10} name="Test Player" number={9} />
      </ThemeProvider>,
    );
    const btn = getByRole('button');
    fireEvent.press(btn);
    expect(router.push).toHaveBeenCalledWith('/player/10');
  });
});
