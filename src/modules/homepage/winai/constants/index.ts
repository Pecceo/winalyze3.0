export const WINAI_PAGE_SIZE = 100;
export const WINAI_BANKROLL_PAGE_SIZE = 100;
export const WINAI_SCHEDINA_CANDIDATE_LIMIT = 240;
export const WINAI_BANKROLL_START = 100;
// Puntata di riferimento per la "vincita potenziale" mostrata su ogni schedina.
export const WINAI_SCHEDINA_STAKE = 10;
// Durata "scena" del counter 0→100% alla prima ricerca (tutto scenico: i dati ci sono già).
export const WINAI_SEARCH_CINEMATIC_MS = 4500;
// Ricerche successive: più snelle.
export const WINAI_SEARCH_FAST_MS = 2200;
// Tick del counter (fluido).
export const WINAI_PROGRESS_INTERVAL_MS = 30;

export const WINAI_STRATEGIES = ['macchiavelli', 'kelly_prudente'] as const;
