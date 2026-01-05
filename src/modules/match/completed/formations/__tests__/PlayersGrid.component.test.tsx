// File: src/modules/match/completed/formations/__tests__/PlayersGrid.component.test.tsx
import { render } from '@testing-library/react-native';
import React from 'react';

import { PlayersGrid } from '../components/PlayersGrid';
import type { ParsedPlayer } from '../utils/formation';

describe('PlayersGrid', () => {
  it('renders rows and PlayerDot for players', () => {
    const players: ParsedPlayer[] = [
      { id: 1, name: 'A', team_id: 1, row: 2, col: 1, number: 10 },
      { id: 2, name: 'B', team_id: 1, row: 2, col: 2, number: 11 },
    ];
    const { getAllByTestId } = render(<PlayersGrid players={players} team="home" />);
    expect(getAllByTestId('PlayerDot').length).toBe(2);
  });
});
