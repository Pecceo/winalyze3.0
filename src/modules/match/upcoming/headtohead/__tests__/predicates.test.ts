// File: src/modules/match/upcoming/headtohead/__tests__/predicates.test.ts
// Descrizione: Test del registro dei predicati binari.
// Responsabilità: Verificare valutazione, propagazione dei null e coerenza degli evaluator baseline.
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
  shotsFor: null,
  shotsAgainst: null,
  shotsOnTargetFor: null,
  shotsOnTargetAgainst: null,
  foulsFor: null,
  foulsAgainst: null,
  foulsTotal: null,
  offsidesFor: null,
  offsidesAgainst: null,
  savesFor: null,
  savesAgainst: null,
  tacklesFor: null,
  tacklesAgainst: null,
  yellowCardsFor: null,
  yellowCardsAgainst: null,
  cardsTotal: null,
  redCardsTotal: null,
  bigChancesFor: null,
  bigChancesAgainst: null,
  dangerousAttacksFor: null,
  dangerousAttacksAgainst: null,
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
    expect(statistics.length).toBeGreaterThanOrEqual(9);
    expect(classic.some((p) => statistics.includes(p))).toBe(false);
  });
});

describe('predicati classici', () => {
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

  it('inverte away_win sulla baseline della squadra ospite', () => {
    // Stessa struttura del test di home_win sopra, con i ruoli casa/trasferta scambiati:
    // onHomeBaseline vede la squadra di casa perdere in casa propria come segnale di away_win,
    // onAwayBaseline vede la squadra ospite vincere in trasferta propria come segnale di away_win.
    const predicate = byId('away_win');
    expect(predicate.onHomeBaseline?.(line({ goalsFor: 1, goalsAgainst: 2 }))).toBe(true);
    expect(predicate.onAwayBaseline?.(line({ goalsFor: 2, goalsAgainst: 1 }))).toBe(true);
    expect(predicate.onAwayBaseline?.(line({ goalsFor: 1, goalsAgainst: 2 }))).toBe(false);
  });

  it('home_win e away_win sono false sul pareggio', () => {
    // Un pareggio non è una vittoria, né per casa né per ospiti. Un > che diventa >= passerebbe
    // per vittorie ma fallirebbe qui sul pareggio (1-1).
    const homeWin = byId('home_win');
    expect(homeWin.onMeeting(line({ goalsFor: 1, goalsAgainst: 1 }))).toBe(false);
    expect(homeWin.onHomeBaseline?.(line({ goalsFor: 1, goalsAgainst: 1 }))).toBe(false);
    expect(homeWin.onAwayBaseline?.(line({ goalsFor: 1, goalsAgainst: 1 }))).toBe(false);

    const awayWin = byId('away_win');
    expect(awayWin.onMeeting(line({ goalsFor: 1, goalsAgainst: 1 }))).toBe(false);
    expect(awayWin.onHomeBaseline?.(line({ goalsFor: 1, goalsAgainst: 1 }))).toBe(false);
    expect(awayWin.onAwayBaseline?.(line({ goalsFor: 1, goalsAgainst: 1 }))).toBe(false);
  });

  it('inverte home_unbeaten sulla baseline della squadra ospite', () => {
    // Sulla stessa statline (2-1, nessun pareggio) le due baseline devono dare risposte opposte:
    // per onHomeBaseline la squadra di riferimento (di casa) non perde, per onAwayBaseline la
    // squadra di riferimento (ospite) non deve perdere perché "per" superi "contro".
    const predicate = byId('home_unbeaten');
    expect(predicate.onHomeBaseline?.(line({ goalsFor: 2, goalsAgainst: 1 }))).toBe(true);
    expect(predicate.onAwayBaseline?.(line({ goalsFor: 2, goalsAgainst: 1 }))).toBe(false);
    expect(predicate.onAwayBaseline?.(line({ goalsFor: 1, goalsAgainst: 2 }))).toBe(true);
  });

  it('home_unbeaten è true sul pareggio in tutte le baseline', () => {
    // Un pareggio è "unbeaten" — non si perde, non si vince. Il >= è essenziale qui perché
    // un > fallirebbe su un pareggio (1-1). Idem per il <= su onAwayBaseline.
    const predicate = byId('home_unbeaten');
    expect(predicate.onMeeting(line({ goalsFor: 1, goalsAgainst: 1 }))).toBe(true);
    expect(predicate.onHomeBaseline?.(line({ goalsFor: 1, goalsAgainst: 1 }))).toBe(true);
    expect(predicate.onAwayBaseline?.(line({ goalsFor: 1, goalsAgainst: 1 }))).toBe(true);
  });

  it('margin_2plus valuta il vantaggio nel senso opposto (del difensore)', () => {
    // margin_2plus usa Math.abs(): è essenziale qui perché riconosca il vantaggio della
    // squadra che "è contro" (goalsAgainst > goalsFor). Un remove di Math.abs fallirebbe su 1-3.
    const predicate = byId('margin_2plus');
    expect(predicate.onMeeting(line({ goalsFor: 1, goalsAgainst: 3 }))).toBe(true);
    expect(predicate.onMeeting(line({ goalsFor: 1, goalsAgainst: 2 }))).toBe(false);
  });
});

