import { ThemeProvider } from '@shopify/restyle';
import { render, fireEvent, screen } from '@testing-library/react-native';
import { router } from 'expo-router';
import React from 'react';

import { baseTheme } from '@/core/theme/theme';

import { RosterCard } from '../components/RosterCard';
import type { Player } from '../types';

jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));

const player: Player = {
  id: '7',
  display_name: 'John Doe',
  jersey: 10,
  captain: true,
  role: 'Attacker',
  country: { name: 'Italy', flag_image: null },
};

describe('RosterCard', () => {
  it('navigates to player on press', () => {
    render(
      <ThemeProvider theme={baseTheme}>
        <RosterCard player={player} />
      </ThemeProvider>,
    );
    const btn = screen.getByRole('button');
    fireEvent.press(btn);
    expect(router.push).toHaveBeenCalledWith('/player/7');
  });
});
