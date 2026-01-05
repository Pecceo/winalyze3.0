// File: src/modules/leagues/quotes/__tests__/Step7.test.tsx
// Descrizione: Test del componente Step7 (filtri e ranking bookmaker per bet types diversi).

import { fireEvent, render } from '@testing-library/react-native';
import React from 'react';

import { Step7 } from '../components/steps/Step7';
import type { Bookmaker } from '../services/schemas';

const books: Bookmaker[] = [
  {
    id: 'a',
    name: 'A',
    odds: {
      '1': 2.1,
      X: 3.1,
      '2': 3.4,
      Under: { quote: 1.9, line: 2.5 },
      Over: { quote: 1.9, line: 2.5 },
    },
  },
  {
    id: 'b',
    name: 'B',
    odds: {
      '1': 2.4,
      X: 3.0,
      '2': 3.2,
      Under: { quote: 1.88, line: 3.5 },
      Over: { quote: 1.92, line: 3.5 },
    },
  },
  {
    id: 'c',
    name: 'C',
    odds: {
      '1': 2.2,
      X: 3.2,
      '2': 3.3,
      Under: { quote: 1.95, line: 3.0 },
      Over: { quote: 1.85, line: 3.0 },
    },
  },
];

describe('Step7', () => {
  it('chiama setFilter quando si preme un filtro', () => {
    const setFilter = jest.fn();
    const { getByText } = render(
      <Step7
        bookmakers={books}
        isLoading={false}
        isError={false}
        onRetry={jest.fn()}
        filter={null}
        setFilter={setFilter}
        betType={'Under/Over'}
        category={'Partita'}
        filters={['Under', 'Over']}
      />,
    );

    fireEvent.press(getByText('Under'));
    expect(setFilter).toHaveBeenCalledWith('Under');
  });

  it('ordina correttamente per 1X2 e Under/Over', () => {
    const { getAllByTestId, rerender } = render(
      <Step7
        bookmakers={books}
        isLoading={false}
        isError={false}
        onRetry={jest.fn()}
        filter={'1'}
        setFilter={jest.fn()}
        betType={'1X2'}
        category={'Partita'}
        filters={['1', 'X', '2']}
      />,
    );

    // Per '1' ordine per quota desc: B (2.4), C (2.2), A (2.1)
    let ids = getAllByTestId(/bookmaker-/).map((n) =>
      (n.props.testID as string).replace('bookmaker-', ''),
    );
    expect(ids).toEqual(['b', 'c', 'a']);

    // Rerender con filtro Under: per linea più alta prima, poi quota
    rerender(
      <Step7
        bookmakers={books}
        isLoading={false}
        isError={false}
        onRetry={jest.fn()}
        filter={'Under'}
        setFilter={jest.fn()}
        betType={'Under/Over'}
        category={'Partita'}
        filters={['Under', 'Over']}
      />,
    );
    ids = getAllByTestId(/bookmaker-/).map((n) =>
      (n.props.testID as string).replace('bookmaker-', ''),
    );
    expect(ids).toEqual(['b', 'c', 'a']);

    // Rerender con filtro Over: per linea più bassa prima, poi quota desc
    rerender(
      <Step7
        bookmakers={books}
        isLoading={false}
        isError={false}
        onRetry={jest.fn()}
        filter={'Over'}
        setFilter={jest.fn()}
        betType={'Under/Over'}
        category={'Partita'}
        filters={['Under', 'Over']}
      />,
    );
    ids = getAllByTestId(/bookmaker-/).map((n) =>
      (n.props.testID as string).replace('bookmaker-', ''),
    );
    expect(ids).toEqual(['a', 'c', 'b']);
  });
});
