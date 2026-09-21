// File: src/modules/homepage/home/constants/index.ts
// Descrizione: Costanti funzionali del modulo Home (ricerca, hit slop).
// Nota: i token di UI arrivano dal theme Restyle.

export const SEARCH = {
  MIN_CHARS: 3,
  DEBOUNCE_MS: 250,
  QUERY_MAX_LEN: 50,
  RESULT_LIMIT: 20,
  SLOW_THRESHOLD_MS: 2000,
  RECENTS_KEY: 'homepage.home.search.recents',
  RECENTS_MAX: 8,
} as const;

export const FAVORITES = {
  STORAGE_VERSION: 'v1',
  STORAGE_KEY: 'homepage.home.leagues.favorites.v1',
} as const;

export const HIT_SLOP = {
  SMALL: { top: 8, right: 8, bottom: 8, left: 8 } as const,
} as const;
