export const WINAI_PAGE_SIZE = 100;
export const WINAI_BANKROLL_START = 100;
export const WINAI_SEARCH_MIN_MS = 2600;
export const WINAI_PROGRESS_INTERVAL_MS = 120;
export const WINAI_PROGRESS_IDLE_CAP = 0.92;

export const WINAI_STRATEGIES = ['macchiavelli', 'kelly_prudente'] as const;
export const WINAI_OUTCOME_FILTERS = ['all', 'pending', 'win', 'loss', 'void'] as const;
export const WINAI_SEARCH_STAGE_IDS = ['sync', 'vault', 'pricing', 'dispatch'] as const;
