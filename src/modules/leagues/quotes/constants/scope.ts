// File: src/modules/leagues/quotes/constants/scope.ts
// Descrizione: Identificatori condivisi per log/tracking nel modulo Quotes.

export const SCOPE = 'Leagues.Quotes' as const;
export const SCOPE_KEY = 'leagues.quotes' as const;
export const SCREEN_SCOPE = `${SCOPE}.Screen` as const;
export const FETCH_SCOPE = `${SCOPE}.Fetch` as const;

export const quotesEvent = (suffix: string) => `${SCOPE}.${suffix}`;
