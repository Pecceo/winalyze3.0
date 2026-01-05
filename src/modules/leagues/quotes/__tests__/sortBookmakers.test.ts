// File: src/modules/leagues/quotes/__tests__/sortBookmakers.test.ts
// Descrizione: Test di base per il ranking dei bookmakers (1X2 e Under/Over).

import { rankBookmakers, deriveCurrent } from '../services/adapters';
import type { Bookmaker } from '../services/schemas';

describe('adapters.rankBookmakers', () => {
  test('ranks 1X2 by quote desc', () => {
    const books: Bookmaker[] = [
      {
        id: 'a',
        name: 'A',
        odds: {
          '1': 2.1,
          X: 3.1,
          '2': 3.4,
          Under: { quote: 1.9, line: 2.5 },
          Over: { quote: 1.9, line: 2.5 },
        },
      },
      {
        id: 'b',
        name: 'B',
        odds: {
          '1': 2.4,
          X: 3.0,
          '2': 3.2,
          Under: { quote: 1.85, line: 2.5 },
          Over: { quote: 1.95, line: 2.5 },
        },
      },
    ];
    const ranked = rankBookmakers(books, '1');
    expect(ranked.length).toBe(2);
    expect(ranked[0]!.id).toBe('b');
    expect(ranked[1]!.id).toBe('a');
  });

  test('ranks Under by higher line first then quote desc when same line', () => {
    const books: Bookmaker[] = [
      {
        id: 'a',
        name: 'A',
        odds: { Under: { quote: 1.9, line: 3.0 }, Over: { quote: 1.9, line: 3.0 } } as Partial<
          Bookmaker['odds']
        >,
      },
      {
        id: 'b',
        name: 'B',
        odds: { Under: { quote: 1.88, line: 3.5 }, Over: { quote: 1.92, line: 3.5 } } as Partial<
          Bookmaker['odds']
        >,
      },
      {
        id: 'c',
        name: 'C',
        odds: { Under: { quote: 1.95, line: 3.0 }, Over: { quote: 1.85, line: 3.0 } } as Partial<
          Bookmaker['odds']
        >,
      },
    ];
    const ranked = rankBookmakers(books, 'Under');
    expect(ranked.map((b) => b.id)).toEqual(['b', 'c', 'a']);
  });

  test('deriveCurrent returns currentOdd and currentLine for Over', () => {
    const book: Bookmaker = {
      id: 'x',
      name: 'X',
      odds: { Over: { quote: 2.01, line: 2.5 } } as Partial<Bookmaker['odds']>,
    };
    const current = deriveCurrent(book, 'Over');
    expect(current.currentOdd).toBeCloseTo(2.01);
    expect(current.currentLine).toBe(2.5);
  });
});
