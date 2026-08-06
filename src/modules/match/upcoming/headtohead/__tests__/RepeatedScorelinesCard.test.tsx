// File: src/modules/match/upcoming/headtohead/__tests__/RepeatedScorelinesCard.test.tsx
// Descrizione: Test delle pillole dei risultati ripetuti.
// Responsabilità: Pinnare punteggio, conteggio, date e il taglio a tre.

import { render, screen, within } from '@testing-library/react-native';
import React from 'react';

import { RepeatedScorelinesCard } from '../components/RepeatedScorelinesCard';

import { styleOf } from './styleTestUtils';

const entries = [
  {
    scoreline: '2-1',
    count: 3,
    dates: ['2024-09-14T12:00:00Z', '2023-01-08T12:00:00Z', '2022-04-03T12:00:00Z'],
  },
  { scoreline: '1-1', count: 2, dates: ['2025-03-22T12:00:00Z', '2023-10-21T12:00:00Z'] },
];

describe('<RepeatedScorelinesCard />', () => {
  it('mostra il punteggio in grande e il conteggio come chip', () => {
    render(<RepeatedScorelinesCard entries={entries} />);
    const pill = screen.getByTestId('headtohead.scoreline.2-1');
    expect(within(pill).getByText('2-1')).toBeTruthy();
    expect(within(pill).getByText('3 volte')).toBeTruthy();
  });

  it('elenca le date sotto ogni pillola in mese e anno', () => {
    render(<RepeatedScorelinesCard entries={entries} />);
    const pill = screen.getByTestId('headtohead.scoreline.1-1');
    expect(within(pill).getByText(/mar 2025/)).toBeTruthy();
    expect(within(pill).getByText(/ott 2023/)).toBeTruthy();
  });

  it('accenta la pillola piu frequente', () => {
    render(<RepeatedScorelinesCard entries={entries} />);
    expect(styleOf('headtohead.scoreline.2-1').borderColor).not.toBe(
      styleOf('headtohead.scoreline.1-1').borderColor,
    );
  });

  // Una quarta pillola su un telefono e' illeggibile, e il dato e' gia' ordinato.
  it('taglia a tre pillole', () => {
    const many = [
      ...entries,
      { scoreline: '0-2', count: 2, dates: ['2025-02-01T12:00:00Z', '2022-12-01T12:00:00Z'] },
      { scoreline: '3-0', count: 2, dates: ['2021-05-01T12:00:00Z', '2021-01-01T12:00:00Z'] },
    ];
    render(<RepeatedScorelinesCard entries={many} />);
    expect(screen.getAllByTestId(/^headtohead\.scoreline\./)).toHaveLength(3);
  });

  it('non rende nulla senza risultati ripetuti', () => {
    render(<RepeatedScorelinesCard entries={[]} />);
    expect(screen.queryByTestId('headtohead.scorelines')).toBeNull();
  });

  it('non riempie le pillole', () => {
    render(<RepeatedScorelinesCard entries={entries} />);
    const fill = styleOf('headtohead.scoreline.2-1').backgroundColor;
    expect(fill === undefined || fill === 'rgba(0,0,0,0)').toBe(true);
  });
});
