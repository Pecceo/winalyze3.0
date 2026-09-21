// File: src/modules/leagues/quotes/__tests__/MatchList.test.tsx
// Descrizione: Test del componente MatchList (selezione partita, label home vs away).
// Note: Verifica chiamata onSelect.
import { fireEvent, render } from '@testing-library/react-native';
import React from 'react';
import { StyleSheet } from 'react-native';

import { MatchList } from '../components/MatchList';
import type { Fixture } from '../services/schemas';

describe('MatchList', () => {
  it('emits onSelect when a match is pressed', () => {
    const matches: Array<Pick<Fixture, 'id' | 'home_team' | 'away_team'>> = [
      {
        id: '1',
        home_team: { id: 'h1', name: 'A', logo: null },
        away_team: { id: 'a1', name: 'B', logo: null },
      },
      {
        id: '2',
        home_team: { id: 'h2', name: 'C', logo: null },
        away_team: { id: 'a2', name: 'D', logo: null },
      },
    ];
    const onSelect = jest.fn();

    const { getByTestId } = render(<MatchList matches={matches} onSelect={onSelect} />);

    const firstMatch = getByTestId('match-1');
    fireEvent.press(firstMatch);
    expect(onSelect).toHaveBeenCalledWith(matches[0]);

    const style = StyleSheet.flatten(firstMatch.props.style);
    expect(style.backgroundColor).toBe('transparent');
    expect(style.borderWidth).toBe(0);
  });
});
