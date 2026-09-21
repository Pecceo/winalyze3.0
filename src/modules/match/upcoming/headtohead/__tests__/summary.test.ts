// File: src/modules/match/upcoming/headtohead/__tests__/summary.test.ts
// Descrizione: Test della sintesi di intestazione del testa a testa.
// Responsabilità: Verificare bilancio, timeline, strisce aperte, filtro campo e risultati ripetuti.
// Utilizzo: Regressione sulla utility summary.

import type { H2HMeeting, HeadToHeadModel } from '../types/domain';
import { orientMeeting } from '../utils/orient';
import { computeSummary, dotOf, filterByVenue } from '../utils/summary';

const HOME = 10;
const AWAY = 20;

const meeting = (
  fixtureId: number,
  date: string,
  homeTeamId: number,
  scoreHome: number,
  scoreAway: number,
  seasonName: string | null = '2025/2026',
  continuity: number | null = null,
): H2HMeeting => ({
  fixtureId,
  date,
  leagueId: 564,
  leagueName: 'La Liga',
  seasonName,
  homeTeamId,
  awayTeamId: homeTeamId === HOME ? AWAY : HOME,
  scoreHome,
  scoreAway,
  htHome: null,
  htAway: null,
  stats: null,
  goals: null,
  continuity,
});

const model = (meetings: H2HMeeting[]): HeadToHeadModel => ({
  orientation: { homeTeamId: HOME, awayTeamId: AWAY },
  meetings,
  homeBaseline: [],
  awayBaseline: [],
});

/** Alias descrittivo di model(), usato dai nuovi test sui risultati ripetuti. */
const modelWith = model;

