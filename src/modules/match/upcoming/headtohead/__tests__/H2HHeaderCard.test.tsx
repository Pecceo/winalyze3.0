// File: src/modules/match/upcoming/headtohead/__tests__/H2HHeaderCard.test.tsx
// Descrizione: Test dell'intestazione del testa a testa.
// Responsabilità: Verificare bilancio, loghi, barra proporzionale, pallini, continuità e commutatore campo.
// Utilizzo: Regressione sul componente H2HHeaderCard.

import { fireEvent, render, screen, within } from '@testing-library/react-native';
import React from 'react';

import { H2HHeaderCard } from '../components/H2HHeaderCard';
import type { H2HSummary } from '../utils/summary';

import { styleOf } from './styleTestUtils';

const summary: H2HSummary = {
  balance: { homeWins: 5, draws: 1, awayWins: 0, meetings: 6, seasons: 3 },
  timeline: ['W', 'W', 'W', 'W', 'D', 'W'],
  timelineFixtureIds: [101, 102, 103, 104, 105, 106],
  streaks: [{ kind: 'homeWins', length: 2 }],
  repeatedScorelines: [],
  continuityIndex: 0.72,
};

const home = { name: 'Real', logo: 'https://cdn/real.png' };
const away = { name: 'Villarreal', logo: null };

const renderCard = (overrides: Partial<H2HSummary> = {}) =>
  render(
    <H2HHeaderCard
      summary={{ ...summary, ...overrides }}
      onlyUpcomingVenue={false}
      onToggleVenue={jest.fn()}
      homeTeam={home}
      awayTeam={away}
    />,
  );

describe('<H2HHeaderCard />', () => {
  it('mostra il bilancio come tre numeri con la parola accanto', () => {
    renderCard();
    expect(screen.getByTestId('headtohead.header.wins.home')).toHaveTextContent('5');
    expect(screen.getByTestId('headtohead.header.draws')).toHaveTextContent('1');
    expect(screen.getByTestId('headtohead.header.wins.away')).toHaveTextContent('0');
    // 'vittorie' etichetta sia il bilancio di casa sia quello ospite: due numeri, due etichette.
    expect(screen.getAllByText('vittorie')).toHaveLength(2);
    expect(screen.getByText('pari')).toBeTruthy();
  });

  it('mostra i due loghi', () => {
    renderCard();
    expect(screen.getByTestId('headtohead.header.logo.home').props.source).toEqual({
      uri: 'https://cdn/real.png',
    });
    // Logo ospite assente: ripiego con l iniziale, non immagine rotta. Cercata dentro il logo
    // ospite: la timeline contiene gia' delle 'V' tradotte (vittorie in casa) che altrimenti
    // farebbero collidere una getByText globale.
    expect(within(screen.getByTestId('headtohead.header.logo.away')).getByText('V')).toBeTruthy();
  });

  it('dimensiona i segmenti della barra bilancio in proporzione', () => {
    renderCard();
    expect(styleOf('headtohead.header.balanceBar.home').flex).toBe(5);
    expect(styleOf('headtohead.header.balanceBar.draws').flex).toBe(1);
  });

  // Un segmento con flex 0 lascia un residuo di bordo arrotondato che sembra un dato.
  it('non rende il segmento di un esito mai accaduto', () => {
    renderCard();
    expect(screen.queryByTestId('headtohead.header.balanceBar.away')).toBeNull();
  });

  it('non rende la barra quando il bilancio e tutto a zero', () => {
    renderCard({ balance: { homeWins: 0, draws: 0, awayWins: 0, meetings: 0, seasons: 0 } });
    expect(screen.queryByTestId('headtohead.header.balanceBar')).toBeNull();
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

  it('usa le lettere italiane nei pallini', () => {
    renderCard();
    // timeline e' ['W','W','W','W','D','W']: quattro V di fila, poi P.
    expect(screen.getByTestId('headtohead.header.dot.4')).toHaveTextContent('P');
    expect(screen.getByTestId('headtohead.header.dot.0')).toHaveTextContent('V');
  });

  it('tinge i pallini invece di riempirli di colore pieno', () => {
    renderCard();
    const fill = styleOf('headtohead.header.dot.0').backgroundColor;
    expect(String(fill)).toContain('0.18');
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

  it('nomina la squadra nel filtro campo invece di dire soltanto qui', () => {
    renderCard();
    expect(screen.getByTestId('headtohead.header.venue.this')).toHaveTextContent('Real', {
      exact: false,
    });
  });

  it('espone lo stato del filtro all accessibilita', () => {
    renderCard();
    expect(screen.getByTestId('headtohead.header.venue.all').props.accessibilityState).toEqual({
      selected: true,
    });
    expect(screen.getByTestId('headtohead.header.venue.this').props.accessibilityState).toEqual({
      selected: false,
    });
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

  it('tinge la chip di continuità con il colore info', () => {
    renderCard();
    const continuityChipStyle = styleOf('headtohead.header.continuity');
    // withAlpha(info, 0.18) where info = #60A5FA = rgb(96, 165, 250)
    expect(continuityChipStyle.backgroundColor).toBe('rgba(96, 165, 250, 0.18)');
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

  // D1 e' la richiesta piu' esplicita dell utente ed e' quella che si perde piu' facilmente.
  it('non riempie il contenitore della card', () => {
    renderCard();
    const fill = styleOf('headtohead.header').backgroundColor;
    expect(fill === undefined || fill === 'rgba(0,0,0,0)').toBe(true);
  });
});
