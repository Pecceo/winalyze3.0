// File: src/modules/match/upcoming/headtohead/__tests__/views.test.tsx
// Descrizione: Test di composizione delle due viste per famiglia di mercato.
// Responsabilità: Verificare quali blocchi compaiono e che il filtro campo restringa le sfide.
// Utilizzo: Regressione sulle views classic e statistics.

import { fireEvent, render, screen, within } from '@testing-library/react-native';
import React from 'react';

import type { BaselineMatch, H2HMeeting, H2HMeetingStats, HeadToHeadModel } from '../types/domain';
import { ClassicHeadToHeadView } from '../views/ClassicHeadToHeadView';
import { StatisticsHeadToHeadView } from '../views/StatisticsHeadToHeadView';

const HOME = 10;
const AWAY = 20;

const meeting = (fixtureId: number, homeTeamId: number): H2HMeeting => ({
  fixtureId,
  date: `2025-0${fixtureId}-04T00:00:00Z`,
  leagueId: 564,
  leagueName: 'La Liga',
  seasonName: '2025/2026',
  homeTeamId,
  awayTeamId: homeTeamId === HOME ? AWAY : HOME,
  scoreHome: 2,
  scoreAway: 1,
  htHome: 1,
  htAway: 0,
  stats: null,
  goals: [{ minute: 30, teamId: HOME, penalty: false }],
  continuity: 0.8,
});

const model: HeadToHeadModel = {
  orientation: { homeTeamId: HOME, awayTeamId: AWAY },
  meetings: [meeting(1, HOME), meeting(2, AWAY), meeting(3, HOME), meeting(4, HOME)],
  homeBaseline: [],
  awayBaseline: [],
};

const props = {
  model,
  homeTeam: { name: 'Real', logo: 'https://cdn/real.png' },
  awayTeam: { name: 'Villarreal', logo: null },
  rivalry: { status: 'not_listed' as const },
};

describe('<ClassicHeadToHeadView />', () => {
  it('mostra intestazione, medie, quando si sblocca e lista sfide', () => {
    render(<ClassicHeadToHeadView {...props} />);
    expect(screen.getByTestId('headtohead.header')).toBeTruthy();
    expect(screen.getByTestId('headtohead.averages')).toBeTruthy();
    expect(screen.getByTestId('headtohead.timing')).toBeTruthy();
    expect(screen.getByTestId('headtohead.meetings')).toBeTruthy();
  });

  it('restringe le sfide quando si sceglie il filtro campo', () => {
    render(<ClassicHeadToHeadView {...props} />);
    expect(screen.getAllByTestId(/^headtohead\.meeting\.\d+$/)).toHaveLength(4);
    fireEvent.press(screen.getByTestId('headtohead.header.venue.this'));
    expect(screen.getAllByTestId(/^headtohead\.meeting\.\d+$/)).toHaveLength(3);
  });

  it('sotto le quattro sfide nasconde le costanti e avvisa sul campione', () => {
    const scarce = { ...model, meetings: model.meetings.slice(0, 2) };
    render(<ClassicHeadToHeadView {...props} model={scarce} />);
    expect(screen.queryByTestId('headtohead.constants')).toBeNull();
    expect(screen.getByTestId('headtohead.averages.sampleNote')).toBeTruthy();
    expect(screen.getByTestId('headtohead.meetings')).toBeTruthy();
  });

  it('distingue la mancanza di storia dal filtro appena applicato', () => {
    render(<ClassicHeadToHeadView {...props} />);
    fireEvent.press(screen.getByTestId('headtohead.header.venue.this'));
    // Con il filtro attivo le sfide scendono a 3, sotto la soglia di 4.
    expect(screen.getByTestId('headtohead.averages.sampleNote')).toHaveTextContent(
      'Torna a Tutte',
      {
        exact: false,
      },
    );
  });

  it('non promette "torna a tutte" quando anche senza filtro le sfide erano già troppo poche', () => {
    // Anche SENZA filtro ci sono solo 2 sfide, già sotto la soglia di 4: tornare a "Tutte"
    // non aiuterebbe, quindi il messaggio deve restare quello generico.
    const scarce = { ...model, meetings: model.meetings.slice(0, 2) };
    render(<ClassicHeadToHeadView {...props} model={scarce} />);
    fireEvent.press(screen.getByTestId('headtohead.header.venue.this'));
    expect(screen.getByTestId('headtohead.averages.sampleNote')).toHaveTextContent(
      'Servono almeno',
      { exact: false },
    );
    expect(screen.getByTestId('headtohead.averages.sampleNote')).not.toHaveTextContent(
      'Torna a Tutte',
      { exact: false },
    );
  });
});

