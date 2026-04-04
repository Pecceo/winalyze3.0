import { ThemeProvider } from '@shopify/restyle';
import { render, screen } from '@testing-library/react-native';
import React from 'react';

import { baseTheme } from '@/core/theme/theme';

import { PlayerRow } from '../components/PlayerRow';

describe('PlayerRow', () => {
  it('renders player and team information with the team logo layout', () => {
    render(
      <ThemeProvider theme={baseTheme}>
        <PlayerRow
          player={{
            id: '1',
            value: 89,
            name: 'Mattéo Guendouzi',
            display_name: 'Mattéo Guendouzi',
            country_id: null,
            photo: 'player',
            team_name: 'Lazio',
            team_logo: 'team-logo',
          }}
          index={0}
          valueLabel="89"
          onPress={jest.fn()}
        />
      </ThemeProvider>,
    );

    expect(screen.getByText('M. Guendouzi')).toBeTruthy();
    expect(screen.getByText('Lazio')).toBeTruthy();
    expect(screen.getByText('89')).toBeTruthy();
  });
});
