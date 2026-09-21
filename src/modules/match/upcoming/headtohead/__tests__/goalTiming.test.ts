// File: src/modules/match/upcoming/headtohead/__tests__/goalTiming.test.ts
// Descrizione: Test del blocco "quando si sblocca".
// Responsabilità: Verificare primo gol, chi sblocca, 0-0 all intervallo, fasce e copertura.
// Utilizzo: Regressione sulla utility goalTiming.

import type { H2HGoal, H2HMeeting, HeadToHeadModel } from '../types/domain';
import { computeGoalTiming } from '../utils/goalTiming';

const HOME = 10;
const AWAY = 20;

const meeting = (
  fixtureId: number,
  goals: H2HGoal[] | null,
  htHome: number | null = 0,
  htAway: number | null = 0,
): H2HMeeting => ({
  fixtureId,
  date: '2025-10-04T00:00:00Z',
  leagueId: 564,
  leagueName: 'La Liga',
  seasonName: '2025/2026',
  homeTeamId: HOME,
  awayTeamId: AWAY,
  scoreHome: 0,
  scoreAway: 0,
  htHome,
  htAway,
  stats: null,
  goals,
  continuity: null,
});

const model = (meetings: H2HMeeting[]): HeadToHeadModel => ({
  orientation: { homeTeamId: HOME, awayTeamId: AWAY },
  meetings,
  homeBaseline: [],
  awayBaseline: [],
});

describe('computeGoalTiming()', () => {
  it('dichiara la copertura degli eventi gol', () => {
    const result = computeGoalTiming(
      model([
        meeting(1, [{ minute: 20, teamId: HOME, penalty: false }]),
        meeting(2, null),
        meeting(3, []),
      ]),
    );
    expect(result.total).toBe(3);
    expect(result.covered).toBe(2);
  });

  it('calcola il minuto medio del primo gol', () => {
    const result = computeGoalTiming(
      model([
        meeting(1, [
          { minute: 47, teamId: HOME, penalty: false },
          { minute: 80, teamId: AWAY, penalty: false },
        ]),
        meeting(2, [{ minute: 7, teamId: AWAY, penalty: false }]),
      ]),
    );
    expect(result.firstGoalMinute).toBe(27);
  });

  it('conta chi sblocca, orientato sulla partita in arrivo', () => {
    const result = computeGoalTiming(
      model([
        meeting(1, [{ minute: 10, teamId: HOME, penalty: false }]),
        meeting(2, [{ minute: 12, teamId: HOME, penalty: false }]),
        meeting(3, [{ minute: 30, teamId: AWAY, penalty: false }]),
      ]),
    );
    expect(result.openedByHome).toBe(2);
    expect(result.openedByAway).toBe(1);
  });

  it('conta gli 0-0 all intervallo solo sulle sfide col parziale', () => {
    const result = computeGoalTiming(
      model([meeting(1, [], 0, 0), meeting(2, [], 1, 0), meeting(3, [], null, null)]),
    );
    expect(result.goallessHalfTime).toBe(1);
    expect(result.goallessHalfTimeSample).toBe(2);
  });

  it('distribuisce i gol nelle sei fasce da quindici minuti', () => {
    const result = computeGoalTiming(
      model([
        meeting(1, [
          { minute: 7, teamId: HOME, penalty: false },
          { minute: 30, teamId: HOME, penalty: false },
          { minute: 47, teamId: AWAY, penalty: false },
          { minute: 90, teamId: HOME, penalty: false },
        ]),
      ]),
    );
    expect(result.bands.map((band) => band.goals)).toEqual([1, 1, 0, 1, 0, 1]);
    expect(result.bands[0]?.share).toBeCloseTo(0.25, 6);
  });

  it('assegna i recuperi oltre il 90 all ultima fascia', () => {
    const result = computeGoalTiming(
      model([meeting(1, [{ minute: 96, teamId: HOME, penalty: false }])]),
    );
    expect(result.bands[5]?.goals).toBe(1);
  });

  it('separa primo e secondo tempo sul minuto 45', () => {
    const result = computeGoalTiming(
      model([
        meeting(1, [
          { minute: 45, teamId: HOME, penalty: false },
          { minute: 46, teamId: HOME, penalty: false },
        ]),
      ]),
    );
    expect(result.firstHalfGoals).toBe(1);
    expect(result.secondHalfGoals).toBe(1);
  });

  it('restituisce null sul primo gol senza sfide coperte', () => {
    const result = computeGoalTiming(model([meeting(1, null)]));
    expect(result.firstGoalMinute).toBeNull();
    expect(result.covered).toBe(0);
  });
});

