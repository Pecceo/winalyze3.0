// File: src/modules/match/upcoming/headtohead/__tests__/GoalTimingCard.test.tsx
// Descrizione: Test del blocco "quando si sblocca".
// Responsabilità: Verificare l'anello del minuto, le due barre a doppio segmento coi numeri
// dentro, la chip 0-0 e le sei fasce con intensità e conteggio. Nessuna logica di calcolo.
// Utilizzo: Regressione sul componente GoalTimingCard.

import { render, screen } from '@testing-library/react-native';
import React from 'react';
import { View } from 'react-native';
import type { TextStyle } from 'react-native';

import { GoalTimingCard } from '../components/GoalTimingCard';
import type { GoalTimingBand, GoalTimingSummary } from '../utils/goalTiming';

import { styleOf } from './styleTestUtils';

const SvgMock = (props: React.ComponentProps<typeof View>) => <View {...props} />;

jest.mock('react-native-svg', () => ({
  __esModule: true,
  default: SvgMock,
  Circle: SvgMock,
}));

// Fasce e riparto primo/secondo tempo coerenti fra loro: 1-45 = 2+3+2 = 7 (== firstHalfGoals),
// 46-90 = 4+5+3 = 12 (== secondGoals). La fascia 61-75 è il picco (5 gol, share massima),
// cosi' il test sull'intensita' e sul colore del testo di picco ha un caso reale da pinnare.
const summary: GoalTimingSummary = {
  covered: 6,
  total: 6,
  firstGoalMinute: 26,
  openedByHome: 4,
  openedByAway: 2,
  goallessHalfTime: 2,
  goallessHalfTimeSample: 6,
  bands: [
    { from: 1, to: 15, goals: 2, share: 2 / 19 },
    { from: 16, to: 30, goals: 3, share: 3 / 19 },
    { from: 31, to: 45, goals: 2, share: 2 / 19 },
    { from: 46, to: 60, goals: 4, share: 4 / 19 },
    { from: 61, to: 75, goals: 5, share: 5 / 19 },
    { from: 76, to: 90, goals: 3, share: 3 / 19 },
  ],
  firstHalfGoals: 7,
  secondHalfGoals: 12,
};

const bandsWithZeroAt = (from: number): GoalTimingBand[] =>
  summary.bands.map((band) => (band.from === from ? { ...band, goals: 0, share: 0 } : band));

const homeTeam = { name: 'Real', logo: null };
const awayTeam = { name: 'Villarreal', logo: null };

const renderCard = (overrides: Partial<GoalTimingSummary> = {}) =>
  render(
    <GoalTimingCard
      summary={{ ...summary, ...overrides }}
      homeTeam={homeTeam}
      awayTeam={awayTeam}
    />,
  );

