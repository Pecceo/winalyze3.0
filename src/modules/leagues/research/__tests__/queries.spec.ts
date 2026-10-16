import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { track } from '@/core/analytics';

import {
  ResearchPlayersError,
  mapResearchRpcRows,
  searchResearchPlayers,
} from '../services/queries';
import type { ResearchCategory, ResearchFilters } from '../types';

jest.mock('@/core/analytics', () => ({ track: jest.fn() }));
jest.mock('@/core/logger/logger', () => ({ logger: { error: jest.fn(), warn: jest.fn() } }));

type SupabaseResponse = { data: unknown; error: unknown };
type RpcRequestMock = {
  abortSignal: jest.MockedFunction<(signal: AbortSignal) => RpcRequestMock>;
  then: (
    resolve: (value: SupabaseResponse) => void,
    reject: (reason?: unknown) => void,
  ) => Promise<void>;
};

const createRpcRequest = (response: SupabaseResponse): RpcRequestMock => {
  const request = {} as RpcRequestMock;
  request.abortSignal = jest.fn((_signal: AbortSignal) => request);
  request.then = (resolve: (value: SupabaseResponse) => void, reject: (reason?: unknown) => void) =>
    Promise.resolve(response).then(resolve, reject);
  return request;
};

const createSupabaseMock = (response: SupabaseResponse) => {
  const request = createRpcRequest(response);
  return {
    rpc: jest.fn(() => request),
    request,
  };
};

const createFilters = (overrides: Partial<ResearchFilters> = {}): ResearchFilters => ({
  leagueId: '99',
  seasonId: null,
  category: 'inceppato',
  positionTypeId: 25,
  minMatches: 1,
  minNoEventMatches: 2,
  avgThreshold: 2,
  ...overrides,
});

const createRpcRow = (overrides: Record<string, unknown> = {}) => ({
  player_id: 1,
  player_name: 'P1',
  player_photo_url: null,
  team_id: 597,
  team_name: 'Napoli',
  team_logo_url: 'napoli-logo',
  previous_team_id: 1123,
  previous_team_name: 'Hellas Verona',
  previous_team_logo_url: 'hellas-logo',
  team_history: [
    { id: 1123, name: 'Hellas Verona', logo_url: 'hellas-logo' },
    { id: 597, name: 'Napoli', logo_url: 'napoli-logo' },
  ],
  category_avg: 2.4,
  delay_matches: 2,
  delay_minutes: 170,
  last_fixture_id: 1000,
  last_fixture_date: '2025-01-01T20:45:00',
  last_home_team_id: 100,
  last_home_team_name: 'Team A',
  last_home_team_logo_url: 'logo-a',
  last_away_team_id: 200,
  last_away_team_name: 'Team B',
  last_away_team_logo_url: 'logo-b',
  last_player_team_id: 1123,
  next_fixture_id: 2000,
  next_fixture_date: '2025-04-01T18:30:00',
  next_home_team_id: 597,
  next_home_team_name: 'Napoli',
  next_home_team_logo_url: 'napoli-logo',
  next_away_team_id: 201,
  next_away_team_name: 'Team C',
  next_away_team_logo_url: 'logo-c',
  next_player_team_id: 597,
  ...overrides,
});

describe('mapResearchRpcRows', () => {
  it('maps factual RPC rows into the research result contract', () => {
    const results = mapResearchRpcRows([createRpcRow()]);

    expect(results).toHaveLength(1);
    expect(results[0]).toMatchObject({
      id: '1',
      player: {
        id: 1,
        name: 'P1',
        team: { id: 597, name: 'Napoli' },
        currentTeam: { id: 597, name: 'Napoli' },
        previousTeam: { id: 1123, name: 'Hellas Verona' },
        teamHistory: [
          { id: 1123, name: 'Hellas Verona' },
          { id: 597, name: 'Napoli' },
        ],
      },
      categoryAverage: 2.4,
      delayMatches: 2,
      delayMinutes: 170,
      lastMatch: {
        id: 1000,
        date: '01-01-2025 - 20:45',
        home: { id: 100, name: 'Team A', logoUrl: 'logo-a' },
        away: { id: 200, name: 'Team B', logoUrl: 'logo-b' },
        playerTeamId: 1123,
      },
      nextMatch: {
        id: 2000,
        date: '01-04-2025 - 18:30',
        playerTeamId: 597,
      },
    });
    expect(results[0]?.player.photoUrl).toContain('api.dicebear.com');
    expect(results[0]?.player.team?.logoUrl).toBe('napoli-logo');
  });

  it('sorts results by delay minutes and matches as a client-side safety net', () => {
    const results = mapResearchRpcRows([
      createRpcRow({ player_id: 1, delay_minutes: 90, delay_matches: 3 }),
      createRpcRow({ player_id: 2, delay_minutes: 180, delay_matches: 2 }),
      createRpcRow({ player_id: 3, delay_minutes: 90, delay_matches: 4 }),
    ]);

    expect(results.map((row) => row.id)).toEqual(['2', '3', '1']);
  });

  it('keeps the first canonical row when the RPC repeats a player id', () => {
    const results = mapResearchRpcRows([
      createRpcRow({ player_id: 7, category_avg: 1.0, delay_minutes: 500, delay_matches: 5 }),
      createRpcRow({ player_id: 7, category_avg: 1.8, delay_minutes: 500, delay_matches: 5 }),
      createRpcRow({ player_id: 8, category_avg: 2.0, delay_minutes: 400, delay_matches: 4 }),
    ]);

    expect(results).toHaveLength(2);
    expect(results.find((row) => row.id === '7')?.categoryAverage).toBe(1);
  });

  it('rejects invalid RPC payloads explicitly', () => {
    expect(() => mapResearchRpcRows([createRpcRow({ player_id: 'bad' })])).toThrow(
      ResearchPlayersError,
    );
  });
});

