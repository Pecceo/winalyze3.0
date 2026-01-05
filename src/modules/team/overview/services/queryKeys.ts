// File: src/modules/team/overview/services/queryKeys.ts
// Descrizione: Factory di chiavi per TanStack Query del modulo Team Overview.
// Responsabilità: Esporre chiavi consistenti per form, performance, leaders e insights.

export const queryKeys = {
  matches: (teamId: string, limit = 10) =>
    ['team', 'overview', 'matches', teamId, limit] as const,
  nextMatch: (teamId: string) => ['team', 'overview', 'next-match', teamId] as const,
  form: (teamId: string) => ['team', 'overview', 'form', teamId] as const,
  performance: (teamId: string, leagueId?: string | number | null) =>
    ['team', 'overview', 'performance', teamId, leagueId ?? 'none'] as const,
  leaders: (teamId: string, leagueId?: string | number | null) =>
    ['team', 'overview', 'leaders', teamId, leagueId ?? 'none'] as const,
  insights: (teamId: string) => ['team', 'overview', 'insights', teamId] as const,
};

export type QueryKey =
  | ReturnType<typeof queryKeys.matches>
  | ReturnType<typeof queryKeys.nextMatch>
  | ReturnType<typeof queryKeys.form>
  | ReturnType<typeof queryKeys.performance>
  | ReturnType<typeof queryKeys.leaders>
  | ReturnType<typeof queryKeys.insights>;
