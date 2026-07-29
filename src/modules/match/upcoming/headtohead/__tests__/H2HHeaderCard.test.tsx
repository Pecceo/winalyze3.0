// File: src/modules/match/upcoming/headtohead/__tests__/H2HHeaderCard.test.tsx
// Descrizione: Test dell'intestazione del testa a testa.
// Responsabilità: Verificare bilancio, pallini, indice di continuità e commutatore campo.
// Utilizzo: Regressione sul componente H2HHeaderCard.

import { fireEvent, render, screen } from '@testing-library/react-native';
import React from 'react';

import { H2HHeaderCard } from '../components/H2HHeaderCard';
import type { H2HSummary } from '../utils/summary';

const summary: H2HSummary = {
  balance: { homeWins: 5, draws: 1, awayWins: 0, meetings: 6, seasons: 3 },
  timeline: ['W', 'W', 'W', 'W', 'D', 'W'],
  streaks: [{ kind: 'homeWins', length: 2 }],
  repeatedScorelines: [],
  continuityIndex: 0.72,
};

describe('<H2HHeaderCard />', () => {
  it('mostra il bilancio', () => {
    render(
      <H2HHeaderCard
        summary={summary}
        onlyUpcomingVenue={false}
        onToggleVenue={jest.fn()}
        homeTeamName="Real"
        awayTeamName="Villarreal"
      />,
    );
    expect(screen.getByText('5-1-0')).toBeTruthy();
  });

  it('renderizza un pallino per sfida', () => {
    render(
      <H2HHeaderCard
        summary={summary}
        onlyUpcomingVenue={false}
        onToggleVenue={jest.fn()}
        homeTeamName="Real"
        awayTeamName="Villarreal"
      />,
    );
    expect(screen.getAllByTestId(/^headtohead\.header\.dot\./)).toHaveLength(6);
  });

  it('notifica il cambio di filtro campo', () => {
    const onToggleVenue = jest.fn();
    render(
      <H2HHeaderCard
        summary={summary}
        onlyUpcomingVenue={false}
        onToggleVenue={onToggleVenue}
        homeTeamName="Real"
        awayTeamName="Villarreal"
      />,
    );
    fireEvent.press(screen.getByTestId('headtohead.header.venue.this'));
    expect(onToggleVenue).toHaveBeenCalledWith(true);
  });

  it('omette l’indice di continuità quando non disponibile', () => {
    render(
      <H2HHeaderCard
        summary={{ ...summary, continuityIndex: null }}
        onlyUpcomingVenue={false}
        onToggleVenue={jest.fn()}
        homeTeamName="Real"
        awayTeamName="Villarreal"
      />,
    );
    expect(screen.queryByTestId('headtohead.header.continuity')).toBeNull();
  });
});
