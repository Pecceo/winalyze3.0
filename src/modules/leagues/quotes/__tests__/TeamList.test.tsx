// File: src/modules/leagues/quotes/__tests__/TeamList.test.tsx
// Descrizione: Test del componente TeamList (selezione squadra).
// Note: Verifica emissione onSelect.
import { fireEvent, render } from '@testing-library/react-native';
import React from 'react';

import { TeamList } from '../components/TeamList';
import type { Team } from '../services/schemas';

describe('TeamList', () => {
  it('emits onSelect when a team is pressed', () => {
    const teams: Array<Pick<Team, 'id' | 'name'>> = [
      { id: 't1', name: 'Milan' },
      { id: 't2', name: 'Inter' },
    ];
    const onSelect = jest.fn();

    const { getByText } = render(<TeamList teams={teams} onSelect={onSelect} />);

    fireEvent.press(getByText('Inter'));
    expect(onSelect).toHaveBeenCalledWith(teams[1]);
  });
});