describe('searchResearchPlayers', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('returns empty results for invalid leagueId without calling the RPC', async () => {
    const supabase = createSupabaseMock({ data: [], error: null });

    const results = await searchResearchPlayers(createFilters({ leagueId: 'not-a-number' }), {
      client: supabase as never,
    });

    expect(results).toEqual([]);
    expect(supabase.rpc).not.toHaveBeenCalled();
    expect(track).not.toHaveBeenCalled();
  });

  it('calls search_research_players with the filter contract and maps rows', async () => {
    const abortController = new AbortController();
    const supabase = createSupabaseMock({ data: [createRpcRow()], error: null });

    const results = await searchResearchPlayers(createFilters(), {
      client: supabase as never,
      signal: abortController.signal,
    });

    expect(supabase.rpc).toHaveBeenCalledWith('search_research_players', {
      league_id: 99,
      position_type_id: 25,
      category: 'inceppato',
      min_matches: 1,
      avg_threshold: 2,
      min_no_event_matches: 2,
      limit_count: 100,
    });
    const rpcArgs = (supabase.rpc as jest.Mock).mock.calls[0]?.[1] as Record<string, unknown>;
    expect(rpcArgs).not.toHaveProperty('season_id');
    expect(supabase.request.abortSignal).toHaveBeenCalledWith(abortController.signal);
    expect(results[0]?.delayMinutes).toBe(170);
    expect(track).toHaveBeenCalledWith(
      'Leagues.Research.Search.Success',
      expect.objectContaining({
        leagueId: '99',
        category: 'inceppato',
        count: 1,
      }),
    );
  });

  it.each<ResearchCategory>(['inceppato', 'graziato', 'spento', 'impreciso', 'morbido'])(
    'passes category %s through the RPC whitelist boundary',
    async (category) => {
      const supabase = createSupabaseMock({ data: [], error: null });

      await searchResearchPlayers(createFilters({ category }), { client: supabase as never });

      expect(supabase.rpc).toHaveBeenCalledWith(
        'search_research_players',
        expect.objectContaining({ category }),
      );
    },
  );

  it('passes numeric season ids instead of the no-season null sentinel', async () => {
    const supabase = createSupabaseMock({ data: [], error: null });

    await searchResearchPlayers(createFilters({ seasonId: 2025 }), {
      client: supabase as never,
    });

    expect(supabase.rpc).toHaveBeenCalledWith(
      'search_research_players',
      expect.objectContaining({ season_id: 2025 }),
    );
  });

  it('throws an explicit rpc-error when Supabase returns an RPC failure', async () => {
    const supabase = createSupabaseMock({
      data: null,
      error: { message: 'function failed' },
    });

    await expect(
      searchResearchPlayers(createFilters(), { client: supabase as never }),
    ).rejects.toMatchObject({ code: 'rpc-error' });
  });

  it('throws an explicit validation-error when the RPC shape drifts', async () => {
    const supabase = createSupabaseMock({
      data: [createRpcRow({ delay_minutes: -1 })],
      error: null,
    });

    await expect(
      searchResearchPlayers(createFilters(), { client: supabase as never }),
    ).rejects.toMatchObject({ code: 'validation-error' });
  });
});

describe('research transfer-scope migration', () => {
  it('aggregates season totals and carries historical player teams', () => {
    const baseline = readFileSync(
      join(process.cwd(), 'supabase/migrations/20260822165712_production_schema_baseline.sql'),
      'utf8',
    ).replace(/\r\n/g, '\n');
    const start = baseline.indexOf('CREATE OR REPLACE FUNCTION "public"."search_research_players"');
    const end = baseline.indexOf('\n\nALTER FUNCTION "public"."search_research_players"', start);

    expect(start).toBeGreaterThanOrEqual(0);
    expect(end).toBeGreaterThan(start);
    const sql = baseline.slice(start, end);

    expect(sql).toContain('sum(pgs.matches_played)');
    expect(sql).toContain('sum(pgs.total_shots_on_target)');
    expect(sql).toContain('psm.player_team_id');
    expect(sql).toContain('team_history');
    expect(sql).toContain('last_player_team_id');
    expect(sql).not.toContain('partition by ep.player_id, ep.team_id');
  });
});
