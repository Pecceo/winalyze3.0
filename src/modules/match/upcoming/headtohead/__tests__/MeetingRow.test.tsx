// File: src/modules/match/upcoming/headtohead/__tests__/MeetingRow.test.tsx
// Descrizione: Test della riga di una sfida nella lista.
// Responsabilità: Verificare i valori per famiglia classic e statistics e il trattino sui dati mancanti.
// Utilizzo: Regressione sul componente MeetingRow.

import { render, screen } from '@testing-library/react-native';
import React from 'react';

import { MeetingRow } from '../components/MeetingRow';
import type { OrientedMeeting } from '../utils/orient';

const baseMeeting: OrientedMeeting = {
  fixtureId: 501,
  date: '2024-05-01T20:00:00Z',
  leagueName: 'LaLiga',
  seasonName: '2023/24',
  playedAtUpcomingVenue: true,
  continuity: 0.634,
  goalsFor: 2,
  goalsAgainst: 1,
  goalsTotal: 3,
  htFor: 1,
  htAgainst: 0,
  htGoalsTotal: 1,
  possessionFor: 55,
  possessionAgainst: 45,
  cornersFor: 6,
  cornersAgainst: 3,
  cornersTotal: 9,
  shotsOnTargetFor: 5,
  shotsOnTargetAgainst: 2,
  foulsFor: 10,
  foulsAgainst: 12,
  foulsTotal: 22,
  yellowCardsFor: 2,
  yellowCardsAgainst: 3,
  cardsTotal: 5,
  redCardsTotal: 0,
  bigChancesFor: 3,
  bigChancesAgainst: 1,
  dangerousAttacksFor: 48,
  dangerousAttacksAgainst: 36,
  goals: null,
};

describe('<MeetingRow />', () => {
  it('mostra gol e risultato al riposo per la famiglia classic', () => {
    render(<MeetingRow meeting={baseMeeting} family="classic" />);
    expect(screen.getByTestId('headtohead.meeting.501')).toBeTruthy();
    expect(screen.getByText('2-1 (1-0)')).toBeTruthy();
  });

  it('omette il risultato al riposo quando manca, per la famiglia classic', () => {
    render(
      <MeetingRow meeting={{ ...baseMeeting, htFor: null, htAgainst: null }} family="classic" />,
    );
    expect(screen.getByText('2-1')).toBeTruthy();
    expect(screen.queryByText(/null/i)).toBeNull();
  });

  it('mostra angoli, tiri in porta e cartellini per la famiglia statistics', () => {
    render(<MeetingRow meeting={baseMeeting} family="statistics" />);
    expect(screen.getByText('6-3 5-2 · 5')).toBeTruthy();
  });

  it('mostra un trattino invece di "null" quando una statistica manca', () => {
    const meeting: OrientedMeeting = {
      ...baseMeeting,
      cornersFor: null,
      cornersAgainst: null,
      shotsOnTargetFor: null,
      shotsOnTargetAgainst: null,
      cardsTotal: null,
    };
    render(<MeetingRow meeting={meeting} family="statistics" />);
    expect(screen.getByText('—-— —-— · —')).toBeTruthy();
    expect(screen.queryByText(/null/i)).toBeNull();
  });

  it('mostra la rilevanza arrotondata quando la continuità è disponibile', () => {
    render(<MeetingRow meeting={baseMeeting} family="classic" />);
    expect(screen.getByTestId('headtohead.meeting.relevance.501')).toBeTruthy();
    expect(screen.getByText('63%')).toBeTruthy();
  });

  it('omette la rilevanza quando la continuità non è disponibile', () => {
    render(<MeetingRow meeting={{ ...baseMeeting, continuity: null }} family="classic" />);
    expect(screen.queryByTestId('headtohead.meeting.relevance.501')).toBeNull();
  });
});
