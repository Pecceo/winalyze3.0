// File: src/modules/match/upcoming/headtohead/__tests__/MeetingRow.test.tsx
// Descrizione: Test della riga di una sfida nella lista.
// Responsabilità: Verificare orientamento delle squadre, navigazione, esito colorato,
// continuità a parole e le celle statistiche etichettate.
// Utilizzo: Regressione sul componente MeetingRow.

import { fireEvent, render, screen, within } from '@testing-library/react-native';
import React from 'react';

import { MeetingRow } from '../components/MeetingRow';
import type { ConstantFamily } from '../types/constants';
import type { OrientedMeeting } from '../utils/orient';

import { styleOf } from './styleTestUtils';

const mockPush = jest.fn();
jest.mock('expo-router', () => ({ useRouter: () => ({ push: mockPush }) }));

const meeting = (overrides: Partial<OrientedMeeting> = {}): OrientedMeeting => ({
  fixtureId: 1,
  date: '2025-03-22T20:00:00Z',
  leagueName: 'La Liga',
  seasonName: '2025/2026',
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
  shotsFor: 14,
  shotsAgainst: 8,
  shotsOnTargetFor: 5,
  shotsOnTargetAgainst: 2,
  foulsFor: 10,
  foulsAgainst: 12,
  foulsTotal: 22,
  offsidesFor: 2,
  offsidesAgainst: 1,
  savesFor: 3,
  savesAgainst: 4,
  tacklesFor: 18,
  tacklesAgainst: 21,
  yellowCardsFor: 2,
  yellowCardsAgainst: 3,
  cardsTotal: 5,
  redCardsTotal: 0,
  bigChancesFor: 3,
  bigChancesAgainst: 1,
  dangerousAttacksFor: 48,
  dangerousAttacksAgainst: 36,
  goals: null,
  ...overrides,
});

const home = { name: 'Inter', logo: 'https://cdn/inter.png' };
const away = { name: 'Milan', logo: null };

const renderRow = (overrides: Partial<OrientedMeeting> = {}, family: ConstantFamily = 'classic') =>
  render(
    <MeetingRow meeting={meeting(overrides)} family={family} homeTeam={home} awayTeam={away} />,
  );

