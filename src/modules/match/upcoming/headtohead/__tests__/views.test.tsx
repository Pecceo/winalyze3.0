// File: src/modules/match/upcoming/headtohead/__tests__/views.test.tsx
// Descrizione: Test di composizione delle due viste per famiglia di mercato.
// Responsabilità: Verificare quali blocchi compaiono e che il filtro campo restringa le sfide.
// Utilizzo: Regressione sulle views classic e statistics.

import { fireEvent, render, screen } from '@testing-library/react-native';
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

const props = { model, homeTeamName: 'Real', awayTeamName: 'Villarreal' };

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
});

describe('<StatisticsHeadToHeadView />', () => {
  it('non mostra il blocco quando si sblocca', () => {
    render(<StatisticsHeadToHeadView {...props} />);
    expect(screen.getByTestId('headtohead.header')).toBeTruthy();
    expect(screen.getByTestId('headtohead.meetings')).toBeTruthy();
    expect(screen.queryByTestId('headtohead.timing')).toBeNull();
  });
});
