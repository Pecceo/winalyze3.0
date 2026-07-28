// File: src/modules/match/upcoming/headtohead/__tests__/constantsEngine.test.ts
// Descrizione: Test del motore delle costanti.
// Responsabilità: Verificare soglie di ammissione, pesatura, ordinamento, cap ed etichette.
// Utilizzo: Regressione principale della logica statistica del modulo.

import type { BaselineMatch, H2HMeeting, HeadToHeadModel } from '../types/domain';
import { computeConstants } from '../utils/constantsEngine';

const HOME = 10;
const AWAY = 20;

/** Sfida sempre in casa della squadra di casa, così l'orientamento resta neutro. */
const meeting = (
  fixtureId: number,
  scoreHome: number,
  scoreAway: number,
  continuity: number | null = 1,
): H2HMeeting => ({
  fixtureId,
  date: `2025-0${fixtureId}-01T00:00:00Z`,
  leagueId: 564,
  leagueName: 'La Liga',
  seasonName: '2025/2026',
  homeTeamId: HOME,
  awayTeamId: AWAY,
  scoreHome,
  scoreAway,
  htHome: 0,
  htAway: 0,
  stats: null,
  goals: null,
  continuity,
});

const baseline = (scoreHome: number, scoreAway: number, teamWasHome: boolean): BaselineMatch => ({
  fixtureId: 900,
  date: '2026-05-01T00:00:00Z',
  teamWasHome,
  scoreHome,
  scoreAway,
  htHome: 0,
  htAway: 0,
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

/** Genera `n` sfide identiche, utile per ottenere frequenze precise (es. 37/50 = 0.74). */
const manyMeetings = (
  n: number,
  scoreHome: number,
  scoreAway: number,
  startId: number,
): H2HMeeting[] => Array.from({ length: n }, (_, i) => meeting(startId + i, scoreHome, scoreAway));

/** Genera `n` partite di baseline identiche, stesso scopo di manyMeetings ma per la baseline. */
const manyBaseline = (
  n: number,
  scoreHome: number,
  scoreAway: number,
  teamWasHome: boolean,
): BaselineMatch[] => Array.from({ length: n }, () => baseline(scoreHome, scoreAway, teamWasHome));

describe('computeConstants() — soglia campione', () => {
  it('sopprime la sezione sotto le 4 sfide', () => {
    const result = computeConstants(
      model([meeting(1, 2, 0), meeting(2, 3, 0), meeting(3, 2, 1)]),
      'classic',
    );
    expect(result.suppressed).toBe(true);
    expect(result.constants).toHaveLength(0);
    // Il denominatore dei candidati verificati va esposto anche quando la sezione è soppressa:
    // è il numero che la UI userebbe per dire onestamente «N pattern netti su M verificati».
    expect(result.admittedCount).toBe(0);
    expect(result.checkedCount).toBe(14);
  });

  it('sopprime la sezione sotto le 4 sfide (famiglia statistics)', () => {
    const result = computeConstants(
      model([meeting(1, 2, 0), meeting(2, 3, 0), meeting(3, 2, 1)]),
      'statistics',
    );
    expect(result.suppressed).toBe(true);
    expect(result.constants).toHaveLength(0);
    expect(result.admittedCount).toBe(0);
    expect(result.checkedCount).toBe(10);
  });

  it('non sopprime a esattamente 4 sfide', () => {
    const result = computeConstants(
      model([meeting(1, 2, 0), meeting(2, 3, 0), meeting(3, 2, 1), meeting(4, 4, 0)]),
      'classic',
    );
    expect(result.suppressed).toBe(false);
  });
});

describe('computeConstants() — soglia di dominanza', () => {
  const homeBase = [
    baseline(0, 0, true),
    baseline(0, 0, true),
    baseline(0, 0, true),
    baseline(0, 0, true),
  ];

  it('ammette a esattamente il 75%', () => {
    // 3 sfide su 4 con la squadra di casa che segna 2+, baseline 0%.
    const result = computeConstants(
      model([meeting(1, 2, 0), meeting(2, 2, 0), meeting(3, 2, 0), meeting(4, 1, 0)], homeBase),
      'classic',
    );
    const candidate = result.constants.find((c) => c.predicateId === 'home_scores_2plus');
    expect(candidate?.weightedRate).toBeCloseTo(0.75, 6);
    expect(candidate?.admitted).toBe(true);
  });

  it('scarta appena sotto la dominanza', () => {
    // 3 sfide su 5 = 60%.
    const result = computeConstants(
      model(
        [meeting(1, 2, 0), meeting(2, 2, 0), meeting(3, 2, 0), meeting(4, 1, 0), meeting(5, 1, 0)],
        homeBase,
      ),
      'classic',
    );
    expect(result.constants.some((c) => c.predicateId === 'home_scores_2plus')).toBe(false);
  });
});

describe('computeConstants() — soglia di scarto', () => {
  it('scarta quando lo scarto è sotto 20 punti anche se dominante', () => {
    // 4 sfide su 4 con la squadra di casa che segna 2+ ma la baseline è già all'85%.
    const homeBase = [
      baseline(2, 0, true),
      baseline(2, 0, true),
      baseline(2, 0, true),
      baseline(2, 0, true),
      baseline(2, 0, true),
      baseline(2, 0, true),
      baseline(2, 0, true),
      baseline(2, 0, true),
      baseline(2, 0, true),
      baseline(1, 0, true),
    ];
    const result = computeConstants(
      model([meeting(1, 2, 0), meeting(2, 2, 0), meeting(3, 2, 0), meeting(4, 2, 0)], homeBase),
      'classic',
    );
    const candidate = result.constants.find((c) => c.predicateId === 'home_scores_2plus');
    expect(candidate).toBeUndefined();
  });

  it('scarta quando la baseline non è calcolabile', () => {
    const result = computeConstants(
      model([meeting(1, 2, 0), meeting(2, 2, 0), meeting(3, 2, 0), meeting(4, 2, 0)]),
      'classic',
    );
    expect(result.constants.every((c) => c.baselineRate !== null)).toBe(true);
    // Rinforzo esplicito: il predicato specifico che avrebbe dominanza piena resta escluso,
    // non solo "qualche" candidato generico.
    expect(result.constants.find((c) => c.predicateId === 'home_scores_2plus')).toBeUndefined();
  });
});

describe('computeConstants() — pesatura per continuità', () => {
  it('abbassa il tasso quando la sfida discordante ha continuità alta', () => {
    // 4 sfide piene (pesi 1,1,1) più una a peso ridotto (continuità 0 -> 0.4) e un unico
    // scarto pieno (continuità 1). Il tasso pesato (3.4/4.4) resta sopra la dominanza ma sotto
    // il tasso grezzo di 4/5, mostrando che la pesatura abbassa comunque il risultato.
    const withWeights = computeConstants(
      model(
        [
          meeting(1, 2, 0, 1),
          meeting(2, 2, 0, 1),
          meeting(3, 2, 0, 1),
          meeting(4, 2, 0, 0),
          meeting(5, 0, 0, 1),
        ],
        [baseline(0, 0, true)],
      ),
      'classic',
    );
    const candidate = withWeights.constants.find((c) => c.predicateId === 'home_scores_2plus');
    // pesi: 1, 1, 1, 0.4, 1 -> hit su 1+1+1+0.4 = 3.4 su 4.4
    expect(candidate?.weightedRate).toBeCloseTo(3.4 / 4.4, 4);
    expect(candidate?.hits).toBe(4);
    expect(candidate?.sample).toBe(5);
  });

  it('tratta la continuità ignota come peso pieno', () => {
    const result = computeConstants(
      model(
        [
          meeting(1, 2, 0, null),
          meeting(2, 2, 0, null),
          meeting(3, 2, 0, null),
          meeting(4, 2, 0, null),
        ],
        [baseline(0, 0, true)],
      ),
      'classic',
    );
    const candidate = result.constants.find((c) => c.predicateId === 'home_scores_2plus');
    expect(candidate?.weightedRate).toBeCloseTo(1, 6);
  });

  it("la pesatura può capovolgere l'ammissione: ammesso a pesi pieni, scartato quando una sfida pesa meno", () => {
    // Stesso schema (3 hit + 1 miss su 4, tasso grezzo 0.75) in entrambi i casi. Nel secondo,
    // una sola sfida hit ha continuità 0 (peso 0.4 invece di 1): il tasso pesato scende a
    // 2.4/3.4 ≈ 0.706, sotto la soglia di dominanza. Stessa baseline, stesso schema di hit/miss:
    // il solo peso decide l'ammissione.
    const homeBase = [
      baseline(0, 0, true),
      baseline(0, 0, true),
      baseline(0, 0, true),
      baseline(0, 0, true),
    ];
    const fullWeight = computeConstants(
      model(
        [meeting(1, 2, 0, 1), meeting(2, 2, 0, 1), meeting(3, 2, 0, 1), meeting(4, 1, 0, 1)],
        homeBase,
      ),
      'classic',
    );
    expect(fullWeight.constants.some((c) => c.predicateId === 'home_scores_2plus')).toBe(true);

    const oneDiscounted = computeConstants(
      model(
        [meeting(1, 2, 0, 0), meeting(2, 2, 0, 1), meeting(3, 2, 0, 1), meeting(4, 1, 0, 1)],
        homeBase,
      ),
      'classic',
    );
    expect(oneDiscounted.constants.some((c) => c.predicateId === 'home_scores_2plus')).toBe(false);
  });
});

describe('computeConstants() — ordinamento, cap ed etichette', () => {
  const meetings = [
    meeting(1, 3, 0),
    meeting(2, 3, 0),
    meeting(3, 3, 0),
    meeting(4, 3, 0),
    meeting(5, 3, 0),
  ];
  const homeBase = [baseline(0, 0, true), baseline(0, 0, true)];
  const awayBase = [baseline(0, 0, false), baseline(0, 0, false)];

  it('ordina per scarto assoluto decrescente', () => {
    // Fixture dedicata a questo test, non condivisa con gli altri di questo blocco: con le
    // baseline `homeBase`/`awayBase` sopra (tutte 0-0) ogni candidato ammesso avrebbe scarto
    // assoluto esattamente 1.0, ed estrarre i delta per poi riordinarli e confrontarli con se
    // stessi risulterebbe vero a prescindere dal comparatore usato (invertito, con il segno
    // anziché il valore assoluto, o assente del tutto). Qui le baseline sono miste apposta,
    // cosicché i quattro candidati ammessi e mostrati abbiano scarti assoluti realmente diversi:
    // 1.0, 1.0, 0.9, 0.7.
    const mixedHomeBase = [
      baseline(0, 0, true),
      baseline(0, 0, true),
      baseline(0, 0, true),
      baseline(1, 0, true),
      baseline(1, 3, true),
    ];
    const mixedAwayBase = [
      baseline(0, 0, false),
      baseline(0, 0, false),
      baseline(0, 3, false),
      baseline(0, 3, false),
      baseline(0, 2, false),
    ];
    const result = computeConstants(model(meetings, mixedHomeBase, mixedAwayBase), 'classic');
    // Ordine esatto verificato contro il motore reale: con un comparatore invertito, con uno che
    // usa il segno anziché il valore assoluto, o senza alcun ordinamento, l'ordine sarebbe diverso.
    expect(result.constants.map((c) => c.predicateId)).toEqual([
      'home_scores_2plus',
      'away_clean_sheet',
      'home_win',
      'over_2_5',
    ]);
    const deltas = result.constants.map((c) => Math.abs(c.delta ?? 0));
    expect([...deltas].sort((a, b) => b - a)).toEqual(deltas);
  });

  it('non mostra più di 4 costanti', () => {
    const result = computeConstants(model(meetings, homeBase, awayBase), 'classic');
    expect(result.constants.length).toBeLessThanOrEqual(4);
  });

  it('espone il denominatore dei candidati verificati', () => {
    const result = computeConstants(model(meetings, homeBase, awayBase), 'classic');
    expect(result.checkedCount).toBe(14);
    expect(result.admittedCount).toBeGreaterThanOrEqual(result.constants.length);
  });

  it('etichetta segnale netto sopra 5 sfide e 30 punti di scarto', () => {
    const result = computeConstants(model(meetings, homeBase, awayBase), 'classic');
    const candidate = result.constants.find((c) => c.predicateId === 'home_scores_2plus');
    expect(candidate?.label).toBe('clearSignal');
  });

  it('ammette più candidati del cap: admittedCount supera constants.length', () => {
    // Con questo schema 6 predicati diversi raggiungono uno scarto assoluto di 1.0 (dominanza
    // piena contro una baseline di 0 o 1), ma il cap ne mostra solo 4: admittedCount deve
    // restare visibile e superiore alla lista esposta, altrimenti la UI non potrebbe dire
    // onestamente "7 pattern netti su 14 verificati".
    const result = computeConstants(model(meetings, homeBase, awayBase), 'classic');
    expect(result.admittedCount).toBe(6);
    expect(result.constants).toHaveLength(4);
    expect(result.admittedCount).toBeGreaterThan(result.constants.length);
  });
});

describe('computeConstants() — nessun candidato ammesso', () => {
  it('restituisce lista vuota senza sopprimere la sezione', () => {
    // 6 sfide miste, verificate una per una sui 14 predicati classic: ogni tasso cade
    // rigorosamente tra il 25% e il 75% (2, 3 o 4 su 6), quindi nessun predicato è dominante
    // e nessuno può essere ammesso, indipendentemente dalla baseline.
    const withHt = (id: number, sh: number, sa: number, hth: number, hta: number): H2HMeeting => ({
      ...meeting(id, sh, sa),
      htHome: hth,
      htAway: hta,
    });
    const result = computeConstants(
      model(
        [
          withHt(1, 1, 1, 0, 0),
          withHt(2, 1, 0, 0, 0),
          withHt(3, 0, 2, 0, 0),
          withHt(4, 0, 0, 1, 0),
          withHt(5, 3, 1, 1, 0),
          withHt(6, 2, 3, 0, 1),
        ],
        [baseline(1, 1, true)],
        [baseline(1, 1, false)],
      ),
      'classic',
    );
    expect(result.suppressed).toBe(false);
    expect(result.constants).toHaveLength(0);
    expect(result.admittedCount).toBe(0);
  });
});

describe('computeConstants() — famiglie', () => {
  it('valuta solo i predicati della famiglia richiesta (statistics)', () => {
    const result = computeConstants(
      model([meeting(1, 2, 0), meeting(2, 2, 0), meeting(3, 2, 0), meeting(4, 2, 0)]),
      'statistics',
    );
    expect(result.checkedCount).toBe(10);
    expect(result.constants.every((c) => c.family === 'statistics')).toBe(true);
  });

  it("non lascia trapelare predicati di un'altra famiglia (classic)", () => {
    const homeBase = [
      baseline(2, 0, true),
      baseline(2, 0, true),
      baseline(2, 0, true),
      baseline(2, 0, true),
    ];
    const result = computeConstants(
      model([meeting(1, 2, 0), meeting(2, 2, 0), meeting(3, 2, 0), meeting(4, 0, 0)], homeBase),
      'classic',
    );
    expect(result.checkedCount).toBe(14);
    expect(result.constants.every((c) => c.family === 'classic')).toBe(true);
    // Nessun id noto della famiglia statistics deve comparire tra i risultati classic.
    const statisticsIds = [
      'corners_over_8_5',
      'corners_over_10_5',
      'cards_over_3_5',
      'cards_over_4_5',
      'fouls_over_21_5',
      'home_sot_3plus',
      'away_sot_3plus',
      'home_possession_55plus',
      'red_card',
      'penalty_scored',
    ];
    expect(result.constants.some((c) => statisticsIds.includes(c.predicateId))).toBe(false);
  });
});

describe('computeConstants() — dominanza bassa (lato ≤ 0.25)', () => {
  it('ammette esattamente al 25% di frequenza, non solo sul lato alto', () => {
    // 1 sfida su 4 con la squadra di casa che segna 2+ = 25% esatto, baseline 80%: lo scarto è
    // ampio e negativo. Dimostra che il lato basso della dominanza ammette davvero, non solo
    // quello alto (che le sezioni precedenti già coprono con home_scores_2plus al 75%/100%).
    const homeBase = [
      baseline(2, 0, true),
      baseline(2, 0, true),
      baseline(2, 0, true),
      baseline(2, 0, true),
      baseline(0, 0, true),
    ]; // 4/5 = 0.8
    const result = computeConstants(
      model([meeting(1, 2, 0), meeting(2, 0, 0), meeting(3, 0, 0), meeting(4, 0, 0)], homeBase),
      'classic',
    );
    const candidate = result.constants.find((c) => c.predicateId === 'home_scores_2plus');
    expect(candidate?.weightedRate).toBeCloseTo(0.25, 6);
    expect(candidate?.baselineRate).toBeCloseTo(0.8, 6);
    expect(candidate?.delta).toBeCloseTo(-0.55, 6);
    expect(candidate?.admitted).toBe(true);
  });

  it('scarta appena sopra il 25% anche con uno scarto enorme', () => {
    // 13/50 = 0.26: appena fuori dalla zona di dominanza bassa. La baseline all'80% renderebbe
    // lo scarto enorme (-0.54) se solo la dominanza venisse concessa: isola il confine.
    const homeBase = [
      baseline(2, 0, true),
      baseline(2, 0, true),
      baseline(2, 0, true),
      baseline(2, 0, true),
      baseline(0, 0, true),
    ]; // 0.8
    const result = computeConstants(
      model([...manyMeetings(13, 2, 0, 300), ...manyMeetings(37, 0, 0, 400)], homeBase),
      'classic',
    );
    expect(result.constants.some((c) => c.predicateId === 'home_scores_2plus')).toBe(false);
  });
});

describe('computeConstants() — dominanza alta, confine stretto', () => {
  it('scarta a 37/50 = 0.74, appena sotto il 75%, anche con uno scarto enorme', () => {
    // Baseline a 0: se la dominanza venisse concessa lo scarto sarebbe 0.74, ben oltre
    // minDelta. La sola ragione di scarto possibile è il tasso sotto 0.75.
    const result = computeConstants(
      model(
        [...manyMeetings(37, 2, 0, 100), ...manyMeetings(13, 0, 0, 200)],
        [baseline(0, 0, true)],
      ),
      'classic',
    );
    expect(result.constants.some((c) => c.predicateId === 'home_scores_2plus')).toBe(false);
  });
});

describe('computeConstants() — soglia di scarto, confine esatto', () => {
  it('scarta il lato basso con scarto positivo di 0.2 esatto: il segno non concorda', () => {
    // Tasso 1/5 = 0.2 esatto (dominanza bassa, ben distinta dal confine di dominanza), baseline
    // 0: lo scarto è esattamente +0.2 in virgola mobile (1/5 - 0), non un valore approssimato.
    // Prima della regola di coerenza lato/segno questo candidato veniva ammesso: il lato basso
    // (20%) e lo scarto minimo (0.2 in valore assoluto) erano controllati in modo indipendente.
    // Ma un lato basso ammette solo scarti negativi (il pattern accade meno del solito): qui lo
    // scarto è positivo (accade più del solito, la baseline è 0%), quindi lato e segno non
    // concordano e il candidato va scartato, non ammesso.
    const result = computeConstants(
      model(
        [meeting(1, 2, 0), meeting(2, 0, 0), meeting(3, 0, 0), meeting(4, 0, 0), meeting(5, 0, 0)],
        [baseline(0, 0, true)],
      ),
      'classic',
    );
    const candidate = result.constants.find((c) => c.predicateId === 'home_scores_2plus');
    expect(candidate).toBeUndefined();
  });

  it('scarta con uno scarto appena sotto 0.2 anche con dominanza netta', () => {
    // Tasso 99/100 = 0.99 (dominanza altissima), baseline 4/5 = 0.8: scarto 0.19, appena sotto
    // la soglia. Isola il confine dello scarto dalla dominanza, che qui non è in discussione.
    const homeBase = [
      baseline(2, 0, true),
      baseline(2, 0, true),
      baseline(2, 0, true),
      baseline(2, 0, true),
      baseline(0, 0, true),
    ]; // 0.8
    const result = computeConstants(
      model([...manyMeetings(99, 2, 0, 500), ...manyMeetings(1, 0, 0, 600)], homeBase),
      'classic',
    );
    expect(result.constants.some((c) => c.predicateId === 'home_scores_2plus')).toBe(false);
  });
});

describe('computeConstants() — coerenza tra lato di dominanza e segno dello scarto', () => {
  it('scarta il lato alto con scarto negativo: il segno non concorda', () => {
    // Tasso 3/4 = 0.75 esatto (dominanza alta), baseline 4/4 = 1.0 esatto: scarto -0.25 esatto
    // (0.75 - 1.0, entrambi valori binari esatti, quindi nessuna imprecisione in virgola
    // mobile). Prima della regola di coerenza lato/segno questo candidato veniva ammesso: il
    // lato era dominante (0.75) e lo scarto superava 0.2 in valore assoluto. Ma un lato alto
    // ammette solo scarti positivi (il pattern accade più del solito): qui lo scarto è negativo
    // (accade meno del solito, la baseline è addirittura 100%), quindi lato e segno non
    // concordano e il candidato va scartato.
    const homeBase = [
      baseline(2, 0, true),
      baseline(2, 0, true),
      baseline(2, 0, true),
      baseline(2, 0, true),
    ];
    const result = computeConstants(
      model([meeting(1, 2, 0), meeting(2, 2, 0), meeting(3, 2, 0), meeting(4, 1, 0)], homeBase),
      'classic',
    );
    const candidate = result.constants.find((c) => c.predicateId === 'home_scores_2plus');
    expect(candidate).toBeUndefined();
  });

  it('ammette con uno scarto di circa +0.2 sul lato alto (confine)', () => {
    // Tasso 4/5 = 0.8 (lato alto, oltre la dominanza), baseline 3/5 = 0.6: la sottrazione in
    // virgola mobile dà 0.20000000000000007, un pelo sopra 0.2 per arrotondamento (0.8 e 0.6
    // non sono binari esatti, a differenza di 0.75/1.0 usati sopra). Non esiste, sul lato alto,
    // una coppia di frazioni ragionevoli il cui scarto coincida bit a bit col valore letterale
    // 0.2 (a differenza del lato basso, dove sottrarre da 0 è sufficiente): qui il confine viene
    // verificato con toBeCloseTo e sul booleano ammesso, come indicato per i confini non coperti
    // dalle ricette esatte.
    const result = computeConstants(
      model(
        [meeting(1, 2, 0), meeting(2, 2, 0), meeting(3, 2, 0), meeting(4, 2, 0), meeting(5, 0, 0)],
        [
          baseline(2, 0, true),
          baseline(2, 0, true),
          baseline(2, 0, true),
          baseline(0, 0, true),
          baseline(0, 0, true),
        ],
      ),
      'classic',
    );
    const candidate = result.constants.find((c) => c.predicateId === 'home_scores_2plus');
    expect(candidate?.weightedRate).toBeCloseTo(0.8, 6);
    expect(candidate?.baselineRate).toBeCloseTo(0.6, 6);
    expect(candidate?.delta).toBeCloseTo(0.2, 6);
    expect(candidate?.admitted).toBe(true);
  });

  it('ammette con uno scarto esattamente di -0.2 sul lato basso (confine)', () => {
    // Tasso 0/4 = 0 esatto (lato basso), baseline 1/5 = 0.2: lo scarto è -0.2 esatto in virgola
    // mobile. La sottrazione parte da zero (0 - 0.2), quindi è esatta quanto lo è il valore di
    // baseline stesso (1/5 arrotonda allo stesso double del letterale 0.2). Verifica che il
    // confine sia inclusivo (<=), non solo i casi ben oltre la soglia: con un confronto stretto
    // (<) questo candidato, ammesso, verrebbe invece scartato.
    const homeBase = [
      baseline(2, 0, true),
      baseline(0, 0, true),
      baseline(0, 0, true),
      baseline(0, 0, true),
      baseline(0, 0, true),
    ];
    const result = computeConstants(
      model([meeting(1, 1, 0), meeting(2, 0, 0), meeting(3, 1, 0), meeting(4, 0, 0)], homeBase),
      'classic',
    );
    const candidate = result.constants.find((c) => c.predicateId === 'home_scores_2plus');
    expect(candidate?.weightedRate).toBe(0);
    expect(candidate?.baselineRate).toBeCloseTo(0.2, 6);
    expect(candidate?.delta).toBe(-0.2);
    expect(candidate?.admitted).toBe(true);
  });
});

describe('computeConstants() — campione minimo per singolo predicato', () => {
  const withHt = (
    id: number,
    sh: number,
    sa: number,
    hth: number | null,
    hta: number | null,
  ): H2HMeeting => ({ ...meeting(id, sh, sa), htHome: hth, htAway: hta });
  const baselineHt = (
    sh: number,
    sa: number,
    teamWasHome: boolean,
    hth: number,
    hta: number,
  ): BaselineMatch => ({ ...baseline(sh, sa, teamWasHome), htHome: hth, htAway: hta });

  it('valuta il predicato a esattamente 4 campioni utili anche se il campione totale è più ampio', () => {
    // 6 sfide totali (sopra la soglia di sezione), ma ht_goalless può valutarne solo 4 perché 2
    // hanno il primo tempo assente (null). Confine esatto del controllo per-predicato: a 4 deve
    // essere valutato e, con questa baseline, ammesso.
    const result = computeConstants(
      model(
        [
          withHt(1, 1, 0, 0, 0),
          withHt(2, 1, 0, 0, 0),
          withHt(3, 1, 0, 0, 0),
          withHt(4, 1, 0, 0, 0),
          withHt(5, 1, 0, null, null),
          withHt(6, 1, 0, null, null),
        ],
        [baselineHt(0, 0, true, 1, 0), baselineHt(1, 0, true, 1, 0)],
      ),
      'classic',
    );
    const candidate = result.constants.find((c) => c.predicateId === 'ht_goalless');
    expect(candidate?.sample).toBe(4);
    expect(candidate?.admitted).toBe(true);
  });

  it('esclude il predicato sotto i 4 campioni utili anche con 6 sfide totali', () => {
    // Stessa baseline e stesso schema di hit, ma solo 3 sfide hanno il primo tempo disponibile:
    // sotto la soglia minima per-predicato, ht_goalless va escluso anche se il modello nel suo
    // complesso non è affatto soppresso (6 sfide totali).
    const result = computeConstants(
      model(
        [
          withHt(1, 1, 0, 0, 0),
          withHt(2, 1, 0, 0, 0),
          withHt(3, 1, 0, 0, 0),
          withHt(4, 1, 0, null, null),
          withHt(5, 1, 0, null, null),
          withHt(6, 1, 0, null, null),
        ],
        [baselineHt(0, 0, true, 1, 0), baselineHt(1, 0, true, 1, 0)],
      ),
      'classic',
    );
    expect(result.suppressed).toBe(false);
    expect(result.constants.find((c) => c.predicateId === 'ht_goalless')).toBeUndefined();
  });
});

describe('computeConstants() — ordinamento per scarto, non per frequenza', () => {
  it('il candidato con lo scarto assoluto maggiore precede quello con più occorrenze, anche se lo scarto è negativo', () => {
    // home_scores_2plus si verifica in tutte e 4 le sfide (massima frequenza possibile) ma con
    // uno scarto piccolo (+0.25). away_scores_2plus non si verifica mai (frequenza minima
    // possibile, 0 occorrenze) ma il suo scarto è ampio e negativo (-0.75): deve comunque
    // precedere l'altro, perché l'ordinamento guarda il valore assoluto dello scarto, non
    // quante volte il pattern si è mostrato né il segno dello scarto.
    const result = computeConstants(
      model(
        [meeting(1, 2, 1), meeting(2, 3, 0), meeting(3, 2, 0), meeting(4, 4, 1)],
        [baseline(2, 0, true), baseline(3, 1, true), baseline(2, 1, true), baseline(1, 0, true)],
        [
          baseline(3, 2, false),
          baseline(3, 2, false),
          baseline(3, 2, false),
          baseline(2, 0, false),
        ],
      ),
      'classic',
    );

    const away = result.constants.find((c) => c.predicateId === 'away_scores_2plus');
    const home = result.constants.find((c) => c.predicateId === 'home_scores_2plus');
    expect(away).toBeDefined();
    expect(home).toBeDefined();
    expect(home?.hits).toBe(4); // massima frequenza possibile
    expect(away?.hits).toBe(0); // minima frequenza possibile
    expect(away?.delta).toBeLessThan(0); // scarto negativo
    expect(Math.abs(away?.delta ?? 0)).toBeGreaterThan(Math.abs(home?.delta ?? 0));

    const awayIndex = result.constants.findIndex((c) => c.predicateId === 'away_scores_2plus');
    const homeIndex = result.constants.findIndex((c) => c.predicateId === 'home_scores_2plus');
    expect(awayIndex).toBeLessThan(homeIndex);
  });
});

describe('computeConstants() — etichetta "segnale netto", confini', () => {
  it('non etichetta segnale netto sotto le 5 sfide anche con uno scarto enorme', () => {
    const result = computeConstants(
      model(
        [meeting(1, 2, 0), meeting(2, 2, 0), meeting(3, 2, 0), meeting(4, 2, 0)],
        [baseline(0, 0, true)],
      ),
      'classic',
    );
    const candidate = result.constants.find((c) => c.predicateId === 'home_scores_2plus');
    expect(candidate?.sample).toBe(4);
    expect(candidate?.admitted).toBe(true);
    expect(candidate?.label).toBe('unconfirmed');
  });

  it('etichetta segnale netto con uno scarto esattamente di 0.3', () => {
    // Tasso 6/8 = 0.75 (dominanza esatta), baseline 9/20 = 0.45: scarto 0.3 esatto in virgola
    // mobile, con campione di 8 sfide (sopra la soglia delle 5 per l'etichetta).
    const result = computeConstants(
      model(
        [...manyMeetings(6, 2, 0, 700), ...manyMeetings(2, 0, 0, 800)],
        [...manyBaseline(9, 2, 0, true), ...manyBaseline(11, 0, 0, true)],
      ),
      'classic',
    );
    const candidate = result.constants.find((c) => c.predicateId === 'home_scores_2plus');
    expect(candidate?.delta).toBeCloseTo(0.3, 6);
    expect(candidate?.label).toBe('clearSignal');
  });

  it('non etichetta segnale netto con uno scarto appena sotto 0.3', () => {
    // Stesso tasso (0.75, 8 sfide) ma baseline 0.5: scarto 0.25, ammesso ma non abbastanza per
    // l'etichetta di segnale netto.
    const result = computeConstants(
      model(
        [...manyMeetings(6, 2, 0, 900), ...manyMeetings(2, 0, 0, 950)],
        [...manyBaseline(4, 2, 0, true), ...manyBaseline(4, 0, 0, true)],
      ),
      'classic',
    );
    const candidate = result.constants.find((c) => c.predicateId === 'home_scores_2plus');
    expect(candidate?.delta).toBeCloseTo(0.25, 6);
    expect(candidate?.admitted).toBe(true);
    expect(candidate?.label).toBe('unconfirmed');
  });
});