describe('<GoalTimingCard />', () => {
  it('rende l anello del minuto medio', () => {
    renderCard();
    expect(screen.getByTestId('headtohead.timing.ring')).toBeTruthy();
  });

  it('renderizza sei fasce', () => {
    renderCard();
    expect(screen.getAllByTestId(/^headtohead\.timing\.band\.\d+$/)).toHaveLength(6);
  });

  it('espone i numeri delle fasce alla lettura per lo screen reader', () => {
    // Il grafico a fasce e' un cluster di barre nude: senza accessibilityLabel un
    // utente di screen reader non avrebbe modo di sapere quanti gol porta ogni fascia.
    renderCard();
    const bandsRow = screen.getByTestId('headtohead.timing.bands');
    expect(String(bandsRow.props.accessibilityLabel)).toContain('61-75: 5');
  });

  it('scrive il numero di gol dentro ogni barra', () => {
    // La sola modifica al grafico che l utente ha chiesto.
    renderCard();
    expect(screen.getByTestId('headtohead.timing.band.count.61')).toHaveTextContent('5');
  });

  it('omette il numero su una fascia senza gol', () => {
    renderCard({ bands: bandsWithZeroAt(46) });
    expect(screen.queryByTestId('headtohead.timing.band.count.46')).toBeNull();
  });

  it('tiene visibile la barra di una fascia a zero gol', () => {
    renderCard({ bands: bandsWithZeroAt(46) });
    expect(screen.getByTestId('headtohead.timing.band.46')).toBeTruthy();
  });

  // Punto 2: l'intensita' del riempimento e' funzione del valore (band.share / maxShare),
  // non una costante. La fascia 61 (5 gol, la piu' alta) deve leggersi diversa dalla 1 (2 gol).
  it('alza l intensita del riempimento in proporzione al numero di gol', () => {
    renderCard();
    const lowGoals = styleOf('headtohead.timing.band.1').backgroundColor;
    const highGoals = styleOf('headtohead.timing.band.61').backgroundColor;
    expect(lowGoals).not.toBe(highGoals);
  });

  // Il riempimento della fascia di picco e' quasi opaco: il numero deve passare a un colore
  // scuro per restare leggibile, non restare col colore chiaro delle altre fasce. La 61 (5 gol)
  // e' il picco, la 46 (4 gol) no: entrambe hanno un conteggio non zero, quindi entrambe
  // renderizzano il loro numero e il confronto non e' vacuo.
  it('cambia il colore del numero sulla fascia di picco per contrasto sul riempimento', () => {
    renderCard();
    const peakColor = (styleOf('headtohead.timing.band.count.61') as TextStyle).color;
    const otherColor = (styleOf('headtohead.timing.band.count.46') as TextStyle).color;
    expect(peakColor).not.toBe(otherColor);
  });

  it('rende chi sblocca come barra a due segmenti con i numeri dentro', () => {
    // { exact: false }: il testo del segmento e' "{squadra} {numero}", non il solo numero
    // (react-native-testing-library, a differenza di jest-dom, fa match esatto di default).
    renderCard();
    expect(screen.getByTestId('headtohead.timing.opener.home')).toHaveTextContent('4', {
      exact: false,
    });
    expect(screen.getByTestId('headtohead.timing.opener.away')).toHaveTextContent('2', {
      exact: false,
    });
  });

  it('espone i numeri di chi sblocca alla lettura per lo screen reader', () => {
    renderCard();
    const bar = screen.getByTestId('headtohead.timing.opener');
    expect(String(bar.props.accessibilityLabel)).toContain('4');
    expect(String(bar.props.accessibilityLabel)).toContain('2');
  });

  it('non rende la barra di chi sblocca quando nessuno ha sbloccato', () => {
    renderCard({ openedByHome: 0, openedByAway: 0 });
    expect(screen.queryByTestId('headtohead.timing.opener')).toBeNull();
    expect(screen.queryByTestId('headtohead.timing.opener.home')).toBeNull();
    expect(screen.queryByTestId('headtohead.timing.opener.away')).toBeNull();
  });

  it('omette il segmento della squadra che non ha mai aperto, non un segmento vuoto', () => {
    const { unmount } = renderCard({ openedByHome: 4, openedByAway: 0 });
    expect(screen.getByTestId('headtohead.timing.opener.home')).toHaveTextContent('4', {
      exact: false,
    });
    expect(screen.queryByTestId('headtohead.timing.opener.away')).toBeNull();
    unmount();

    renderCard({ openedByHome: 0, openedByAway: 2 });
    expect(screen.queryByTestId('headtohead.timing.opener.home')).toBeNull();
    expect(screen.getByTestId('headtohead.timing.opener.away')).toHaveTextContent('2', {
      exact: false,
    });
  });

  it('rende i gol per tempo come barra e conserva la frase all accessibilita', () => {
    renderCard();
    const bar = screen.getByTestId('headtohead.timing.halves');
    expect(String(bar.props.accessibilityLabel)).toContain('primo tempo');
    expect(screen.getByTestId('headtohead.timing.halves.first')).toHaveTextContent('7', {
      exact: false,
    });
  });

  it('omette il segmento del tempo a zero gol, non un segmento vuoto', () => {
    const { unmount } = renderCard({ firstHalfGoals: 0, secondHalfGoals: 12 });
    expect(screen.queryByTestId('headtohead.timing.halves.first')).toBeNull();
    expect(screen.getByTestId('headtohead.timing.halves.second')).toHaveTextContent('12', {
      exact: false,
    });
    unmount();

    renderCard({ firstHalfGoals: 7, secondHalfGoals: 0 });
    expect(screen.getByTestId('headtohead.timing.halves.first')).toHaveTextContent('7', {
      exact: false,
    });
    expect(screen.queryByTestId('headtohead.timing.halves.second')).toBeNull();
  });

  it('nasconde l intera barra dei tempi quando entrambi i tempi sono a zero gol', () => {
    // covered > 0 ma le sfide coperte non hanno prodotto gol (storia tutta 0-0): a differenza
    // della barra di chi sblocca, questa non aveva un guard esterno, solo i due segmenti
    // interni erano condizionati. Risultato: una splitBar vuota e senza colore, un riquadro
    // vuoto visibile - regressione rispetto al vecchio "0 gol nel primo tempo, 0 nel secondo".
    renderCard({ firstHalfGoals: 0, secondHalfGoals: 0 });
    expect(screen.queryByTestId('headtohead.timing.halves')).toBeNull();
  });

  it('mostra 0-0 all intervallo come chip', () => {
    renderCard();
    expect(screen.getByTestId('headtohead.timing.goalless')).toHaveTextContent('2/6', {
      exact: false,
    });
  });

  it('dichiara la copertura quando non tutte le sfide hanno eventi', () => {
    renderCard({ covered: 4 });
    expect(screen.getByTestId('headtohead.timing.coverage')).toBeTruthy();
  });

  it('non dichiara la copertura quando è completa', () => {
    renderCard();
    expect(screen.queryByTestId('headtohead.timing.coverage')).toBeNull();
  });

  it('non rende nulla senza copertura', () => {
    renderCard({ covered: 0 });
    expect(screen.queryByTestId('headtohead.timing')).toBeNull();
  });

  it('non riempie il contenitore della card', () => {
    renderCard();
    const fill = styleOf('headtohead.timing').backgroundColor;
    expect(fill === undefined || fill === 'rgba(0,0,0,0)').toBe(true);
  });
});
