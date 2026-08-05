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
        homeTeam={{ name: 'Real', logo: null }}
        awayTeam={{ name: 'Villarreal', logo: null }}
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
        homeTeam={{ name: 'Real', logo: null }}
        awayTeam={{ name: 'Villarreal', logo: null }}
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
        homeTeam={{ name: 'Real', logo: null }}
        awayTeam={{ name: 'Villarreal', logo: null }}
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
        homeTeam={{ name: 'Real', logo: null }}
        awayTeam={{ name: 'Villarreal', logo: null }}
      />,
    );
    expect(screen.queryByTestId('headtohead.header.continuity')).toBeNull();
  });

  it('non renderizza alcun contenitore quando non ci sono strisce', () => {
    render(
      <H2HHeaderCard
        summary={{ ...summary, streaks: [] }}
        onlyUpcomingVenue={false}
        onToggleVenue={jest.fn()}
        homeTeam={{ name: 'Real', logo: null }}
        awayTeam={{ name: 'Villarreal', logo: null }}
      />,
    );
    expect(screen.queryByTestId('headtohead.header.streaks')).toBeNull();
  });

  it('renderizza una riga per ciascun tipo di striscia', () => {
    render(
      <H2HHeaderCard
        summary={{
          ...summary,
          streaks: [
            { kind: 'homeWins', length: 4 },
            { kind: 'awayWins', length: 3 },
            { kind: 'homeUnbeaten', length: 6 },
            { kind: 'noDraw', length: 5 },
          ],
        }}
        onlyUpcomingVenue={false}
        onToggleVenue={jest.fn()}
        homeTeam={{ name: 'Real', logo: null }}
        awayTeam={{ name: 'Villarreal', logo: null }}
      />,
    );
    expect(screen.getByTestId('headtohead.header.streaks')).toBeTruthy();
    expect(screen.getByTestId('headtohead.header.streak.homeWins')).toBeTruthy();
    expect(screen.getByTestId('headtohead.header.streak.awayWins')).toBeTruthy();
    expect(screen.getByTestId('headtohead.header.streak.homeUnbeaten')).toBeTruthy();
    expect(screen.getByTestId('headtohead.header.streak.noDraw')).toBeTruthy();
  });

  it('interpola la squadra di casa nella striscia homeWins e quella ospite in awayWins', () => {
    render(
      <H2HHeaderCard
        summary={{
          ...summary,
          streaks: [
            { kind: 'homeWins', length: 4 },
            { kind: 'awayWins', length: 3 },
          ],
        }}
        onlyUpcomingVenue={false}
        onToggleVenue={jest.fn()}
        homeTeam={{ name: 'Real Madrid', logo: null }}
        awayTeam={{ name: 'Villarreal CF', logo: null }}
      />,
    );
    const homeLine = screen.getByTestId('headtohead.header.streak.homeWins');
    const awayLine = screen.getByTestId('headtohead.header.streak.awayWins');
    expect(homeLine).toHaveTextContent('Real Madrid', { exact: false });
    expect(homeLine).not.toHaveTextContent('Villarreal CF', { exact: false });
    expect(awayLine).toHaveTextContent('Villarreal CF', { exact: false });
    expect(awayLine).not.toHaveTextContent('Real Madrid', { exact: false });
  });

  it('riporta la lunghezza della striscia nel testo', () => {
    render(
      <H2HHeaderCard
        summary={{ ...summary, streaks: [{ kind: 'homeUnbeaten', length: 7 }] }}
        onlyUpcomingVenue={false}
        onToggleVenue={jest.fn()}
        homeTeam={{ name: 'Real', logo: null }}
        awayTeam={{ name: 'Villarreal', logo: null }}
      />,
    );
    expect(screen.getByTestId('headtohead.header.streak.homeUnbeaten')).toHaveTextContent('7', {
      exact: false,
    });
  });
});
