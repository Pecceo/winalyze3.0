import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react-native';
import React, { createElement } from 'react';

import { buildRankFields } from '../constants/statsConfig';
import { usePlayerStatHighlights } from '../hooks/usePlayerStatHighlights';
import type { PlayerStatsRow } from '../types';

const mockRpc = jest.fn();

jest.mock('@/core/supabase', () => ({
  getSupabaseClient: () => ({ rpc: mockRpc }),
  mapSupabaseError: () => ({}),
}));

type WrapperProps = { children: React.ReactNode };
function createWrapper() {
  const qc = new QueryClient({
    defaultOptions: {
      queries: { retry: false, refetchOnWindowFocus: false, refetchOnReconnect: false },
    },
  });
  return function Wrapper({ children }: WrapperProps) {
    return createElement(QueryClientProvider, { client: qc }, children);
  };
}

describe('usePlayerStatHighlights', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockRpc.mockResolvedValue({
      data: buildRankFields('_avg', false).map((field) => ({
        player_id: 1,
        league_id: 10,
        season_id: 2024,
        metric_key: String(field.key),
        value: 1,
        rank: 1,
        sample_size: 50,
        is_goalkeeper_metric: false,
        direction: field.direction,
        scope: 'single',
      })),
      error: null,
    });
  });

  it('returns empty set when league_id is missing', () => {
    const row = { player_id: 1, league_id: null } as PlayerStatsRow;
    const { result } = renderHook(
      () =>
        usePlayerStatHighlights({
          playerId: 1,
          row,
          filter: 'all',
          per90: false,
          isGoalkeeper: false,
        }),
      { wrapper: createWrapper() },
    );

    expect(result.current.highlightedKeys.size).toBe(0);
    expect(result.current.highlightRanks.size).toBe(0);
  });

  it('highlights fields when player is in top 20', async () => {
    const row = { player_id: 1, league_id: 10, season_id: 2024 } as PlayerStatsRow;
    const expected = new Set(buildRankFields('_avg', false).map((f) => f.key));
    const { result } = renderHook(
      () =>
        usePlayerStatHighlights({
          playerId: 1,
          row,
          filter: 'all',
          per90: false,
          isGoalkeeper: false,
        }),
      { wrapper: createWrapper() },
    );

    await waitFor(() => expect(result.current.highlightedKeys).toEqual(expected));
    expect(mockRpc).toHaveBeenCalledTimes(1);
    expect(mockRpc).toHaveBeenCalledWith('get_player_rank_facts', {
      p_player_id: 1,
      p_league_id: 10,
      p_season_id: 2024,
      p_filter: 'all',
      p_per90: false,
      p_is_goalkeeper: false,
      p_top_limit: 20,
    });

    expect(result.current.highlightRanks.size).toBe(expected.size);
    expected.forEach((key) => {
      expect(result.current.highlightRanks.get(key)).toBe(1);
    });
  });

  it('disables highlights in all-competitions scope', async () => {
    const row = { player_id: 1, league_id: 10, season_id: 2024 } as PlayerStatsRow;
    const { result } = renderHook(
      () =>
        usePlayerStatHighlights({
          playerId: 1,
          row,
          filter: 'all',
          per90: false,
          isGoalkeeper: false,
          competitionScope: {
            mode: 'all',
            pairs: [{ leagueId: 10 }],
            cacheKey: 'all:10:any',
          },
        }),
      { wrapper: createWrapper() },
    );

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.highlightedKeys.size).toBe(0);
  });
});

describe('player rank facts typed-metric migration', () => {
  it('filters the selected season before expanding typed metric columns', () => {
    const baseline = readFileSync(
      join(process.cwd(), 'supabase/migrations/20260822165712_production_schema_baseline.sql'),
      'utf8',
    ).replace(/\r\n/g, '\n');
    const start = baseline.indexOf('CREATE OR REPLACE FUNCTION "public"."get_player_rank_facts"');
    const end = baseline.indexOf('\n\nALTER FUNCTION "public"."get_player_rank_facts"', start);

    expect(start).toBeGreaterThanOrEqual(0);
    expect(end).toBeGreaterThan(start);
    const sql = baseline.slice(start, end);

    expect(sql).toContain('cross join lateral');
    expect(sql).toContain('stats.league_id = $1');
    expect(sql).toContain('stats.season_id = $2');
    expect(sql).not.toContain('to_jsonb');
    expect(sql).not.toContain('metric_scope');
    expect(sql).toContain("('passes_avg', stats.passes_avg");
    expect(sql).toContain("('passes_per90', stats.passes_per90");
    expect(baseline).toContain('GRANT ALL ON FUNCTION "public"."get_player_rank_facts"');
  });
});