/** Sfida minimale sempre orientata in casa: utile per pinnare punteggio, conteggio e date. */
const meetingOn = (date: string, scoreHome: number, scoreAway: number): H2HMeeting => ({
  fixtureId: Date.parse(date),
  date,
  leagueId: 564,
  leagueName: 'La Liga',
  seasonName: null,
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

// Pin diretto: dotOf() e' esportata cosi' che H2HHeaderCard e MeetingRow possano derivare
// l'esito senza reimplementarlo — vedi components/resultVisual.ts. computeSummary() la esercita
// solo indirettamente tramite la timeline; questi test la fissano da sola.
describe('dotOf()', () => {
  const orientation = { homeTeamId: HOME, awayTeamId: AWAY };

  it('vittoria quando i gol a favore superano quelli subiti', () => {
    const oriented = orientMeeting(meeting(1, '2025-01-01T00:00:00Z', HOME, 2, 1), orientation);
    expect(dotOf(oriented)).toBe('W');
  });

  it('pareggio quando i gol a favore e subiti sono uguali', () => {
    const oriented = orientMeeting(meeting(2, '2025-01-01T00:00:00Z', HOME, 1, 1), orientation);
    expect(dotOf(oriented)).toBe('D');
  });

  it('sconfitta quando i gol a favore sono meno di quelli subiti', () => {
    const oriented = orientMeeting(meeting(3, '2025-01-01T00:00:00Z', HOME, 0, 2), orientation);
    expect(dotOf(oriented)).toBe('L');
  });
});

describe('computeSummary() — bilancio', () => {
  it('conta vittorie, pareggi e sconfitte dal punto di vista della squadra di casa', () => {
    const result = computeSummary(
      model([
        meeting(1, '2026-01-24T00:00:00Z', AWAY, 0, 2),
        meeting(2, '2025-10-04T00:00:00Z', HOME, 3, 1),
        meeting(3, '2025-03-15T00:00:00Z', AWAY, 1, 2),
        meeting(4, '2024-10-05T00:00:00Z', HOME, 1, 1),
      ]),
    );
    expect(result.balance.homeWins).toBe(3);
    expect(result.balance.draws).toBe(1);
    expect(result.balance.awayWins).toBe(0);
    expect(result.balance.meetings).toBe(4);
  });

  it('conta le stagioni distinte', () => {
    const result = computeSummary(
      model([
        meeting(1, '2026-01-24T00:00:00Z', HOME, 1, 0, '2025/2026'),
        meeting(2, '2025-10-04T00:00:00Z', HOME, 1, 0, '2025/2026'),
        meeting(3, '2025-03-15T00:00:00Z', HOME, 1, 0, '2024/2025'),
      ]),
    );
    expect(result.balance.seasons).toBe(2);
  });
});

describe('computeSummary() — timeline', () => {
  it('mette la sfida più recente per prima', () => {
    const result = computeSummary(
      model([
        meeting(1, '2024-10-05T00:00:00Z', HOME, 0, 1),
        meeting(2, '2026-01-24T00:00:00Z', HOME, 2, 0),
        meeting(3, '2025-03-15T00:00:00Z', HOME, 1, 1),
      ]),
    );
    expect(result.timeline).toEqual(['W', 'D', 'L']);
  });

  it('non supera gli otto pallini', () => {
    const meetings = Array.from({ length: 12 }, (_, index) =>
      meeting(index, `2025-01-${String(index + 1).padStart(2, '0')}T00:00:00Z`, HOME, 1, 0),
    );
    expect(computeSummary(model(meetings)).timeline).toHaveLength(8);
  });
});

describe('computeSummary() — strisce aperte', () => {
  it('rileva la striscia di vittorie in corso', () => {
    const result = computeSummary(
      model([
        meeting(1, '2026-01-24T00:00:00Z', HOME, 2, 0),
        meeting(2, '2025-10-04T00:00:00Z', AWAY, 0, 1),
        meeting(3, '2025-03-15T00:00:00Z', HOME, 1, 1),
      ]),
    );
    expect(result.streaks).toContainEqual({ kind: 'homeWins', length: 2 });
  });

  it('rileva l assenza di pareggi', () => {
    const result = computeSummary(
      model([
        meeting(1, '2026-01-24T00:00:00Z', HOME, 2, 0),
        meeting(2, '2025-10-04T00:00:00Z', AWAY, 3, 1),
        meeting(3, '2025-03-15T00:00:00Z', HOME, 1, 1),
      ]),
    );
    expect(result.streaks).toContainEqual({ kind: 'noDraw', length: 2 });
  });

  // Nota: rispetto alla bozza originaria del brief, questa sfida usa AWAY/HOME (non due volte
  // HOME) cosicche' la sfida piu recente sia una sconfitta e non un pareggio. Con [D, W] (bozza
  // originaria) la striscia imbattuta risulterebbe comunque lunga due (nessuna delle due e una
  // sconfitta) e verrebbe riportata: l intento del test — nessuna striscia sotto la soglia — va
  // dimostrato con una sfida che azzeri davvero tutti e quattro i conteggi.
  it('non emette strisce di lunghezza inferiore a due', () => {
    const result = computeSummary(
      model([
        meeting(1, '2026-01-24T00:00:00Z', AWAY, 2, 0),
        meeting(2, '2025-10-04T00:00:00Z', HOME, 1, 1),
      ]),
    );
    expect(result.streaks).toHaveLength(0);
  });
});

describe('computeSummary() — risultati ripetuti', () => {
  it('riporta solo i punteggi usciti almeno due volte, orientati', () => {
    const result = computeSummary(
      model([
        meeting(1, '2026-01-24T00:00:00Z', HOME, 2, 0),
        meeting(2, '2025-10-04T00:00:00Z', AWAY, 0, 2),
        meeting(3, '2025-03-15T00:00:00Z', HOME, 3, 1),
      ]),
    );
    expect(result.repeatedScorelines).toEqual([
      {
        scoreline: '2-0',
        count: 2,
        dates: ['2026-01-24T00:00:00Z', '2025-10-04T00:00:00Z'],
      },
    ]);
  });

  it('elenca le date di ogni risultato ripetuto, dalla piu recente', () => {
    const model = modelWith([
      meetingOn('2023-04-10T12:00:00Z', 2, 1),
      meetingOn('2025-03-22T12:00:00Z', 2, 1),
      meetingOn('2024-01-15T12:00:00Z', 2, 1),
    ]);
    const [entry] = computeSummary(model).repeatedScorelines;
    expect(entry?.count).toBe(3);
    expect(entry?.dates).toEqual([
      '2025-03-22T12:00:00Z',
      '2024-01-15T12:00:00Z',
      '2023-04-10T12:00:00Z',
    ]);
  });

  // Il comparatore di ordinamento non era esercitato da nessuna fixture: senza due
  // risultati ripetuti con conteggi diversi, qualunque comparatore passava.
  it('ordina i risultati ripetuti dal piu frequente', () => {
    const model = modelWith([
      meetingOn('2025-05-01T12:00:00Z', 1, 1),
      meetingOn('2025-04-01T12:00:00Z', 1, 1),
      meetingOn('2025-03-01T12:00:00Z', 2, 0),
      meetingOn('2025-02-01T12:00:00Z', 2, 0),
      meetingOn('2025-01-01T12:00:00Z', 2, 0),
    ]);
    const entries = computeSummary(model).repeatedScorelines;
    expect(entries.map((entry) => entry.scoreline)).toEqual(['2-0', '1-1']);
  });

  it('non elenca un risultato uscito una volta sola', () => {
    const model = modelWith([
      meetingOn('2025-05-01T12:00:00Z', 3, 0),
      meetingOn('2025-04-01T12:00:00Z', 1, 1),
      meetingOn('2025-03-01T12:00:00Z', 1, 1),
    ]);
    const entries = computeSummary(model).repeatedScorelines;
    expect(entries).toHaveLength(1);
    expect(entries[0]?.scoreline).toBe('1-1');
  });
});

describe('computeSummary() — indice di continuità', () => {
  it('media le continuità disponibili', () => {
    const result = computeSummary(
      model([
        meeting(1, '2026-01-24T00:00:00Z', HOME, 1, 0, '2025/2026', 1),
        meeting(2, '2025-10-04T00:00:00Z', HOME, 1, 0, '2025/2026', 0.5),
        meeting(3, '2025-03-15T00:00:00Z', HOME, 1, 0, '2024/2025', null),
      ]),
    );
    expect(result.continuityIndex).toBeCloseTo(0.75, 6);
  });

  it('restituisce null quando nessuna sfida ha il dato', () => {
    const result = computeSummary(model([meeting(1, '2026-01-24T00:00:00Z', HOME, 1, 0)]));
    expect(result.continuityIndex).toBeNull();
  });
});

describe('filterByVenue()', () => {
  it('tiene solo le sfide giocate nello stadio della partita in arrivo', () => {
    const source = model([
      meeting(1, '2026-01-24T00:00:00Z', HOME, 2, 0),
      meeting(2, '2025-10-04T00:00:00Z', AWAY, 0, 1),
    ]);
    expect(filterByVenue(source, true).meetings).toHaveLength(1);
    expect(filterByVenue(source, true).meetings[0]?.fixtureId).toBe(1);
    expect(filterByVenue(source, false).meetings).toHaveLength(2);
  });

  it('non tocca le baseline', () => {
    const source = model([meeting(1, '2026-01-24T00:00:00Z', AWAY, 0, 1)]);
    expect(filterByVenue(source, true).homeBaseline).toBe(source.homeBaseline);
    expect(filterByVenue(source, true).awayBaseline).toBe(source.awayBaseline);
  });

  it('restituisce lo stesso modello quando il filtro è disattivato', () => {
    const source = model([
      meeting(1, '2026-01-24T00:00:00Z', HOME, 2, 0),
      meeting(2, '2025-10-04T00:00:00Z', AWAY, 0, 1),
    ]);
    expect(filterByVenue(source, false)).toBe(source);
  });
});

// Copertura oltre il brief: fissa il comportamento quando le sfide arrivano fuori ordine
// cronologico (bilancio, timeline e strisce insieme), il taglio della timeline sulle otto
// più recenti anziché le più vecchie, i confini di lunghezza uno/due delle strisce aperte,
// la soppressione di homeUnbeaten quando coincide con homeWins e la sua comparsa quando la
// supera, l'azzeramento di noDraw quando la sfida più recente è un pareggio, e le stagioni
// nulle escluse dal conteggio distinto — così che una regressione su uno di questi punti
// fallisca qui invece di passare inosservata.
describe('computeSummary() — sfide fuori ordine cronologico', () => {
  it('con le sfide fornite fuori ordine calcola comunque bilancio, timeline e strisce corretti', () => {
    const d1 = meeting(1, '2023-09-12T00:00:00Z', HOME, 0, 2, '2023/2024'); // L, la più vecchia
    const d2 = meeting(2, '2024-01-20T00:00:00Z', AWAY, 5, 1, '2023/2024'); // L
    const d3 = meeting(3, '2024-11-30T00:00:00Z', HOME, 2, 2, '2024/2025'); // D
    const d4 = meeting(4, '2025-10-18T00:00:00Z', AWAY, 1, 4, '2025/2026'); // W
    const d5 = meeting(5, '2026-03-07T00:00:00Z', HOME, 3, 0, '2025/2026'); // W, la più recente

    // Ordine di input volutamente non cronologico: ne crescente ne decrescente.
    const result = computeSummary(model([d3, d1, d5, d2, d4]));

    expect(result.balance).toEqual({ homeWins: 2, draws: 1, awayWins: 2, meetings: 5, seasons: 3 });
    expect(result.timeline).toEqual(['W', 'W', 'D', 'L', 'L']);
    expect(result.streaks).toEqual([
      { kind: 'homeWins', length: 2 },
      { kind: 'homeUnbeaten', length: 3 },
      { kind: 'noDraw', length: 2 },
    ]);
  });
});

describe('computeSummary() — timeline: taglio a otto', () => {
  it('il taglio a otto tiene le sfide più recenti, non le più vecchie', () => {
    const m1 = meeting(1, '2025-01-01T00:00:00Z', HOME, 1, 1); // D, la più vecchia — esclusa
    const m2 = meeting(2, '2025-01-02T00:00:00Z', HOME, 2, 2); // D — esclusa
    const m3 = meeting(3, '2025-01-03T00:00:00Z', HOME, 0, 1); // L
    const m4 = meeting(4, '2025-01-04T00:00:00Z', HOME, 3, 1); // W
    const m5 = meeting(5, '2025-01-05T00:00:00Z', HOME, 0, 2); // L
    const m6 = meeting(6, '2025-01-06T00:00:00Z', HOME, 4, 2); // W
    const m7 = meeting(7, '2025-01-07T00:00:00Z', HOME, 0, 3); // L
    const m8 = meeting(8, '2025-01-08T00:00:00Z', HOME, 5, 3); // W
    const m9 = meeting(9, '2025-01-09T00:00:00Z', HOME, 0, 4); // L
    const m10 = meeting(10, '2025-01-10T00:00:00Z', HOME, 6, 4); // W, la più recente

    // Se il taglio scartasse le sfide sbagliate (o l array non venisse riordinato prima di
    // tagliare), i due pareggi piu vecchi comparirebbero al posto degli ultimi due risultati.
    const result = computeSummary(model([m6, m1, m9, m3, m10, m2, m7, m4, m8, m5]));

    expect(result.timeline).toEqual(['W', 'L', 'W', 'L', 'W', 'L', 'W', 'L']);
  });
});

describe('computeSummary() — confini delle strisce aperte', () => {
  it('non riporta una striscia di lunghezza uno ma riporta quella di lunghezza due', () => {
    const result = computeSummary(
      model([
        meeting(1, '2026-01-24T00:00:00Z', AWAY, 4, 1), // L, la più recente: awayWins si ferma a 1
        meeting(2, '2025-10-04T00:00:00Z', HOME, 3, 0), // W: interrompe la striscia awayWins
      ]),
    );
    expect(result.streaks).toEqual([{ kind: 'noDraw', length: 2 }]);
  });

  it('sopprime homeUnbeaten quando la sua lunghezza coincide con homeWins', () => {
    const result = computeSummary(
      model([
        meeting(1, '2026-01-24T00:00:00Z', HOME, 5, 0), // W
        meeting(2, '2025-10-04T00:00:00Z', AWAY, 1, 3), // W (orientato 3-1)
        meeting(3, '2025-03-15T00:00:00Z', HOME, 0, 2), // L: interrompe entrambe nello stesso punto
      ]),
    );
    expect(result.streaks).toEqual([
      { kind: 'homeWins', length: 2 },
      { kind: 'noDraw', length: 3 },
    ]);
  });

  it('riporta homeUnbeaten quando la sua lunghezza supera homeWins', () => {
    const result = computeSummary(
      model([
        meeting(1, '2026-01-24T00:00:00Z', HOME, 4, 1), // W
        meeting(2, '2025-10-04T00:00:00Z', AWAY, 2, 5), // W (orientato 5-2)
        meeting(3, '2025-03-15T00:00:00Z', HOME, 2, 2), // D: prolunga l'imbattibilità oltre homeWins
        meeting(4, '2024-10-05T00:00:00Z', HOME, 0, 3), // L
      ]),
    );
    expect(result.streaks).toEqual([
      { kind: 'homeWins', length: 2 },
      { kind: 'homeUnbeaten', length: 3 },
      { kind: 'noDraw', length: 2 },
    ]);
  });

  it('azzera la striscia noDraw quando la sfida più recente è un pareggio', () => {
    const result = computeSummary(
      model([
        meeting(1, '2026-01-24T00:00:00Z', HOME, 3, 3), // D, la più recente
        meeting(2, '2025-10-04T00:00:00Z', AWAY, 1, 6), // W (orientato 6-1)
        meeting(3, '2025-03-15T00:00:00Z', HOME, 2, 1), // W
      ]),
    );
    expect(result.streaks).toEqual([{ kind: 'homeUnbeaten', length: 3 }]);
  });
});

describe('computeSummary() — bilancio: stagioni nulle', () => {
  it('ignora le stagioni nulle nel conteggio delle stagioni distinte', () => {
    const result = computeSummary(
      model([
        meeting(1, '2026-01-24T00:00:00Z', HOME, 1, 0, '2025/2026'),
        meeting(2, '2025-10-04T00:00:00Z', HOME, 1, 0, null),
        meeting(3, '2025-03-15T00:00:00Z', HOME, 1, 0, '2024/2025'),
        meeting(4, '2024-10-05T00:00:00Z', HOME, 1, 0, null),
      ]),
    );
    expect(result.balance.seasons).toBe(2);
  });
});
