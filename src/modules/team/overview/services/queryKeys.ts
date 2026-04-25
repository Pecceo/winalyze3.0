// File: src/modules/team/overview/services/queryKeys.ts
// Descrizione: Factory di chiavi per TanStack Query del modulo Team Overview.
// Responsabilità: Esporre chiavi consistenti per form, performance, leaders e insights.

export const queryKeys = {
  overview: (teamId: string, scopeKey: string, recentMatchLimit = 5) =>
    ['team', 'overview', 'data', teamId, scopeKey, recentMatchLimit] as const,
  matches: (teamId: string, scopeKey: string, limit = 10) =>
    ['team', 'overview', 'matches', teamId, scopeKey, limit] as const,
  nextMatch: (teamId: string, scopeKey: string) =>
    ['team', 'overview', 'next-match', teamId, scopeKey] as const,
  form: (teamId: string, scopeKey: string) =>
    ['team', 'overview', 'form', teamId, scopeKey] as const,
  performance: (teamId: string, scopeKey: string) =>
    ['team', 'overview', 'performance', teamId, scopeKey] as const,
  leaders: (teamId: string, scopeKey: string) =>
    ['team', 'overview', 'leaders', teamId, scopeKey] as const,
  insights: (teamId: string, scopeKey: string) =>
    ['team', 'overview', 'insights', teamId, scopeKey] as const,
};

export type QueryKey =
  | ReturnType<typeof queryKeys.overview>
  | ReturnType<typeof queryKeys.matches>
  | ReturnType<typeof queryKeys.nextMatch>
  | ReturnType<typeof queryKeys.form>
  | ReturnType<typeof queryKeys.performance>
  | ReturnType<typeof queryKeys.leaders>
  | ReturnType<typeof queryKeys.insights>;
