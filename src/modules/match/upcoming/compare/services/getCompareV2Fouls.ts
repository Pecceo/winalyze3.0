import { z } from 'zod';

import { getSupabaseClient, mapSupabaseError, type SupabaseClientType } from '@/core/supabase';


const FAILED_WAVE2_MARKETS = new Set([
  'shots',
  'shots_on_target',
  'shotsTotal',
  'shotsOnTarget',
  'corners',
  'saves',
  'offsides',
]);

const FoulsMarketSchema = z.object({
  selector_id: z.literal('fouls'),
  family: z.literal('FOULS_FT'),
  period: z.literal('FT'),
  scope: z.literal('match'),
  status: z.literal('READY'),
  provenance_hash: z.string().regex(/^[0-9a-f]{64}$/),
  package_hash: z.literal('009a6fd9d3cc7f06777e18194a637f4554ccb09b4a16c9bdfaeb5d6f7faa1845'),
  expected_home: z.number().nonnegative(),
  expected_away: z.number().nonnegative(),
  expected_total: z.number().nonnegative(),
  line: z.number().min(0.5),
  over_percent: z.number().min(0).max(100),
  under_percent: z.number().min(0).max(100),
});

const PayloadSchema = z
  .object({
    fixture_id: z.number().int().positive(),
    serving_contract_version: z.literal('3.0.0'),
    readiness: z.literal('READY'),
    markets: z.record(z.string(), z.unknown()),
  })
  .superRefine((value, context) => {
    for (const market of Object.keys(value.markets)) {
      if (FAILED_WAVE2_MARKETS.has(market)) {
        context.addIssue({
          code: 'custom',
          message: `Non-certified Wave 2 market exposed: ${market}`,
          path: ['markets', market],
        });
      }
    }
  });

export type CompareV2FoulsMarket = z.infer<typeof FoulsMarketSchema>;

type RpcError = { code?: string; message?: string; status?: number } | Error | null;
type RpcResponse = { data: unknown; error: RpcError };
type RpcRequest = PromiseLike<RpcResponse> & {
  abortSignal?: (signal: AbortSignal) => RpcRequest;
};

export type GetCompareV2FoulsParams = {
  fixtureId: string;
  signal?: AbortSignal;
  client?: SupabaseClientType;
};

function normalizeRows(data: unknown): unknown[] {
  if (Array.isArray(data)) return data;
  if (data === null || data === undefined) return [];
  return [data];
}

export async function getCompareV2Fouls(
  params: GetCompareV2FoulsParams,
): Promise<CompareV2FoulsMarket | null> {
  const fixtureId = Number(params.fixtureId);
  if (!Number.isInteger(fixtureId) || fixtureId <= 0) return null;
  const client = params.client ?? getSupabaseClient();
  const rpc = (client as unknown as {
    rpc: (name: string, args: { p_fixture_id: number }) => RpcRequest;
  }).rpc('get_compare_v2_fixture_payload_v3', { p_fixture_id: fixtureId });
  const request = params.signal && typeof rpc.abortSignal === 'function'
    ? rpc.abortSignal(params.signal)
    : rpc;
  const { data, error } = await request;
  if (error) {
    const mapped = mapSupabaseError(error);
    throw new Error(`get_compare_v2_fixture_payload_v3: ${mapped.code}`);
  }
  const rows = normalizeRows(data);
  if (rows.length === 0) return null;
  if (rows.length !== 1) throw new Error('get_compare_v2_fixture_payload_v3: ambiguous payload');
  const payload = PayloadSchema.parse(rows[0]);
  if (payload.fixture_id !== fixtureId) {
    throw new Error('get_compare_v2_fixture_payload_v3: fixture mismatch');
  }
  const fouls = FoulsMarketSchema.parse(payload.markets.fouls);
  const expectedLine = Math.max(0.5, Math.floor(fouls.expected_home + fouls.expected_away) + 0.5);
  if (Math.abs(fouls.expected_total - (fouls.expected_home + fouls.expected_away)) > 1e-9) {
    throw new Error('get_compare_v2_fixture_payload_v3: expected total mismatch');
  }
  if (fouls.line !== expectedLine) {
    throw new Error('get_compare_v2_fixture_payload_v3: dynamic line mismatch');
  }
  if (Math.abs(fouls.over_percent + fouls.under_percent - 100) > 1e-7) {
    throw new Error('get_compare_v2_fixture_payload_v3: probability mass mismatch');
  }
  return fouls;
}
