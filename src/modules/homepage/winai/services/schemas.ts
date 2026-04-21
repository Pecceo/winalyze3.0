import { z } from 'zod';

export const WinAiOutcomeSchema = z.enum(['win', 'loss', 'void', 'pending']);
export const WinAiSettledOutcomeSchema = z.enum(['win', 'loss', 'void']);
export const WinAiBettingStrategySchema = z.enum(['macchiavelli', 'kelly_prudente']);
export const WinAiSchedinaKindSchema = z.enum([
  'singola',
  'doppia',
  'tris',
  'poker',
  'multipla',
  'bomba',
]);
export const WinAiSchedinaStatusSchema = z.enum(['ready', 'insufficient']);

export const WinAiValuebetRowSchema = z.object({
  id: z.string(),
  fixtureId: z.number().int(),
  leagueId: z.number().int().nullable(),
  marketId: z.number().int().nullable(),
  oddId: z.number().int().nullable(),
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
  homeTeamLogo: z.string().nullable().optional().default(null),
  awayTeamLogo: z.string().nullable().optional().default(null),
  leagueName: z.string().nullable(),
  leagueLogo: z.string().nullable().optional().default(null),
  leagueCountryFlag: z.string().nullable().optional(),
  marketLabel: z.string().nullable(),
  calibrationRunId: z.number().int().nullable(),
  modelProbability: z.number().nullable(),
  expectedValue: z.number().nullable(),
  edge: z.number().nullable(),
  confidenceScore: z.number().nullable(),
});

export const WinAiBankrollBetRowSchema = z.object({
  id: z.string(),
  fixtureId: z.number().int(),
  marketId: z.number().int().nullable(),
  marketKey: z.string().nullable(),
  marketLabel: z.string().nullable(),
  selectionKey: z.string(),
  total: z.number().nullable(),
  odd: z.number().nullable(),
  outcome: WinAiSettledOutcomeSchema,
  createdAt: z.string().nullable(),
  settledAt: z.string().nullable(),
  fixtureLabel: z.string().nullable(),
  homeTeam: z.string().nullable(),
  awayTeam: z.string().nullable(),
  modelProbability: z.number().nullable().optional().default(null),
  expectedValue: z.number().nullable().optional().default(null),
  edge: z.number().nullable().optional().default(null),
  confidenceScore: z.number().nullable().optional().default(null),
});

export const WinAiBankrollPointSchema = z.object({
  step: z.number().int().nonnegative(),
  bankroll: z.number(),
  createdAt: z.string().nullable(),
});

export const WinAiValuebetsPageSchema = z.object({
  items: z.array(WinAiValuebetRowSchema),
  nextCursor: z.string().nullable(),
  totalMatching: z.number().int().nonnegative(),
});

export const WinAiBankrollBetsPageSchema = z.object({
  items: z.array(WinAiBankrollBetRowSchema),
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
  flatSeries: z.array(WinAiBankrollPointSchema).default([]),
  kellySeries: z.array(WinAiBankrollPointSchema).default([]),
  calibrationRuns: z.array(WinAiCalibrationRunSummarySchema),
});

export const WinAiSchedinaTicketSchema = z.object({
  kind: WinAiSchedinaKindSchema,
  status: WinAiSchedinaStatusSchema,
  requiredLegs: z.number().int().positive(),
  legs: z.array(WinAiValuebetRowSchema),
  combinedOdd: z.number().nullable(),
  ticketProbability: z.number().nullable(),
  averageEdge: z.number().nullable(),
  averageConfidence: z.number().nullable(),
  qualityScore: z.number(),
});

export const WinAiSchedinaPageSchema = z.object({
  tickets: z.array(WinAiSchedinaTicketSchema),
  candidatesCount: z.number().int().nonnegative(),
});

export type WinAiOutcome = z.infer<typeof WinAiOutcomeSchema>;
export type WinAiSettledOutcome = z.infer<typeof WinAiSettledOutcomeSchema>;
export type WinAiBettingStrategy = z.infer<typeof WinAiBettingStrategySchema>;
export type WinAiSchedinaKind = z.infer<typeof WinAiSchedinaKindSchema>;
export type WinAiSchedinaStatus = z.infer<typeof WinAiSchedinaStatusSchema>;
export type WinAiValuebetRow = z.infer<typeof WinAiValuebetRowSchema>;
export type WinAiValuebetsPage = z.infer<typeof WinAiValuebetsPageSchema>;
export type WinAiBankrollBetRow = z.infer<typeof WinAiBankrollBetRowSchema>;
export type WinAiBankrollBetsPage = z.infer<typeof WinAiBankrollBetsPageSchema>;
export type WinAiBankrollSummary = z.infer<typeof WinAiBankrollSummarySchema>;
export type WinAiBankrollPoint = z.infer<typeof WinAiBankrollPointSchema>;
export type WinAiCalibrationRunSummary = z.infer<typeof WinAiCalibrationRunSummarySchema>;
export type WinAiDashboardMetrics = z.infer<typeof WinAiDashboardMetricsSchema>;
export type WinAiSchedinaTicket = z.infer<typeof WinAiSchedinaTicketSchema>;
export type WinAiSchedinaPage = z.infer<typeof WinAiSchedinaPageSchema>;
