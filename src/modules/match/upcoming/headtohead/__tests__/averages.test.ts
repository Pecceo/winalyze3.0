// File: src/modules/match/upcoming/headtohead/__tests__/averages.test.ts
// Descrizione: Test del calcolo delle medie a confronto.
// Responsabilità: Verificare medie sugli scontri, riferimento di baseline e gestione dei dati assenti.
// Utilizzo: Regressione sulla utility averages.

import type { BaselineMatch, H2HMeeting, HeadToHeadModel } from '../types/domain';
import { computeAverages } from '../utils/averages';

const HOME = 10;
const AWAY = 20;

const meeting = (fixtureId: number, scoreHome: number, scoreAway: number): H2HMeeting => ({
  fixtureId,
  date: '2025-10-04T00:00:00Z',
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

const baseline = (scoreHome: number, scoreAway: number, teamWasHome: boolean): BaselineMatch => ({
  fixtureId: 900,
  date: '2026-05-01T00:00:00Z',
  teamWasHome,
  scoreHome,
  scoreAway,
  htHome: null,
  htAway: null,
  stats: null,
  goals: null,
});

const model = (
  meetings: H2HMeeting[],
  homeBaseline: BaselineMatch[] = [],
  awayBaseline: BaselineMatch[] = [],
): HeadToHeadModel => ({
  orientation: { homeTeamId: HOME, awayTeamId: AWAY },
  meetings,
  homeBaseline,
  awayBaseline,
});

describe('computeAverages()', () => {
  it('calcola la media dei gol totali sugli scontri diretti', () => {
    const rows = computeAverages(model([meeting(1, 3, 1), meeting(2, 1, 1)]), 'classic');
    const total = rows.find((row) => row.id === 'goals_total');
    expect(total?.value).toBeCloseTo(3, 6);
  });

  it('usa la sola baseline di casa per una metrica della squadra di casa', () => {
    const rows = computeAverages(
      model([meeting(1, 3, 1)], [baseline(2, 0, true), baseline(4, 0, true)], []),
      'classic',
    );
    const goalsFor = rows.find((row) => row.id === 'goals_for');
    expect(goalsFor?.baseline).toBeCloseTo(3, 6);
  });

  it('media le due baseline per una metrica di partita', () => {
    const rows = computeAverages(
      model([meeting(1, 3, 1)], [baseline(2, 0, true)], [baseline(0, 4, false)]),
      'classic',
    );
    const total = rows.find((row) => row.id === 'goals_total');
    // casa: 2 gol totali. trasferta: 4 gol totali. media = 3.
    expect(total?.baseline).toBeCloseTo(3, 6);
  });

  it('restituisce baseline nulla quando non ci sono partite di riferimento', () => {
    const rows = computeAverages(model([meeting(1, 3, 1)]), 'classic');
    expect(rows.every((row) => row.baseline === null)).toBe(true);
  });

  it('salta le metriche senza alcun dato disponibile', () => {
    const rows = computeAverages(model([meeting(1, 3, 1)]), 'statistics');
    expect(rows).toHaveLength(0);
  });

  it('emette solo metriche della famiglia richiesta', () => {
    const rows = computeAverages(model([meeting(1, 3, 1), meeting(2, 0, 0)]), 'classic');
    expect(rows.length).toBeGreaterThan(0);
    expect(rows.every((row) => row.family === 'classic')).toBe(true);
  });

  it('non dimezza la baseline di partita quando solo la casa ha riferimenti', () => {
    const rows = computeAverages(model([meeting(1, 3, 1)], [baseline(5, 4, true)], []), 'classic');
    const total = rows.find((row) => row.id === 'goals_total');
    // casa: 5+4=9 gol totali. trasferta: nulla. baseline = 9, NON 4.5
    expect(total?.baseline).toBeCloseTo(9, 6);
  });

  it('non dimezza la baseline di partita quando solo la trasferta ha riferimenti', () => {
    const rows = computeAverages(model([meeting(1, 3, 1)], [], [baseline(7, 8, false)]), 'classic');
    const total = rows.find((row) => row.id === 'goals_total');
    // casa: nulla. trasferta: 7+8=15 gol totali. baseline = 15, NON 7.5
    expect(total?.baseline).toBeCloseTo(15, 6);
  });
});