describe('predicati statistici', () => {});

describe('predicati con baseline a specchio (onMeeting e onAwayBaseline leggono campi opposti)', () => {
  // onMeeting valuta una sfida diretta orientata sulla squadra che giocherà in casa nella
  // partita in arrivo: per un predicato di scope 'away', "for" in quella sfida è già la
  // squadra di casa, quindi onMeeting deve leggere il campo "against" per parlare della
  // squadra ospite. onAwayBaseline invece valuta le partite in trasferta della squadra
  // ospite orientate su se stessa, dove "for" è di nuovo lei: legge quindi il campo opposto.
  it('away_scores_2plus: onMeeting legge i gol subiti, onAwayBaseline legge i gol segnati', () => {
    const predicate = byId('away_scores_2plus');
    expect(predicate.onMeeting(line({ goalsFor: 0, goalsAgainst: 2 }))).toBe(true);
    expect(predicate.onAwayBaseline?.(line({ goalsFor: 0, goalsAgainst: 2 }))).toBe(false);
    expect(predicate.onAwayBaseline?.(line({ goalsFor: 2, goalsAgainst: 0 }))).toBe(true);
  });

  it('away_sot_3plus: onMeeting legge i tiri in porta subiti, onAwayBaseline legge quelli segnati', () => {
    const predicate = byId('away_sot_3plus');
    expect(predicate.onMeeting(line({ shotsOnTargetFor: 0, shotsOnTargetAgainst: 3 }))).toBe(true);
    expect(predicate.onAwayBaseline?.(line({ shotsOnTargetFor: 0, shotsOnTargetAgainst: 3 }))).toBe(
      false,
    );
    expect(predicate.onAwayBaseline?.(line({ shotsOnTargetFor: 3, shotsOnTargetAgainst: 0 }))).toBe(
      true,
    );
  });

  it('away_clean_sheet: la coppia è invertita rispetto alle due precedenti — onMeeting legge i gol segnati, onAwayBaseline legge quelli subiti', () => {
    const predicate = byId('away_clean_sheet');
    expect(predicate.onMeeting(line({ goalsFor: 0, goalsAgainst: 3 }))).toBe(true);
    expect(predicate.onAwayBaseline?.(line({ goalsFor: 0, goalsAgainst: 3 }))).toBe(false);
    expect(predicate.onAwayBaseline?.(line({ goalsFor: 3, goalsAgainst: 0 }))).toBe(true);
  });
});

