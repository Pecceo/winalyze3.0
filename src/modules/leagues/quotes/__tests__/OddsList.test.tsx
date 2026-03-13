import { fireEvent, render } from '@testing-library/react-native';
import React from 'react';

import { OddsList } from '../components/OddsList';
import type { OddsRow } from '../services/schemas';

describe('OddsList', () => {
  it('groups by sort_order, maps labels to betting notation and hides line 0/probability', async () => {
    const items: OddsRow[] = [
      {
        id: '1',
        fixture_id: '10',
        market_id: '2',
        bookmaker_id: '1',
        bookmaker_name: 'Book A',
        sort_order: 10,
        label: 'Draw',
        name: 'Draw',
        line: 0,
        probability: 63.2,
        value: 2.1,
      },
      {
        id: '2',
        fixture_id: '10',
        market_id: '2',
        bookmaker_id: '2',
        bookmaker_name: 'Book B',
        sort_order: 10,
        label: 'Tie',
        name: 'Tie',
        line: null,
        probability: 61.8,
        value: 1.95,
      },
      {
        id: '3',
        fixture_id: '10',
        market_id: '2',
        bookmaker_id: '3',
        bookmaker_name: 'Book C',
        sort_order: 20,
        label: 'Away',
        name: 'Away',
        line: 1.5,
        probability: 22,
        value: 3,
      },
      {
        id: '4',
        fixture_id: '10',
        market_id: '2',
        bookmaker_id: '4',
        bookmaker_name: 'Book D',
        sort_order: 30,
        label: 'Draw/Away',
        name: 'Draw/Away',
        line: null,
        probability: 14,
        value: 4.8,
      },
    ];

    const { getAllByTestId, getByText, queryByText, findByText } = render(
      <OddsList items={items} />,
    );

    expect(getAllByTestId(/odd-/)).toHaveLength(3);
    expect(getByText('X')).toBeTruthy();
    expect(getByText('2')).toBeTruthy();
    expect(getByText('X/2')).toBeTruthy();
    expect(queryByText('Linea 0')).toBeNull();
    expect(queryByText(/Prob\./)).toBeNull();

    fireEvent.press(getAllByTestId(/odd-/)[0]!);
    expect(await findByText('Book B')).toBeTruthy();
  });
});
