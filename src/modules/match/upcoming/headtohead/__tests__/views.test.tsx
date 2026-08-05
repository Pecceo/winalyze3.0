// File: src/modules/match/upcoming/headtohead/__tests__/views.test.tsx
// Descrizione: Test di composizione delle due viste per famiglia di mercato.
// Responsabilità: Verificare quali blocchi compaiono e che il filtro campo restringa le sfide.
// Utilizzo: Regressione sulle views classic e statistics.

import { fireEvent, render, screen, within } from '@testing-library/react-native';
import React from 'react';

import type { H2HMeeting, HeadToHeadModel } from '../types/domain';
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

  // 3 sfide su 4 sono over 2.5 (totali 3, 2, 3, 4): tasso atteso 75%, non 0.75.
  const rateModel: HeadToHeadModel = {
    orientation: { homeTeamId: HOME, awayTeamId: AWAY },
    meetings: [
      rateMeeting(11, 2, 1),
      rateMeeting(12, 1, 1),
      rateMeeting(13, 3, 0),
      rateMeeting(14, 4, 0),
    ],
    homeBaseline: [],
    awayBaseline: [],
  };

  it('mostra una metrica percent come percentuale intera con % e lascia una metrica count invariata', () => {
    render(
      <ClassicHeadToHeadView
        model={rateModel}
        homeTeam={{ name: 'Real', logo: null }}
        awayTeam={{ name: 'Villarreal', logo: null }}
      />,
    );

    // percent: proporzione 0.75 diventa "75%", non "0.75" e non "75.00".
    const rateRow = screen.getByTestId('headtohead.average.over_2_5_rate');
    expect(within(rateRow).getByText('75%')).toBeTruthy();

    // count: comportamento invariato con toFixed(decimals). Media gol totali (3+2+3+4)/4 = 3.00.
    const countRow = screen.getByTestId('headtohead.average.goals_total');
    expect(within(countRow).getByText('3.00')).toBeTruthy();
  });
});
