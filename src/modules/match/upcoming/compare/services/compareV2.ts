import { z } from 'zod';

import { getSupabaseClient, type SupabaseClientType } from '@/core/supabase';

const ProbabilityPercentSchema = z.number().finite().min(0).max(100);
const ExpectedValueSchema = z.number().finite().nonnegative();
const HashSchema = z.string().regex(/^[0-9a-f]{64}$/);

const MarketMetaSchema = z.object({
  selector_id: z.string(),
  family: z.string(),
  period: z.string(),
  scope: z.string(),
  status: z.literal('READY'),
  provenance_hash: HashSchema,
});

const OverUnderLineSchema = z.object({
  line: z.number().finite().nonnegative(),
  over_percent: ProbabilityPercentSchema,
  under_percent: ProbabilityPercentSchema,
});

const TeamOverUnderLineSchema = OverUnderLineSchema.extend({
  side: z.enum(['home', 'away']),
});

const RangeProbabilitySchema = z.object({
  range: z.string().regex(/^\d+-\d+$/),
  probability_percent: ProbabilityPercentSchema,
});

const TeamRangeProbabilitySchema = RangeProbabilitySchema.extend({
  side: z.enum(['home', 'away']),
});

const C22OutcomeSchema = z.object({
  line: z.union([z.literal(0.5), z.literal(1.5), z.literal(2.5)]),
  result: z.enum(['H', 'D', 'A']),
  total_side: z.enum(['OVER', 'UNDER']),
  probability_percent: ProbabilityPercentSchema,
});

const C06OutcomeSchema = z.object({
  line: z.union([z.literal(0.5), z.literal(1.5), z.literal(2.5), z.literal(3.5), z.literal(4.5)]),
  goal_side: z.enum(['goal', 'nogoal']),
  total_side: z.enum(['over', 'under']),
  probability_percent: ProbabilityPercentSchema,
});

const C16OutcomeSchema = z.object({
  line: z.union([z.literal(0.5), z.literal(1.5), z.literal(2.5), z.literal(3.5), z.literal(4.5)]),
  home_side: z.enum(['over', 'under']),
  away_side: z.enum(['over', 'under']),
  probability_percent: ProbabilityPercentSchema,
});

const ChanceLineSchema = z.object({
  line: z.union([z.literal(0.5), z.literal(1.5), z.literal(2.5), z.literal(3.5), z.literal(4.5)]),
  yes_percent: ProbabilityPercentSchema,
  no_percent: ProbabilityPercentSchema,
});

const FoulsMarketSchema = MarketMetaSchema.extend({
  selector_id: z.literal('fouls'),
  family: z.literal('FOULS_FT'),
  period: z.literal('FT'),
  scope: z.literal('match'),
  package_hash: z.literal('009a6fd9d3cc7f06777e18194a637f4554ccb09b4a16c9bdfaeb5d6f7faa1845'),
  expected_home: ExpectedValueSchema,
  expected_away: ExpectedValueSchema,
  expected_total: ExpectedValueSchema,
  line: z.number().finite().min(0.5),
  over_percent: ProbabilityPercentSchema,
  under_percent: ProbabilityPercentSchema,
}).superRefine((market, context) => {
  const expectedTotal = market.expected_home + market.expected_away;
  const expectedLine = Math.max(0.5, Math.floor(expectedTotal) + 0.5);
  if (Math.abs(market.expected_total - expectedTotal) > 1e-9) {
    context.addIssue({ code: 'custom', message: 'Fouls expected total mismatch' });
  }
  if (market.line !== expectedLine) {
    context.addIssue({ code: 'custom', message: 'Fouls dynamic line mismatch' });
  }
  if (Math.abs(market.over_percent + market.under_percent - 100) > 1e-7) {
    context.addIssue({ code: 'custom', message: 'Fouls probability mass mismatch' });
  }
});

