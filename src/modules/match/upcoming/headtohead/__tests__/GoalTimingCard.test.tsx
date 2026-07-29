// File: src/modules/match/upcoming/headtohead/__tests__/GoalTimingCard.test.tsx
// Descrizione: Test del blocco "quando si sblocca".
// Responsabilità: Verificare le tre caselle, le sei fasce e la dichiarazione di copertura.
// Utilizzo: Regressione sul componente GoalTimingCard.

import { render, screen } from '@testing-library/react-native';
import React from 'react';

import { GoalTimingCard } from '../components/GoalTimingCard';
import type { GoalTimingSummary } from '../utils/goalTiming';

const summary: GoalTimingSummary = {
  covered: 6,
  total: 6,
  firstGoalMinute: 26,
  openedByHome: 5,
  openedByAway: 1,
  goallessHalfTime: 2,
  goallessHalfTimeSample: 6,
  bands: [
    { from: 1, to: 15, goals: 3, share: 0.125 },
    { from: 16, to: 30, goals: 4, share: 0.167 },
    { from: 31, to: 45, goals: 4, share: 0.167 },
    { from: 46, to: 60, goals: 6, share: 0.25 },
    { from: 61, to: 75, goals: 5, share: 0.208 },
    { from: 76, to: 90, goals: 2, share: 0.083 },
  ],
  firstHalfGoals: 11,
  secondHalfGoals: 13,
};

describe('<GoalTimingCard />', () => {
  it('mostra il minuto medio del primo gol', () => {
    render(<GoalTimingCard summary={summary} homeTeamName="Real" />);
    expect(screen.getByText("26'")).toBeTruthy();
  });

  it('renderizza sei fasce', () => {
    render(<GoalTimingCard summary={summary} homeTeamName="Real" />);
    expect(screen.getAllByTestId(/^headtohead\.timing\.band\./)).toHaveLength(6);
  });

  it('dichiara la copertura quando non tutte le sfide hanno eventi', () => {
    render(<GoalTimingCard summary={{ ...summary, covered: 4 }} homeTeamName="Real" />);
    expect(screen.getByTestId('headtohead.timing.coverage')).toBeTruthy();
  });

  it('non dichiara la copertura quando è completa', () => {
    render(<GoalTimingCard summary={summary} homeTeamName="Real" />);
    expect(screen.queryByTestId('headtohead.timing.coverage')).toBeNull();
  });

  it('non renderizza nulla senza sfide coperte', () => {
    render(<GoalTimingCard summary={{ ...summary, covered: 0 }} homeTeamName="Real" />);
    expect(screen.queryByTestId('headtohead.timing')).toBeNull();
  });

  it('mostra la ripartizione primo/secondo tempo', () => {
    render(<GoalTimingCard summary={summary} homeTeamName="Real" />);
    const halves = screen.getByTestId('headtohead.timing.halves');
    expect(halves).toBeTruthy();
    expect(screen.getByText('11 gol nel primo tempo, 13 nel secondo')).toBeTruthy();
  });

  it('non mostra la ripartizione primo/secondo tempo senza sfide coperte', () => {
    render(<GoalTimingCard summary={{ ...summary, covered: 0 }} homeTeamName="Real" />);
    expect(screen.queryByTestId('headtohead.timing.halves')).toBeNull();
  });

  it('mostra chi sblocca sul totale delle sfide con un apertore, non su tutte le sfide coperte', () => {
    // covered include anche le sfide 0-0 (coperte ma senza chi sblocca): il denominatore della
    // casella "sblocca" deve restare openedByHome + openedByAway (6), non covered (8), altrimenti
    // le sfide senza gol farebbero apparire la squadra di casa meno pericolosa di quanto sia.
    render(
      <GoalTimingCard
        summary={{ ...summary, covered: 8, openedByHome: 5, openedByAway: 1 }}
        homeTeamName="Real"
      />,
    );
    expect(screen.getByText('5/6')).toBeTruthy();
    expect(screen.queryByText('5/8')).toBeNull();
  });
});
