// File: src/modules/leagues/referee/__tests__/adapters.test.ts
// Descrizione: Test per l'adapter che normalizza i payload Supabase degli arbitri.

import { adaptReferees } from '../services/adapters';
import type { RawReferee } from '../services/schemas';

describe('adaptReferees', () => {
  it('normalizza le righe e filtra quelle senza partite', () => {
    const raw: RawReferee[] = [
      {
        id: 'skip',
        common_name: '  ',
        referee_statistics: {
          matches_count: 0,
          avg_fouls_per_match: null,
          avg_yellow_cards_per_match: null,
          avg_red_cards_per_match: null,
        },
      },
      {
        id: 'r1',
        common_name: 'Maria',
        referee_statistics: {
          matches_count: 3,
          avg_fouls_per_match: 7.2,
          avg_yellow_cards_per_match: 1.5,
          avg_red_cards_per_match: 0.2,
        },
      },
      {
        id: 'r2',
        common_name: null,
        referee_statistics: [
          {
            matches_count: 2,
            avg_fouls_per_match: 6,
            avg_yellow_cards_per_match: 2,
            avg_red_cards_per_match: 0,
          },
        ],
      },
    ];

    const result = adaptReferees(raw);

    expect(result.referees).toHaveLength(2);
    expect(result.discardedCount).toBe(1);
    expect(result.rawCount).toBe(3);
    expect(result.referees[0]).toMatchObject({
      id: 'r1',
      name: 'Maria',
      matchesCount: 3,
      avgRedCardsPerMatch: 0.2,
    });
    expect(result.referees[1]).toMatchObject({
      id: 'r2',
      name: 'Arbitro',
      matchesCount: 2,
    });
  });

  it('gestisce referee_statistics null scartando la riga', () => {
    const raw: RawReferee[] = [
      { id: 'null', common_name: 'Null', referee_statistics: null },
      {
        id: 'ok',
        common_name: 'Ok',
        referee_statistics: {
          matches_count: 1,
          avg_fouls_per_match: 1,
          avg_yellow_cards_per_match: 1,
          avg_red_cards_per_match: 0,
        },
      },
    ];

    const result = adaptReferees(raw);

    expect(result.referees).toHaveLength(1);
    expect(result.discardedCount).toBe(1);
  });

  it('preferisce le statistiche della lega richiesta quando presenti in array', () => {
    const raw: RawReferee[] = [
      {
        id: 'r3',
        common_name: 'Scoped',
        referee_statistics: [
          {
            league_id: 10,
            matches_count: 2,
            avg_fouls_per_match: 4,
            avg_yellow_cards_per_match: 1,
            avg_red_cards_per_match: 0,
          },
          {
            league_id: 20,
            matches_count: 7,
            avg_fouls_per_match: 9,
            avg_yellow_cards_per_match: 3,
            avg_red_cards_per_match: 1,
          },
        ],
      },
    ];

    const result = adaptReferees(raw, 20);

    expect(result.referees[0]).toMatchObject({
      id: 'r3',
      matchesCount: 7,
      avgFoulsPerMatch: 9,
      avgYellowCardsPerMatch: 3,
      avgRedCardsPerMatch: 1,
    });
  });

  it('preferisce le statistiche della stagione richiesta quando presenti in array', () => {
    const raw: RawReferee[] = [
      {
        id: 'r4',
        common_name: 'Season Scoped',
        referee_statistics: [
          {
            league_id: 20,
            season_id: 2025,
            matches_count: 4,
            avg_fouls_per_match: 6,
            avg_yellow_cards_per_match: 2,
            avg_red_cards_per_match: 0,
          },
          {
            league_id: 20,
            season_id: 2026,
            matches_count: 9,
            avg_fouls_per_match: 11,
            avg_yellow_cards_per_match: 4,
            avg_red_cards_per_match: 1,
          },
        ],
      },
    ];

    const result = adaptReferees(raw, 20, 2026);

    expect(result.referees[0]).toMatchObject({
      id: 'r4',
      matchesCount: 9,
      avgFoulsPerMatch: 11,
      avgYellowCardsPerMatch: 4,
      avgRedCardsPerMatch: 1,
    });
  });

  it('lancia errore su formato inatteso (schema drift)', () => {
    const raw: RawReferee[] = [
      {
        id: 'bad',
        common_name: 'Bad',
        // @ts-expect-error deliberate wrong shape
        referee_statistics: 'oops',
      },
    ];

    expect(() => adaptReferees(raw)).toThrow('Payload arbitri non valido');
  });
});
