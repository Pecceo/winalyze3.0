// Verifica A11y di base su RosterCard
import { ThemeProvider } from '@shopify/restyle';
import { render } from '@testing-library/react-native';
import React from 'react';

import { baseTheme } from '@/core/theme/theme';

import { RosterCard } from '../components/RosterCard';
import type { Player } from '../types';

const player: Player = {
  id: '11',
  display_name: 'Luca Bianchi',
  jersey: null,
  captain: true,
  role: 'Defender',
  country: { name: 'Italy', flag_image: null },
};

describe('RosterCard A11y', () => {
  it('espone role button e accessibilityLabel', () => {
    const screen = render(
      <ThemeProvider theme={baseTheme}>
        <RosterCard player={player} />
      </ThemeProvider>,
    );
    const btn = screen.getByRole('button');
    expect(btn).toBeTruthy();
    // label contiene nome + numero (se presente, altrimenti stringa vuota)
    expect(screen.getByLabelText(/Luca Bianchi/)).toBeTruthy();
  });
});
