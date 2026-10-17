// File: src/modules/match/upcoming/headtohead/services/queryKeys.ts
// Descrizione: Factory per le chiavi TanStack Query del modulo Testa a testa.
// Responsabilità: Generare chiavi stabili e tipizzate per caching e invalidation.
// Utilizzo: Usato dai hook di query e da invalidateQueries.

const ROOT = ['match', 'prematch', 'headtohead'] as const;

export type TeamPairParams = {
  homeTeamId: string;
  awayTeamId: string;
};

export type FixtureSetParams = {
  fixtureIds: number[];
};

const sortedIds = (ids: number[]): string => [...ids].sort((a, b) => a - b).join(',');

const canonicalTeamPair = (p: TeamPairParams): readonly [string, string] =>
  [p.homeTeamId, p.awayTeamId].sort((a, b) => {
    const numericDelta = Number(a) - Number(b);
    return Number.isFinite(numericDelta) && numericDelta !== 0 ? numericDelta : a.localeCompare(b);
  }) as [string, string];

export const headToHeadMeetingsKey = (p: TeamPairParams) =>
  [...ROOT, 'meetings', p.homeTeamId, p.awayTeamId] as const;

export const headToHeadGoalsKey = (p: FixtureSetParams) =>
  [...ROOT, 'goals', sortedIds(p.fixtureIds)] as const;

export const headToHeadContinuityKey = (p: FixtureSetParams & TeamPairParams) =>
  [...ROOT, 'continuity', p.homeTeamId, p.awayTeamId, sortedIds(p.fixtureIds)] as const;

export const headToHeadBaselineKey = (p: TeamPairParams) =>
  [...ROOT, 'baseline', p.homeTeamId, p.awayTeamId] as const;

/** La rivalita appartiene alla coppia, non al ruolo casa/trasferta della prossima partita. */
export const headToHeadRivalryKey = (p: TeamPairParams) => {
  const [firstTeamId, secondTeamId] = canonicalTeamPair(p);
  return [...ROOT, 'rivalry', firstTeamId, secondTeamId] as const;
};