describe('copertura esaustiva dei 23 predicati su onMeeting', () => {
  type PredicateCase = {
    id: string;
    /** Statline che deve far valutare true a onMeeting. */
    trueLine: Partial<OrientedStatline>;
    /** Statline che deve far valutare false a onMeeting. */
    falseLine: Partial<OrientedStatline>;
    /**
     * Statline che deve far valutare null a onMeeting. Assente per i predicati che leggono
     * goalsFor/goalsAgainst/goalsTotal: sono number non nullable nel tipo, perché una partita
     * già conclusa ha sempre un risultato finale.
     */
    nullLine?: Partial<OrientedStatline>;
  };

  // Un caso per ciascuno dei 23 predicati in PREDICATES, nello stesso ordine del registro
  // (classic poi statistics). Il test "non dimentica nessun predicato" sotto confronta gli id
  // qui presenti con PREDICATES.map(p => p.id): un ventiquattresimo predicato senza un caso qui
  // fa fallire quel test, non silenziosamente passare inosservato.
  const PREDICATE_CASES: PredicateCase[] = [
    // --- classic ---
    {
      id: 'home_win',
      trueLine: { goalsFor: 2, goalsAgainst: 1 },
      falseLine: { goalsFor: 1, goalsAgainst: 2 },
    },
    {
      id: 'away_win',
      trueLine: { goalsFor: 1, goalsAgainst: 2 },
      falseLine: { goalsFor: 2, goalsAgainst: 1 },
    },
    {
      id: 'home_unbeaten',
      // true con un pareggio: home_unbeaten ammette anche il non perdere, non solo il vincere.
      trueLine: { goalsFor: 1, goalsAgainst: 1 },
      falseLine: { goalsFor: 1, goalsAgainst: 2 },
    },
    {
      id: 'over_1_5',
      trueLine: { goalsTotal: 2 },
      falseLine: { goalsTotal: 1 },
    },
    {
      id: 'over_2_5',
      trueLine: { goalsTotal: 3 },
      falseLine: { goalsTotal: 2 },
    },
    {
      id: 'over_3_5',
      trueLine: { goalsTotal: 4 },
      falseLine: { goalsTotal: 3 },
    },
    {
      id: 'btts',
      trueLine: { goalsFor: 1, goalsAgainst: 1 },
      falseLine: { goalsFor: 0, goalsAgainst: 2 },
    },
    {
      id: 'home_scores_2plus',
      trueLine: { goalsFor: 2 },
      falseLine: { goalsFor: 1 },
    },
    {
      id: 'away_scores_2plus',
      // onMeeting legge goalsAgainst (vedi describe sopra sulla baseline a specchio).
      trueLine: { goalsAgainst: 2 },
      falseLine: { goalsAgainst: 1 },
    },
    {
      id: 'home_clean_sheet',
      trueLine: { goalsAgainst: 0 },
      falseLine: { goalsAgainst: 1 },
    },
    {
      id: 'away_clean_sheet',
      // onMeeting legge goalsFor (vedi describe sopra sulla baseline a specchio).
      trueLine: { goalsFor: 0 },
      falseLine: { goalsFor: 1 },
    },
    {
      id: 'ht_goalless',
      trueLine: { htGoalsTotal: 0 },
      falseLine: { htGoalsTotal: 1 },
      nullLine: { htGoalsTotal: null },
    },
    {
      id: 'ht_over_0_5',
      trueLine: { htGoalsTotal: 1 },
      falseLine: { htGoalsTotal: 0 },
      nullLine: { htGoalsTotal: null },
    },
    {
      id: 'margin_2plus',
      trueLine: { goalsFor: 3, goalsAgainst: 1 },
      falseLine: { goalsFor: 2, goalsAgainst: 1 },
    },
    // --- statistics ---
    {
      id: 'corners_over_8_5',
      // Valori al limite della soglia 8.5: 9 la supera, 8 no.
      trueLine: { cornersTotal: 9 },
      falseLine: { cornersTotal: 8 },
      nullLine: { cornersTotal: null },
    },
    {
      id: 'corners_over_10_5',
      trueLine: { cornersTotal: 11 },
      falseLine: { cornersTotal: 10 },
      nullLine: { cornersTotal: null },
    },
    {
      id: 'cards_over_3_5',
      trueLine: { cardsTotal: 4 },
      falseLine: { cardsTotal: 3 },
      nullLine: { cardsTotal: null },
    },
    {
      id: 'cards_over_4_5',
      // Valori al limite della soglia 4.5: 5 la supera, 4 no.
      trueLine: { cardsTotal: 5 },
      falseLine: { cardsTotal: 4 },
      nullLine: { cardsTotal: null },
    },
    {
      id: 'fouls_over_21_5',
      trueLine: { foulsTotal: 22 },
      falseLine: { foulsTotal: 21 },
      nullLine: { foulsTotal: null },
    },
    {
      id: 'home_sot_3plus',
      trueLine: { shotsOnTargetFor: 3 },
      falseLine: { shotsOnTargetFor: 2 },
      nullLine: { shotsOnTargetFor: null },
    },
    {
      id: 'away_sot_3plus',
      // onMeeting legge shotsOnTargetAgainst (vedi describe sopra sulla baseline a specchio).
      trueLine: { shotsOnTargetAgainst: 3 },
      falseLine: { shotsOnTargetAgainst: 2 },
      nullLine: { shotsOnTargetAgainst: null },
    },
    {
      id: 'home_possession_55plus',
      // È >=: 55 deve essere true, non solo 56.
      trueLine: { possessionFor: 55 },
      falseLine: { possessionFor: 54 },
      nullLine: { possessionFor: null },
    },
    {
      id: 'red_card',
      trueLine: { redCardsTotal: 1 },
      falseLine: { redCardsTotal: 0 },
      nullLine: { redCardsTotal: null },
    },
  ];

  it('non dimentica nessun predicato nella tabella dei casi', () => {
    const coveredIds = PREDICATE_CASES.map((testCase) => testCase.id).sort();
    const actualIds = PREDICATES.map((predicate) => predicate.id).sort();
    expect(coveredIds).toEqual(actualIds);
  });

  it.each(PREDICATE_CASES)('$id: onMeeting vale true nel caso atteso', ({ id, trueLine }) => {
    expect(byId(id).onMeeting(line(trueLine))).toBe(true);
  });

  it.each(PREDICATE_CASES)('$id: onMeeting vale false nel caso atteso', ({ id, falseLine }) => {
    expect(byId(id).onMeeting(line(falseLine))).toBe(false);
  });

  const NULLABLE_CASES = PREDICATE_CASES.filter(
    (testCase): testCase is PredicateCase & { nullLine: Partial<OrientedStatline> } =>
      testCase.nullLine !== undefined,
  );

  it.each(NULLABLE_CASES)('$id: onMeeting vale null quando il dato manca', ({ id, nullLine }) => {
    expect(byId(id).onMeeting(line(nullLine))).toBeNull();
  });
});
