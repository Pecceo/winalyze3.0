// File: src/modules/match/upcoming/headtohead/__tests__/averages.test.ts
// Descrizione: Test del calcolo delle medie a confronto.
// Responsabilità: Verificare medie sugli scontri, riferimento di baseline e gestione dei dati assenti.
// Utilizzo: Regressione sulla utility averages.

import type { BaselineMatch, H2HMeeting, H2HMeetingStats, HeadToHeadModel } from '../types/domain';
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

  it('emette la metrica attacchi pericolosi per la famiglia statistics ma non per classic', () => {
    // Valori distinti e non nulli: uno scambio casa/trasferta nella lettura sarebbe comunque
    // visibile, anche se qui verifichiamo solo la presenza/assenza della metrica per famiglia.
    const stats: H2HMeetingStats = {
      possessionHome: null,
      possessionAway: null,
      cornersHome: null,
      cornersAway: null,
      shotsHome: null,
      shotsAway: null,
      shotsOnTargetHome: null,
      shotsOnTargetAway: null,
      foulsHome: null,
      foulsAway: null,
      offsidesHome: null,
      offsidesAway: null,
      savesHome: null,
      savesAway: null,
      tacklesHome: null,
      tacklesAway: null,
      yellowCardsHome: null,
      yellowCardsAway: null,
      redCardsHome: null,
      redCardsAway: null,
      bigChancesHome: null,
      bigChancesAway: null,
      dangerousAttacksHome: 55,
      dangerousAttacksAway: 41,
    };
    const withStats: H2HMeeting = { ...meeting(1, 2, 1), stats };

    const statistics = computeAverages(model([withStats]), 'statistics');
    const dangerousAttacks = statistics.find((row) => row.id === 'dangerous_attacks_for');
    expect(dangerousAttacks).toBeDefined();
    expect(dangerousAttacks?.unit).toBe('count');

    const classic = computeAverages(model([withStats]), 'classic');
    expect(classic.find((row) => row.id === 'dangerous_attacks_for')).toBeUndefined();
  });

  it('calcola le metriche statistiche estese rispettando l orientamento home/away', () => {
    const stats: H2HMeetingStats = {
      possessionHome: null,
      possessionAway: null,
      cornersHome: null,
      cornersAway: null,
      shotsHome: 16,
      shotsAway: 9,
      shotsOnTargetHome: null,
      shotsOnTargetAway: null,
      foulsHome: 0,
      foulsAway: 12,
      offsidesHome: 3,
      offsidesAway: 1,
      savesHome: 2,
      savesAway: 7,
      tacklesHome: 18,
      tacklesAway: 24,
      yellowCardsHome: null,
      yellowCardsAway: null,
      redCardsHome: null,
      redCardsAway: null,
      bigChancesHome: null,
      bigChancesAway: null,
      dangerousAttacksHome: null,
      dangerousAttacksAway: null,
    };
    const awayMeeting: H2HMeeting = {
      ...meeting(1, 1, 2),
      homeTeamId: AWAY,
      awayTeamId: HOME,
      stats,
    };

    const rows = computeAverages(model([awayMeeting]), 'statistics');
    expect(rows.find((row) => row.id === 'shots_for')?.value).toBe(9);
    expect(rows.find((row) => row.id === 'shots_against')?.value).toBe(16);
    expect(rows.find((row) => row.id === 'offsides_for')?.value).toBe(1);
    expect(rows.find((row) => row.id === 'saves_for')?.value).toBe(7);
    expect(rows.find((row) => row.id === 'tackles_against')?.value).toBe(18);
    // Zero è un dato valido: la metrica resta visibile e non diventa "non disponibile".
    expect(rows.find((row) => row.id === 'fouls_total')?.value).toBe(12);
  });

  it('calcola la proporzione giusta per le metriche a tasso over 2.5 e gol/gol', () => {
    const meetings = [
      meeting(1, 2, 1), // totale 3: over 2.5 sì; 2 e 1 sono entrambi > 0: gol/gol sì
      meeting(2, 1, 1), // totale 2: over 2.5 no; 1 e 1 sono entrambi > 0: gol/gol sì
      meeting(3, 3, 0), // totale 3: over 2.5 sì; 0 non è > 0: gol/gol no
      meeting(4, 4, 0), // totale 4: over 2.5 sì; 0 non è > 0: gol/gol no
    ];
    const rows = computeAverages(model(meetings), 'classic');

    const over25 = rows.find((row) => row.id === 'over_2_5_rate');
    const btts = rows.find((row) => row.id === 'btts_rate');

    // 3 sfide su 4 sono over 2.5 (0.75), 2 su 4 sono gol/gol (0.5): valori diversi apposta, così
    // uno scambio fra le due letture produrrebbe un numero diverso da quello atteso per l'altra
    // metrica invece di passare per coincidenza.
    expect(over25?.value).toBeCloseTo(0.75, 6);
    expect(btts?.value).toBeCloseTo(0.5, 6);
    expect(over25?.unit).toBe('percent');
    expect(btts?.unit).toBe('percent');
  });

  it('media le due basi per le metriche a tasso, coerente con baselineScope match', () => {
    const homeBaseline = [baseline(3, 1, true), baseline(1, 0, true)]; // totali 4,1 -> 1/2 over 2.5 = 0.5
    const awayBaseline = [
      baseline(2, 1, false),
      baseline(3, 0, false),
      baseline(2, 2, false),
      baseline(1, 0, false),
    ]; // totali 3,3,4,1 -> 3/4 over 2.5 = 0.75
    const rows = computeAverages(model([meeting(1, 2, 1)], homeBaseline, awayBaseline), 'classic');
    const over25 = rows.find((row) => row.id === 'over_2_5_rate');
    // media fra 0.5 (casa) e 0.75 (trasferta) = 0.625: né l'una né l'altra presa da sola.
    expect(over25?.baseline).toBeCloseTo(0.625, 6);
  });
});