describe('<MeetingRow />', () => {
  it('mostra i due loghi', () => {
    renderRow();
    expect(screen.getByTestId('headtohead.meeting.logo.left.1').props.source).toEqual({
      uri: 'https://cdn/inter.png',
    });
  });

  // Chi giocava in casa QUELLA sera e' l informazione che la riga deve dare a colpo d occhio.
  it('mette a sinistra la squadra che giocava in casa in quella sfida', () => {
    renderRow({ playedAtUpcomingVenue: false, goalsFor: 1, goalsAgainst: 2 });
    expect(screen.getByTestId('headtohead.meeting.team.left.1')).toHaveTextContent('Milan');
    expect(screen.getByTestId('headtohead.meeting.result.1')).toHaveTextContent('2 - 1');
  });

  it('mette a sinistra la squadra di casa della partita in arrivo quando giocava in casa', () => {
    renderRow({ playedAtUpcomingVenue: true, goalsFor: 2, goalsAgainst: 1 });
    expect(screen.getByTestId('headtohead.meeting.team.left.1')).toHaveTextContent('Inter');
    expect(screen.getByTestId('headtohead.meeting.result.1')).toHaveTextContent('2 - 1');
  });

  it('colora il bordo e il punteggio secondo l esito, dal punto di vista della casa in arrivo', () => {
    renderRow({ goalsFor: 2, goalsAgainst: 1 });
    const win = screen.getByTestId('headtohead.meeting.border.1').props.style;
    screen.unmount();
    renderRow({ goalsFor: 1, goalsAgainst: 2 });
    const loss = screen.getByTestId('headtohead.meeting.border.1').props.style;
    expect(JSON.stringify(win)).not.toBe(JSON.stringify(loss));
  });

  // Il rischio piu' facile da introdurre per errore: derivare l esito da leftGoals/rightGoals
  // invece che da meeting.goalsFor/goalsAgainst. I due test sopra non lo avrebbero mai preso,
  // perche' uno lascia playedAtUpcomingVenue al default e l altro non controlla il colore. Qui
  // lo stesso risultato (vittoria vista dalla casa in arrivo) viene renderizzato una volta con
  // la casa in arrivo fisicamente in casa e una volta in trasferta: l ordine a schermo e il
  // punteggio si scambiano, ma il colore del bordo deve restare identico.
  it('mantiene lo stesso colore desito indipendentemente da chi giocava in casa quella sera', () => {
    renderRow({ playedAtUpcomingVenue: true, goalsFor: 2, goalsAgainst: 1 });
    expect(screen.getByTestId('headtohead.meeting.team.left.1')).toHaveTextContent('Inter');
    expect(screen.getByTestId('headtohead.meeting.result.1')).toHaveTextContent('2 - 1');
    const homeVenueBorder = screen.getByTestId('headtohead.meeting.border.1').props.style;
    screen.unmount();

    renderRow({ playedAtUpcomingVenue: false, goalsFor: 2, goalsAgainst: 1 });
    expect(screen.getByTestId('headtohead.meeting.team.left.1')).toHaveTextContent('Milan');
    expect(screen.getByTestId('headtohead.meeting.result.1')).toHaveTextContent('1 - 2');
    const awayVenueBorder = screen.getByTestId('headtohead.meeting.border.1').props.style;

    expect(JSON.stringify(awayVenueBorder)).toBe(JSON.stringify(homeVenueBorder));
  });

  it('mostra la chip esito con la lettera italiana', () => {
    renderRow({ goalsFor: 1, goalsAgainst: 1 });
    expect(screen.getByTestId('headtohead.meeting.chip.1')).toHaveTextContent('P');
  });

  it('mostra lega e stagione nella riga meta', () => {
    renderRow();
    expect(screen.getByTestId('headtohead.meeting.meta.1')).toHaveTextContent('La Liga', {
      exact: false,
    });
    expect(screen.getByTestId('headtohead.meeting.meta.1')).toHaveTextContent('2025/2026', {
      exact: false,
    });
  });

  it('si riduce alla data quando lega e stagione mancano', () => {
    renderRow({ leagueName: null, seasonName: null });
    expect(screen.getByTestId('headtohead.meeting.meta.1')).toBeTruthy();
    expect(screen.getByTestId('headtohead.meeting.date.1')).toHaveTextContent('2025', {
      exact: false,
    });
  });

  // Era "74%" senza contesto: l utente ha scritto "la percentuale cosa significherebbe?".
  it('spiega a parole la continuita della rosa', () => {
    renderRow({ continuity: 0.74 });
    expect(screen.getByTestId('headtohead.meeting.relevance.1')).toHaveTextContent(
      'ancora in squadra il 74%',
      { exact: false },
    );
  });

  it('omette la riga continuita quando manca il dato', () => {
    renderRow({ continuity: null });
    expect(screen.queryByTestId('headtohead.meeting.relevance.1')).toBeNull();
  });

  it('naviga alla scheda partita al tocco', () => {
    renderRow();
    fireEvent.press(screen.getByTestId('headtohead.meeting.1'));
    expect(mockPush).toHaveBeenCalledWith({
      pathname: '/match',
      params: { id: '1', target: 'events' },
    });
  });

  it('nella famiglia statistiche etichetta i numeri invece di allinearli nudi', () => {
    renderRow(
      {
        cornersFor: 9,
        cornersAgainst: 4,
        shotsOnTargetFor: 5,
        shotsOnTargetAgainst: 3,
        cardsTotal: 6,
      },
      'statistics',
    );
    const stats = screen.getByTestId('headtohead.meeting.stats.1');
    expect(within(stats).getByText('corner')).toBeTruthy();
    expect(within(stats).getByText('9-4')).toBeTruthy();
  });

  it('non mostra le celle statistiche nella famiglia classic', () => {
    renderRow({}, 'classic');
    expect(screen.queryByTestId('headtohead.meeting.stats.1')).toBeNull();
  });

  it('non riempie la riga', () => {
    renderRow();
    const fill = styleOf('headtohead.meeting.1').backgroundColor;
    expect(fill === undefined || fill === 'rgba(0,0,0,0)').toBe(true);
  });
});