export const CompareV2MarketsSchema = z.strictObject({
  possession: MarketMetaSchema.extend({
    selector_id: z.literal('possession'),
    expected_home_percent: ProbabilityPercentSchema,
    expected_away_percent: ProbabilityPercentSchema,
  }),
  tackles: MarketMetaSchema.extend({
    selector_id: z.literal('tackles'),
    expected_home: ExpectedValueSchema,
    expected_away: ExpectedValueSchema,
    expected_total: ExpectedValueSchema,
    line: ExpectedValueSchema,
    over_percent: ProbabilityPercentSchema,
    under_percent: ProbabilityPercentSchema,
  }),
  fouls: FoulsMarketSchema,
  btts: MarketMetaSchema.extend({
    selector_id: z.literal('btts'),
    yes_percent: ProbabilityPercentSchema,
    no_percent: ProbabilityPercentSchema,
  }),
  uo_match: MarketMetaSchema.extend({
    selector_id: z.literal('uo_match'),
    lines: z.array(OverUnderLineSchema).length(5),
  }),
  uo_team: MarketMetaSchema.extend({
    selector_id: z.literal('uo_team'),
    lines: z.array(TeamOverUnderLineSchema).length(10),
  }),
  multigol_match: MarketMetaSchema.extend({
    selector_id: z.literal('multigol_match'),
    ranges: z.array(RangeProbabilitySchema).length(14),
  }),
  multigol_team: MarketMetaSchema.extend({
    selector_id: z.literal('multigol_team'),
    ranges: z.array(TeamRangeProbabilitySchema).length(28),
  }),
  c22_2t_1x2_uo: MarketMetaSchema.extend({
    selector_id: z.literal('c22_2t_1x2_uo'),
    period: z.literal('H2'),
    outcomes: z.array(C22OutcomeSchema).length(18),
  }),
  uo_match_1h: MarketMetaSchema.extend({
    selector_id: z.literal('uo_match_1h'),
    period: z.literal('H1'),
    scope: z.literal('match'),
    lines: z.array(OverUnderLineSchema).length(3),
  }),
  uo_team_1h: MarketMetaSchema.extend({
    selector_id: z.literal('uo_team_1h'),
    period: z.literal('H1'),
    scope: z.literal('team'),
    lines: z.array(TeamOverUnderLineSchema).length(4),
  }),
  c06_gng_uo: MarketMetaSchema.extend({
    selector_id: z.literal('c06_gng_uo'),
    outcomes: z.array(C06OutcomeSchema).length(20),
  }),
  c16_uo_home_away: MarketMetaSchema.extend({
    selector_id: z.literal('c16_uo_home_away'),
    outcomes: z.array(C16OutcomeSchema).length(20),
  }),
  cc_goal_or_over: MarketMetaSchema.extend({
    selector_id: z.literal('cc_goal_or_over'),
    lines: z.array(ChanceLineSchema).length(5),
  }),
  cc_goal_or_under: MarketMetaSchema.extend({
    selector_id: z.literal('cc_goal_or_under'),
    lines: z.array(ChanceLineSchema).length(5),
  }),
  cc_nogoal_or_over: MarketMetaSchema.extend({
    selector_id: z.literal('cc_nogoal_or_over'),
    lines: z.array(ChanceLineSchema).length(5),
  }),
  cc_nogoal_or_under: MarketMetaSchema.extend({
    selector_id: z.literal('cc_nogoal_or_under'),
    lines: z.array(ChanceLineSchema).length(5),
  }),
});

export const CompareV2PayloadSchema = z.object({
  fixture_id: z.number().int().positive(),
  emission_id: z.string().uuid(),
  emitted_at: z.string(),
  feature_snapshot_id: z.string().min(1),
  source_revision_set_hash: HashSchema,
  deployment_manifest_hash: HashSchema,
  deployment_manifest_internal_hash: HashSchema,
  selector_registry_hash: HashSchema,
  source_dependency_manifest_hash: HashSchema,
  universe_version: z.string().min(1),
  provenance_root_hash: HashSchema,
  serving_contract_version: z.literal('3.0.0'),
  readiness: z.literal('READY'),
  markets: CompareV2MarketsSchema,
});

export type CompareV2Payload = z.infer<typeof CompareV2PayloadSchema>;
export type CompareV2Markets = z.infer<typeof CompareV2MarketsSchema>;

type RpcError = { message?: string } | Error | null;
type RpcResponse = { data: unknown; error: RpcError };
type RpcRequest = PromiseLike<RpcResponse> & {
  abortSignal?: (signal: AbortSignal) => RpcRequest;
};
type CompareV2RpcClient = {
  rpc: (name: 'get_compare_v2_fixture_payload_v3', args: { p_fixture_id: number }) => RpcRequest;
};

export type GetCompareV2PayloadParams = {
  fixtureId: string | number;
  signal?: AbortSignal;
  client?: SupabaseClientType;
};

export async function getCompareV2Payload({
  fixtureId,
  signal,
  client,
}: GetCompareV2PayloadParams): Promise<CompareV2Payload | null> {
  const numericFixtureId = Number(fixtureId);
  if (!Number.isInteger(numericFixtureId) || numericFixtureId <= 0) {
    return null;
  }

  const supabase = (client ?? getSupabaseClient()) as unknown as CompareV2RpcClient;
  let request = supabase.rpc('get_compare_v2_fixture_payload_v3', {
    p_fixture_id: numericFixtureId,
  });
  if (signal && typeof request.abortSignal === 'function') {
    request = request.abortSignal(signal);
  }

  const { data, error } = await request;
  if (error) {
    throw new Error(error.message ?? 'Compare V2 read failed');
  }

  const rows = z
    .array(CompareV2PayloadSchema)
    .max(1)
    .parse(data ?? []);
  return rows[0] ?? null;
}
