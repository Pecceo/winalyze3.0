import { z } from 'zod';

export const WinAiOutcomeSchema = z.enum(['win', 'loss', 'void', 'pending']);
export const WinAiOutcomeFilterSchema = z.enum(['all', 'pending', 'win', 'loss', 'void']);
export const WinAiBettingStrategySchema = z.enum(['macchiavelli', 'kelly_prudente']);

export const WinAiValuebetRowSchema = z.object({
  id: z.string(),
  fixtureId: z.number().int(),
  leagueId: z.number().int().nullable(),
  marketId: z.number().int().nullable(),
  marketKey: z.string().nullable(),
  selectionKey: z.string(),
  total: z.number().nullable(),
  odd: z.number().nullable(),
  outcome: WinAiOutcomeSchema,
  createdAt: z.string().nullable(),
  kickoffAt: z.string().nullable(),
  fixtureLabel: z.string().nullable(),
  homeTeam: z.string().nullable(),
  awayTeam: z.string().nullable(),
  leagueName: z.string().nullable(),
  marketLabel: z.string().nullable(),
  calibrationRunId: z.number().int().nullable(),
  modelProbability: z.number().nullable(),
  expectedValue: z.number().nullable(),
  edge: z.number().nullable(),
  confidenceScore: z.number().nullable(),
});

export const WinAiValuebetsPageSchema = z.object({
  items: z.array(WinAiValuebetRowSchema),
  nextCursor: z.string().nullable(),
  totalMatching: z.number().int().nonnegative(),
});

export const WinAiBankrollSummarySchema = z.object({
  strategy: WinAiBettingStrategySchema,
  bankroll: z.number(),
  profit: z.number(),
  turnover: z.number(),
  yield: z.number(),
  roi: z.number(),
  wins: z.number().int().nonnegative(),
  losses: z.number().int().nonnegative(),
  voids: z.number().int().nonnegative(),
  betsSettled: z.number().int().nonnegative(),
});

export const WinAiCalibrationRunSummarySchema = z.object({
  runId: z.number().int(),
  activatedAt: z.string().nullable(),
  label: z.string(),
  wins: z.number().int().nonnegative(),
  losses: z.number().int().nonnegative(),
  voids: z.number().int().nonnegative(),
  settledCount: z.number().int().nonnegative(),
  winrate: z.number(),
});

export const WinAiDashboardMetricsSchema = z.object({
  flatSummary: WinAiBankrollSummarySchema,
  kellySummary: WinAiBankrollSummarySchema,
  calibrationRuns: z.array(WinAiCalibrationRunSummarySchema),
});

export type WinAiOutcome = z.infer<typeof WinAiOutcomeSchema>;
export type WinAiOutcomeFilter = z.infer<typeof WinAiOutcomeFilterSchema>;
export type WinAiBettingStrategy = z.infer<typeof WinAiBettingStrategySchema>;
export type WinAiValuebetRow = z.infer<typeof WinAiValuebetRowSchema>;
export type WinAiValuebetsPage = z.infer<typeof WinAiValuebetsPageSchema>;
export type WinAiBankrollSummary = z.infer<typeof WinAiBankrollSummarySchema>;
export type WinAiCalibrationRunSummary = z.infer<typeof WinAiCalibrationRunSummarySchema>;
export type WinAiDashboardMetrics = z.infer<typeof WinAiDashboardMetricsSchema>;
