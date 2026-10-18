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

  it('renders all players when a row has five dots', () => {
    const players: ParsedPlayer[] = Array.from({ length: 5 }, (_, index) => ({
      id: index + 1,
      name: `Midfielder ${index + 1}`,
      team_id: 1,
      row: 3,
      col: index + 1,
      number: index + 2,
    }));

    const { getAllByTestId, getByText } = render(<PlayersGrid players={players} team="home" />);

    expect(getAllByTestId('PlayerDot').length).toBe(5);
    expect(getByText('6')).toBeTruthy();
  });

  it('inverts away rows without mirroring the player content', () => {
    const players: ParsedPlayer[] = [
      { id: 1, name: 'Top Row', team_id: 1, row: 1, col: 1, number: 1 },
      { id: 2, name: 'Bottom Row', team_id: 1, row: 3, col: 1, number: 9 },
    ];

    const { getAllByTestId, getByText } = render(
      <PlayersGrid players={players} team="away" invertRows />,
    );

    expect(getAllByTestId('PlayerDot')[0]?.props.accessibilityLabel).toContain('B. Row');
    expect(getByText('9')).toBeTruthy();
    expect(getByText('B. Row')).toBeTruthy();
  });
});
