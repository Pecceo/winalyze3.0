// Smoke test: navigazione dalla card roster a /player/:id
import { ThemeProvider } from '@shopify/restyle';
import { render, fireEvent } from '@testing-library/react-native';
import { router } from 'expo-router';
import React from 'react';

import { baseTheme } from '@/core/theme/theme';

import { RosterCard } from '../components/RosterCard';
import type { Player } from '../types';

jest.mock('expo-router', () => ({
  router: { push: jest.fn() },
}));

const player: Player = {
  id: '10',
  display_name: 'Mario Rossi',
  jersey: 9,
  captain: false,
  role: 'Attacker',
  country: { name: 'Italy', flag_image: null },
};

describe('RosterCard navigation', () => {
  it('naviga al profilo giocatore su press', () => {
    const screen = render(
      <ThemeProvider theme={baseTheme}>
        <RosterCard player={player} />
      </ThemeProvider>,
    );
    const btn = screen.getByRole('button');
    fireEvent.press(btn);
    expect(router.push).toHaveBeenCalledWith('/player/10');
  });
});
