// File: src/modules/match/upcoming/headtohead/__tests__/RepeatedScorelinesCard.test.tsx
// Descrizione: Test delle pillole dei risultati ripetuti.
// Responsabilità: Pinnare punteggio, conteggio, date e il taglio a tre.

import { render, screen, within } from '@testing-library/react-native';
import React from 'react';

import { theme } from '@/core/theme';
import { withAlpha } from '@/shared/theme/color';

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

  // Segue la convenzione del modulo (ConstantDeltaRow, AveragesSection, GoalTimingCard,
  // MinuteRing): ogni accessibilityLabel calcolato va pinnato, altrimenti uno scambio
  // nell'interpolazione o un campo perso passerebbe inosservato.
  it('la pillola espone punteggio, conteggio e date come accessibilityLabel', () => {
    render(<RepeatedScorelinesCard entries={entries} />);
    const label = String(screen.getByTestId('headtohead.scoreline.2-1').props.accessibilityLabel);
    expect(label).toContain('2-1');
    expect(label).toContain('3 volte');
    expect(label).toContain('set 2024');
  });

  it('accenta la pillola piu frequente, non semplicemente una diversa dall altra', () => {
    render(<RepeatedScorelinesCard entries={entries} />);
    // Confronto diretto sul token, non solo "sono diversi": un "leading" invertito (es.
    // accenta la pillola meno frequente) supererebbe un controllo di sola differenza ma
    // fallisce qui, perche' ciascun lato e' verificato contro il colore che deve avere.
    expect(styleOf('headtohead.scoreline.2-1').borderColor).toBe(
      withAlpha(theme.colors.accent, 0.35),
    );
    expect(styleOf('headtohead.scoreline.1-1').borderColor).toBe(theme.colors.border);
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
