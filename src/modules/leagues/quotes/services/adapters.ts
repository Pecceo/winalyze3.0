// File: src/modules/leagues/quotes/services/adapters.ts
// Descrizione: Adapter/enrichment per oggetti bookmaker.
// Responsabilità: Calcolare campi derivati e ordinare bookmakers.
// Utilizzo: import { rankBookmakers } from '@/modules/leagues/quotes/services/adapters';

import type { Bookmaker } from './schemas';

export type QuoteFilter = '1' | 'X' | '2' | 'Under' | 'Over';

export function deriveCurrent(book: Bookmaker, filter: QuoteFilter) {
  const oddData = book.odds[filter as keyof Bookmaker['odds']] as unknown as
    | number
    | { quote: number; line?: number | null };
  const currentOdd =
    typeof oddData === 'object' && oddData !== null
      ? oddData.quote
      : (oddData as number | undefined);
  const currentLine = typeof oddData === 'object' && oddData !== null ? oddData.line ?? null : null;
  return { currentOdd, currentLine } as {
    currentOdd: number | undefined;
    currentLine: number | null;
  };
}

export function rankBookmakers(
  bookmakers: Bookmaker[],
  filter: QuoteFilter,
): Array<Bookmaker & { currentOdd?: number; currentLine?: number | null }> {
  const enriched = bookmakers
    .map((bk) => {
      const { currentOdd, currentLine } = deriveCurrent(bk, filter);
      return { ...bk, currentOdd, currentLine } as Bookmaker & {
        currentOdd?: number;
        currentLine?: number | null;
      };
    })
    .filter((bk) => bk.currentOdd !== undefined);

  enriched.sort((a, b) => {
    if (filter === 'Under') {
      if (a.currentLine !== null && b.currentLine !== null && a.currentLine !== b.currentLine) {
        return (b.currentLine as number) - (a.currentLine as number);
      }
      return (b.currentOdd as number) - (a.currentOdd as number);
    }
    if (filter === 'Over') {
      if (a.currentLine !== null && b.currentLine !== null && a.currentLine !== b.currentLine) {
        return (a.currentLine as number) - (b.currentLine as number);
      }
      return (b.currentOdd as number) - (a.currentOdd as number);
    }
    return (b.currentOdd as number) - (a.currentOdd as number);
  });

  return enriched;
}