// Copertura oltre il brief: distingue esplicitamente i percorsi che il brief lascia impliciti
// (null vs [], indipendenza dei due denominatori, confini di fascia, ordine cronologico) cosi'
// che una regressione su uno di questi punti fallisca qui invece di passare inosservata.
describe('computeGoalTiming() — casi limite di copertura, fasce e apertura', () => {
  it('una sfida con goals: [] conta come coperta ma non contribuisce a fasce o apertura', () => {
    const result = computeGoalTiming(model([meeting(1, [])]));
    expect(result.total).toBe(1);
    expect(result.covered).toBe(1);
    expect(result.openedByHome).toBe(0);
    expect(result.openedByAway).toBe(0);
    expect(result.firstGoalMinute).toBeNull();
    expect(result.bands.every((band) => band.goals === 0)).toBe(true);
  });

  it.each([
    [15, 0],
    [16, 1],
    [30, 1],
    [31, 2],
    [45, 2],
    [46, 3],
    [60, 3],
    [61, 4],
    [75, 4],
    [76, 5],
    [90, 5],
    [96, 5],
  ])('assegna un gol al minuto %i alla fascia di indice %i, nessun altra', (minute, bandIndex) => {
    const result = computeGoalTiming(
      model([meeting(1, [{ minute, teamId: HOME, penalty: false }])]),
    );
    result.bands.forEach((band, index) => {
      expect(band.goals).toBe(index === bandIndex ? 1 : 0);
    });
  });

  it('individua il minuto piu presto come apertura anche se l array non e in ordine cronologico', () => {
    const result = computeGoalTiming(
      model([
        meeting(1, [
          { minute: 80, teamId: AWAY, penalty: false },
          { minute: 10, teamId: HOME, penalty: false },
          { minute: 45, teamId: AWAY, penalty: false },
        ]),
      ]),
    );
    expect(result.firstGoalMinute).toBe(10);
    expect(result.openedByHome).toBe(1);
    expect(result.openedByAway).toBe(0);
  });

  it('il campione dello 0-0 all intervallo e indipendente dalla copertura dei gol', () => {
    const result = computeGoalTiming(
      model([
        // Non coperta (goals: null) ma con parziale noto e a reti bianche: deve comunque
        // contare nel campione e nello 0-0, pur non contando in `covered`.
        meeting(1, null, 0, 0),
        // Coperta (ha un gol) ma con parziale sconosciuto: non deve contare nel campione.
        meeting(2, [{ minute: 10, teamId: HOME, penalty: false }], null, null),
      ]),
    );
    expect(result.covered).toBe(1);
    expect(result.goallessHalfTimeSample).toBe(1);
    expect(result.goallessHalfTime).toBe(1);
  });

  it('il primo gol resta null quando le sfide coperte non hanno alcun gol, non diventa zero', () => {
    const result = computeGoalTiming(model([meeting(1, []), meeting(2, [])]));
    expect(result.covered).toBe(2);
    expect(result.firstGoalMinute).toBeNull();
  });

  it('la quota per fascia somma a 1 con almeno un gol, e resta 0 ovunque senza gol', () => {
    const withGoals = computeGoalTiming(
      model([
        meeting(1, [
          { minute: 10, teamId: HOME, penalty: false },
          { minute: 50, teamId: AWAY, penalty: false },
          { minute: 85, teamId: HOME, penalty: false },
        ]),
      ]),
    );
    const shareSum = withGoals.bands.reduce((total, band) => total + band.share, 0);
    expect(shareSum).toBeCloseTo(1, 6);

    const withoutGoals = computeGoalTiming(model([meeting(1, [])]));
    expect(withoutGoals.bands.every((band) => band.share === 0)).toBe(true);
  });
});
