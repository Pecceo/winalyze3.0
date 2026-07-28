// File: src/modules/match/upcoming/headtohead/__tests__/predicates.test.ts
// Descrizione: Test del registro dei predicati binari.
// Responsabilita: Verificare valutazione, propagazione dei null e coerenza degli evaluator baseline.
// Utilizzo: Regressione sul registro predicates.

import type { OrientedStatline } from '../types/constants';
import { PREDICATES, predicatesFor } from '../utils/predicates';

const line = (over: Partial<OrientedStatline> = {}): OrientedStatline => ({
  goalsFor: 0,
  goalsAgainst: 0,
  goalsTotal: 0,
  htFor: 0,
  htAgainst: 0,
  htGoalsTotal: 0,
  possessionFor: null,
  possessionAgainst: null,
  cornersFor: null,
  cornersAgainst: null,
  cornersTotal: null,
  shotsOnTargetFor: null,
  shotsOnTargetAgainst: null,
  foulsFor: null,
  foulsAgainst: null,
  foulsTotal: null,
  yellowCardsFor: null,
  yellowCardsAgainst: null,
  cardsTotal: null,
  redCardsTotal: null,
  bigChancesFor: null,
  bigChancesAgainst: null,
  goals: null,
  ...over,
});

const byId = (id: string) => {
  const predicate = PREDICATES.find((candidate) => candidate.id === id);
  if (!predicate) throw new Error(`predicato mancante: ${id}`);
  return predicate;
};

describe('registro predicati', () => {
  it('ha identificatori unici', () => {
    const ids = PREDICATES.map((predicate) => predicate.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('fornisce gli evaluator richiesti dal proprio scope', () => {
    for (const predicate of PREDICATES) {
      if (predicate.baselineScope === 'home' || predicate.baselineScope === 'match') {
        expect(typeof predicate.onHomeBaseline).toBe('function');
      }
      if (predicate.baselineScope === 'away' || predicate.baselineScope === 'match') {
        expect(typeof predicate.onAwayBaseline).toBe('function');
      }
    }
  });

  it('separa le due famiglie senza sovrapposizioni', () => {
    const classic = predicatesFor('classic');
    const statistics = predicatesFor('statistics');
    expect(classic.length).toBeGreaterThanOrEqual(14);
    expect(statistics.length).toBeGreaterThanOrEqual(10);
    expect(classic.some((p) => statistics.includes(p))).toBe(false);
  });
});

describe('predicati classici', () => {
  it('valuta over 2.5 sui gol totali', () => {
    const predicate = byId('over_2_5');
    expect(predicate.onMeeting(line({ goalsTotal: 3 }))).toBe(true);
    expect(predicate.onMeeting(line({ goalsTotal: 2 }))).toBe(false);
  });

  it('valuta gol/gol', () => {
    const predicate = byId('btts');
    expect(predicate.onMeeting(line({ goalsFor: 1, goalsAgainst: 2 }))).toBe(true);
    expect(predicate.onMeeting(line({ goalsFor: 3, goalsAgainst: 0 }))).toBe(false);
  });

  it('inverte home_win sulla baseline della squadra ospite', () => {
    const predicate = byId('home_win');
    expect(predicate.onHomeBaseline?.(line({ goalsFor: 2, goalsAgainst: 1 }))).toBe(true);
    expect(predicate.onAwayBaseline?.(line({ goalsFor: 1, goalsAgainst: 2 }))).toBe(true);
    expect(predicate.onAwayBaseline?.(line({ goalsFor: 2, goalsAgainst: 1 }))).toBe(false);
  });

  it('restituisce null sul primo tempo quando manca il parziale', () => {
    const predicate = byId('ht_goalless');
    expect(predicate.onMeeting(line({ htGoalsTotal: null }))).toBeNull();
    expect(predicate.onMeeting(line({ htGoalsTotal: 0 }))).toBe(true);
  });
});

describe('predicati statistici', () => {
  it('restituisce null quando la statistica manca', () => {
    const predicate = byId('corners_over_8_5');
    expect(predicate.onMeeting(line({ cornersTotal: null }))).toBeNull();
    expect(predicate.onMeeting(line({ cornersTotal: 9 }))).toBe(true);
    expect(predicate.onMeeting(line({ cornersTotal: 8 }))).toBe(false);
  });

  it('rileva il rigore realizzato dagli eventi gol', () => {
    const predicate = byId('penalty_scored');
    expect(predicate.onMeeting(line({ goals: null }))).toBeNull();
    expect(
      predicate.onMeeting(line({ goals: [{ minute: 20, isFor: true, penalty: false }] })),
    ).toBe(false);
    expect(predicate.onMeeting(line({ goals: [{ minute: 20, isFor: true, penalty: true }] }))).toBe(
      true,
    );
  });
});