describe('<StatisticsHeadToHeadView />', () => {
  it('non mostra il blocco quando si sblocca', () => {
    render(<StatisticsHeadToHeadView {...props} />);
    expect(screen.getByTestId('headtohead.header')).toBeTruthy();
    expect(screen.getByTestId('headtohead.meetings')).toBeTruthy();
    expect(screen.queryByTestId('headtohead.timing')).toBeNull();
  });

  it('mostra tiri, tiri in porta, falli e le metriche statistiche estese quando disponibili', () => {
    const stats: H2HMeetingStats = {
      possessionHome: 57,
      possessionAway: 43,
      cornersHome: 6,
      cornersAway: 3,
      shotsHome: 15,
      shotsAway: 9,
      shotsOnTargetHome: 7,
      shotsOnTargetAway: 2,
      foulsHome: 10,
      foulsAway: 14,
      offsidesHome: 3,
      offsidesAway: 1,
      savesHome: 2,
      savesAway: 5,
      tacklesHome: 18,
      tacklesAway: 23,
      yellowCardsHome: 1,
      yellowCardsAway: 2,
      redCardsHome: 0,
      redCardsAway: 0,
      bigChancesHome: 4,
      bigChancesAway: 1,
      dangerousAttacksHome: 51,
      dangerousAttacksAway: 33,
    };
    const statisticsModel: HeadToHeadModel = {
      ...model,
      meetings: model.meetings.map((item) => ({ ...item, stats })),
    };

    render(<StatisticsHeadToHeadView {...props} model={statisticsModel} />);

    for (const id of [
      'shots_for',
      'shots_against',
      'sot_for',
      'sot_against',
      'fouls_total',
      'offsides_for',
      'offsides_against',
      'saves_for',
      'saves_against',
      'tackles_for',
      'tackles_against',
      'corners_total',
      'cards_total',
      'red_cards_total',
    ]) {
      expect(screen.getByTestId(`headtohead.average.${id}`)).toBeTruthy();
    }
  });
});

describe('formattazione delle medie in base all unità di misura', () => {
  const rateMeeting = (fixtureId: number, scoreHome: number, scoreAway: number): H2HMeeting => ({
    fixtureId,
    date: `2025-0${fixtureId}-04T00:00:00Z`,
    leagueId: 564,
    leagueName: 'La Liga',
    seasonName: '2025/2026',
    homeTeamId: HOME,
    awayTeamId: AWAY,
    scoreHome,
    scoreAway,
    htHome: null,
    htAway: null,
    stats: null,
    goals: null,
    continuity: null,
  });

  const baselineMatch = (
    scoreHome: number,
    scoreAway: number,
    teamWasHome: boolean,
  ): BaselineMatch => ({
    fixtureId: 900,
    date: '2026-05-01T00:00:00Z',
    teamWasHome,
    scoreHome,
    scoreAway,
    htHome: 0,
    htAway: 0,
    stats: null,
    goals: null,
  });

  /**
   * Tasso over 2.5 basso apposta: 1 partita su 4 (totali 1, 1, 1, 4) e' over 2.5, cioe' 25%.
   * Serve a rendere il tasso di riferimento diverso dal 75% delle sfide dirette, cosi' lo
   * scarto e' diverso da zero e il segno e' significativo (vedi test sotto).
   */
  const lowRateBaseline = (teamWasHome: boolean): BaselineMatch[] => [
    baselineMatch(0, 1, teamWasHome),
    baselineMatch(1, 0, teamWasHome),
    baselineMatch(0, 1, teamWasHome),
    baselineMatch(2, 2, teamWasHome),
  ];

  // 3 sfide su 4 sono over 2.5 (totali 3, 2, 3, 4): tasso atteso 75%, non 0.75.
  const rateModel: HeadToHeadModel = {
    orientation: { homeTeamId: HOME, awayTeamId: AWAY },
    meetings: [
      rateMeeting(11, 2, 1),
      rateMeeting(12, 1, 1),
      rateMeeting(13, 3, 0),
      rateMeeting(14, 4, 0),
    ],
    homeBaseline: lowRateBaseline(true),
    awayBaseline: lowRateBaseline(false),
  };

  it('mostra una metrica percent come percentuale intera con % e lascia una metrica count invariata', () => {
    render(
      <ClassicHeadToHeadView
        model={rateModel}
        homeTeam={{ name: 'Real', logo: null }}
        awayTeam={{ name: 'Villarreal', logo: null }}
        rivalry={{ status: 'not_listed' }}
      />,
    );

    // percent: proporzione 0.75 diventa "75%", non "0.75" e non "75.00".
    const rateRow = screen.getByTestId('headtohead.average.over_2_5_rate');
    expect(within(rateRow).getByText('75%')).toBeTruthy();

    // count: comportamento invariato con toFixed(decimals). Media gol totali (3+2+3+4)/4 = 3.00.
    const countRow = screen.getByTestId('headtohead.average.goals_total');
    expect(within(countRow).getByText('3.00')).toBeTruthy();
  });

  // Il punto della card 3: lo scarto di una metrica percent deve passare per formatDelta con
  // l'unita' della metrica, non per formatAverage o per il valore grezzo. Nessun altro test del
  // modulo lo pinna attraverso la view: format.test.ts prova solo la funzione pura, isolata dal
  // wiring in HeadToHeadView.tsx; la riga sull'unita' in AveragesSection.test.tsx usa solo
  // metriche count. Senza questo test una regressione sulla riga di wiring
  // (es. formatAverage al posto di formatDelta) resterebbe verde ovunque.
  it('fa passare lo scarto di una metrica percent per formatDelta: punti interi col segno, non proporzione ne percentuale', () => {
    render(
      <ClassicHeadToHeadView
        model={rateModel}
        homeTeam={{ name: 'Real', logo: null }}
        awayTeam={{ name: 'Villarreal', logo: null }}
        rivalry={{ status: 'not_listed' }}
      />,
    );

    // Tasso nella sfida 75%, tasso di riferimento nella baseline 25%: scarto atteso +50 punti.
    const rateRow = screen.getByTestId('headtohead.average.over_2_5_rate');
    expect(within(rateRow).getByText('+50')).toBeTruthy();
    expect(within(rateRow).queryByText('+0.50')).toBeNull();
    expect(within(rateRow).queryByText('50%')).toBeNull();
  });
});
