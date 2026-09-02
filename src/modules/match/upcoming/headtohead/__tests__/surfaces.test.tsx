// File: src/modules/match/upcoming/headtohead/__tests__/surfaces.test.tsx
// Descrizione: Guardia sulla regola delle superfici trasparenti.
// Responsabilità: Nessun contenitore di card del testa a testa deve avere un riempimento.
// Utilizzo: Regressione su D1, la richiesta piu' esplicita dell'utente sul ridisegno.

import { render, screen } from '@testing-library/react-native';
import React from 'react';
import { View } from 'react-native';

import type { BaselineMatch, H2HMeeting, H2HMeetingStats, HeadToHeadModel } from '../types/domain';
import { ClassicHeadToHeadView } from '../views/ClassicHeadToHeadView';
import { StatisticsHeadToHeadView } from '../views/StatisticsHeadToHeadView';

import { flat, styleOf } from './styleTestUtils';

const SvgMock = (props: React.ComponentProps<typeof View>) => <View {...props} />;
jest.mock('react-native-svg', () => ({ __esModule: true, default: SvgMock, Circle: SvgMock }));

const HOME = 10;
const AWAY = 20;

const fillOf = (testID: string): unknown => styleOf(testID).backgroundColor;

const isTransparent = (fill: unknown): boolean => fill === undefined || fill === 'rgba(0,0,0,0)';

// Statistiche presenti su ogni sfida: senza queste tutte le medie della famiglia statistiche
// risultano non calcolabili (nessun valore numerico), headtohead.averages.table non
// renderizza affatto nella terza describe, e il test fallirebbe con "unable to find" invece
// di verificare davvero un riempimento.
const STATS: H2HMeetingStats = {
  possessionHome: 55,
  possessionAway: 45,
  cornersHome: 6,
  cornersAway: 4,
  shotsHome: 14,
  shotsAway: 9,
  shotsOnTargetHome: 5,
  shotsOnTargetAway: 3,
  foulsHome: 10,
  foulsAway: 12,
  offsidesHome: 2,
  offsidesAway: 1,
  savesHome: 3,
  savesAway: 4,
  tacklesHome: 16,
  tacklesAway: 19,
  yellowCardsHome: 2,
  yellowCardsAway: 1,
  redCardsHome: 0,
  redCardsAway: 0,
  bigChancesHome: 2,
  bigChancesAway: 1,
  dangerousAttacksHome: 40,
  dangerousAttacksAway: 35,
};

const meeting = (fixtureId: number): H2HMeeting => ({
  fixtureId,
  date: `2025-0${fixtureId}-04T12:00:00Z`,
  leagueId: 564,
  leagueName: 'La Liga',
  seasonName: '2025/2026',
  homeTeamId: HOME,
  awayTeamId: AWAY,
  scoreHome: 2,
  scoreAway: 1,
  htHome: 1,
  htAway: 0,
  stats: STATS,
  goals: [{ minute: 30, teamId: HOME, penalty: false }],
  continuity: 0.8,
});

// La squadra di riferimento perde 0-1 nelle sue ultime partite, sia in casa che in
// trasferta: un tasso di base costantemente basso per home_win, over_1_5, btts e simili,
// cosi' lo scarto rispetto alle quattro sfide dirette (sempre 2-1, sempre sopra soglia)
// supera la soglia di ammissione e headtohead.constants.rows ha righe oltre all'apertura.
const baselineLoss = (fixtureId: number, teamWasHome: boolean): BaselineMatch => ({
  fixtureId,
  date: '2024-06-01T00:00:00Z',
  teamWasHome,
  scoreHome: teamWasHome ? 0 : 1,
  scoreAway: teamWasHome ? 1 : 0,
  htHome: 0,
  htAway: 0,
  stats: null,
  goals: null,
});

const homeBaseline = [101, 102, 103, 104, 105].map((fixtureId) => baselineLoss(fixtureId, true));
const awayBaseline = [201, 202, 203, 204, 205].map((fixtureId) => baselineLoss(fixtureId, false));

const model: HeadToHeadModel = {
  orientation: { homeTeamId: HOME, awayTeamId: AWAY },
  meetings: [meeting(1), meeting(2), meeting(3), meeting(4)],
  homeBaseline,
  awayBaseline,
};

const props = {
  model,
  homeTeam: { name: 'Real', logo: 'https://cdn/real.png' },
  awayTeam: { name: 'Villarreal', logo: null },
  rivalry: { status: 'listed' as const, lastUpdated: '2026-08-10T15:58:15Z' },
};

/** Ogni contenitore di card o tabella del testa a testa. */
const CONTAINERS = [
  'headtohead.header',
  'headtohead.averages.table',
  'headtohead.constants.rows',
  'headtohead.timing',
  'headtohead.scorelines',
  'headtohead.meeting.1',
  'headtohead.rivalry',
];

describe('superfici del testa a testa', () => {
  it.each(CONTAINERS)('%s non ha riempimento', (testID) => {
    render(<ClassicHeadToHeadView {...props} />);
    expect(isTransparent(fillOf(testID))).toBe(true);
  });

  it('la card di apertura delle costanti non ha riempimento', () => {
    render(<ClassicHeadToHeadView {...props} />);
    const hero = screen.queryAllByTestId(/^headtohead\.constant\.[a-z_0-9]+$/);
    // Senza questa asserzione il ciclo sotto non girerebbe mai e il test passerebbe
    // senza verificare niente. La fixture DEVE ammettere almeno una costante.
    expect(hero.length).toBeGreaterThan(0);
    for (const node of hero) {
      expect(isTransparent(Object.assign({}, ...flat(node.props.style)).backgroundColor)).toBe(
        true,
      );
    }
  });

  it('vale anche nella famiglia statistiche', () => {
    render(<StatisticsHeadToHeadView {...props} />);
    for (const testID of [
      'headtohead.header',
      'headtohead.averages.table',
      'headtohead.meeting.1',
    ]) {
      expect(isTransparent(fillOf(testID))).toBe(true);
    }
  });
});
