export const WINAI_PAGE_SIZE = 100;
export const WINAI_BANKROLL_PAGE_SIZE = 100;
export const WINAI_SCHEDINA_CANDIDATE_LIMIT = 240;
export const WINAI_BANKROLL_START = 100;
export const WINAI_SEARCH_MIN_MS = 4200;
export const WINAI_PROGRESS_INTERVAL_MS = 150;
export const WINAI_PROGRESS_IDLE_CAP = 0.9;

export const WINAI_STRATEGIES = ['macchiavelli', 'kelly_prudente'] as const;
export const WINAI_SEARCH_STAGE_IDS = ['sync', 'vault', 'pricing', 'dispatch'] as const;
