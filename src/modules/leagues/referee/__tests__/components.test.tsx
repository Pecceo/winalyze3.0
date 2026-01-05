// File: src/modules/leagues/referee/__tests__/components.test.tsx
// Descrizione: Test mirati ai componenti presentazionali del modulo Arbitri.
// Responsabilità: Verificare rendering di base, interazioni e fallback i18n.

import { fireEvent, render } from '@testing-library/react-native';
import React from 'react';

jest.mock('@/core/i18n', () => ({
  t: (_key: string, fallback?: string) => fallback ?? _key,
}));

import { LeagueAveragesCard } from '../components/LeagueAveragesCard';
import { LoadingState } from '../components/LoadingState';
import { RefereeTable } from '../components/RefereeTable';
import type { Referee } from '../types';

const referees: Referee[] = [
  {
    id: 'r1',
    name: 'Alice',
    matchesCount: 4,
    avgFoulsPerMatch: 8.1,
    avgYellowCardsPerMatch: 2.2,
    avgRedCardsPerMatch: 0.1,
  },
  {
    id: 'r2',
    name: 'Bob',
    matchesCount: 6,
    avgFoulsPerMatch: 7.2,
    avgYellowCardsPerMatch: 1.5,
    avgRedCardsPerMatch: 0.3,
  },
];

describe('componenti modulo arbitri', () => {
  it('renderizza card medie con valori formattati', () => {
    const { getByText } = render(
      <LeagueAveragesCard averages={{ fouls: 11.5, yellowCards: 3.75, redCards: 0.28 }} />,
    );

    expect(getByText(/11\.50/)).toBeTruthy();
    expect(getByText(/3\.75/)).toBeTruthy();
    expect(getByText(/0\.28/)).toBeTruthy();
  });

  it('renderizza tabella arbitri e richiama sort e onPress', () => {
    const onSort = jest.fn();
    const onPress = jest.fn();

    const { getAllByTestId, getByText, getByTestId } = render(
      <RefereeTable
        referees={referees}
        sortColumn="matchesCount"
        sortDirection="desc"
        onSort={onSort}
        onPressReferee={onPress}
      />,
    );

    expect(getByTestId('referee-table')).toBeTruthy();
    expect(getAllByTestId(/referee-row-/)).toHaveLength(2);

    fireEvent.press(getByText('Partite'));
    expect(onSort).toHaveBeenCalledWith('matchesCount');

    fireEvent.press(getByTestId('referee-row-r1'));
    expect(onPress).toHaveBeenCalledWith('r1');
  });
  
  it('renderizza loading state con accessibility label', () => {
    const { getByTestId, getByLabelText } = render(<LoadingState />);

    expect(getByTestId('referee-loading')).toBeTruthy();
    expect(getByLabelText('Caricamento arbitri...')).toBeTruthy();
  });
});
