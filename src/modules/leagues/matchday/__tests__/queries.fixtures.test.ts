// File: src/modules/leagues/matchday/__tests__/queries.fixtures.test.ts
// Copre getFixturesByLeagueAndRound e getRoundsByLeague con scenari empty/invalid e id non numerico.

import {
  getFixturesByLeagueAndRound,
  getFixturesByIds,
  getLeagueMatchday,
  getLeagueScheduleIndex,
  getRoundsByLeague,
  type SupabaseClientType,
} from '../services/queries';

jest.mock('@/src/core/analytics', () => ({ track: jest.fn() }));
jest.mock('@/src/core/logger/logger', () => ({
  logger: { warn: jest.fn(), error: jest.fn(), info: jest.fn() },
}));

const { track } = jest.requireMock('@/src/core/analytics') as { track: jest.Mock };

function makeSupabaseMock(responses: Array<{ data?: unknown; error?: unknown }>) {
  let idx = 0;
  const builder = {
    select: () => builder,
    eq: () => builder,
    in: () => builder,
    order: () => Promise.resolve(responses[idx++] ?? { data: [], error: null }),
  } as const;
  return {
    from: () => builder,
  } as const;
}

describe('queries fixtures/rounds', () => {
  beforeEach(() => {
    track.mockClear();
  });

  it('getFixturesByLeagueAndRound traccia Fetch.Empty e InvalidRow se tutte le righe sono invalide', async () => {
    const mockSupabase = makeSupabaseMock([
      {
        data: [{ id: null, league_id: 1, round: 'R1', date: null, status: null }],
      },
    ]);

    const fixtures = await getFixturesByLeagueAndRound('1', 'R1', {
      client: mockSupabase as unknown as SupabaseClientType,
    });

    expect(fixtures).toEqual([]);
    expect(track).toHaveBeenCalledWith('Leagues.Matchday.Fixtures.InvalidRow', expect.any(Object));
    expect(track).toHaveBeenCalledWith('Leagues.Matchday.Fetch.Empty', expect.any(Object));
  });

  it('getFixturesByIds fetches only the requested league, season, and fixture IDs', async () => {
    const inCalls: unknown[][] = [];
    let responseIndex = 0;
    const responses = [
      {
        data: [{
          id: 19736845,
          league_id: 462,
          season_id: 27947,
          stage_id: 55,
          round_id: 2,
          round: '2',
          date: '2026-10-19T18:00:00Z',
          status: 'FT',
          score_home: 1,
          score_away: 0,
          home_team: { id: 10, name: 'Home', logo: null },
          away_team: { id: 11, name: 'Away', logo: null },
        }],
        error: null,
      },
      { data: [], error: null },
    ];
    const builder = {
      select: () => builder,
      eq: () => builder,
      in: (column: string, values: unknown[]) => {
        inCalls.push([column, values]);
        return builder;
      },
      order: () => Promise.resolve(responses[responseIndex++] ?? { data: [], error: null }),
    } as const;
    const client = { from: () => builder };

    const fixtures = await getFixturesByIds('462', '27947', ['19736845'], {
      client: client as unknown as SupabaseClientType,
    });

    expect(fixtures).toMatchObject([{
      id: '19736845',
      season_id: '27947',
      stage_id: '55',
      round_id: '2',
      status: 'FT',
      home_team: { name: 'Home' },
    }]);
    expect(inCalls[0]).toEqual(['id', [19736845]]);
    expect(inCalls[1]).toEqual(['fixture_id', [19736845]]);
  });

  it('getRoundsByLeague ritorna [] se leagueId non è numerico', async () => {
    const result = await getRoundsByLeague('abc', { client: {} as SupabaseClientType });
    expect(result).toEqual([]);
  });

  it('getRoundsByLeague in domestic_cup usa name_round con ordine data crescente', async () => {
    const mockSupabase = makeSupabaseMock([
      {
        data: [
          { round: '5', name_round: 'Quarti di finale', date: '2025-01-10T20:00:00.000Z' },
          { round: '4', name_round: 'Ottavi di finale', date: '2024-12-10T20:00:00.000Z' },
          { round: '5', name_round: 'Quarti di finale', date: '2025-01-11T20:00:00.000Z' },
        ],
      },
    ]);

    const rounds = await getRoundsByLeague('1', {
      client: mockSupabase as unknown as SupabaseClientType,
      mode: 'domestic_cup',
    });

    expect(rounds).toEqual(['Ottavi di finale', 'Quarti di finale']);
  });

  it('aggancia il punteggio dei rigori agli incontri conclusi ai penalty', async () => {
    const mockSupabase = makeSupabaseMock([
      {
        data: [
          {
            id: 19664693,
            league_id: 570,
            round: 'Final',
            name_round: 'Final',
            date: '2026-04-18T19:00:00.000Z',
            status: 'FTP',
            score_home: 2,
            score_away: 2,
            home_team: { id: 10, name: 'Atletico Madrid', logo: null },
            away_team: { id: 11, name: 'Real Sociedad', logo: null },
          },
        ],
      },
      {
        data: [
          { fixture_id: 19664693, participant_id: 10, type: 23, minute: 1 },
          { fixture_id: 19664693, participant_id: 11, type: 23, minute: 2 },
          { fixture_id: 19664693, participant_id: 10, type: 22, minute: 3 },
          { fixture_id: 19664693, participant_id: 11, type: 23, minute: 4 },
        ],
      },
    ]);

    const fixtures = await getFixturesByLeagueAndRound('570', 'Final', {
      client: mockSupabase as unknown as SupabaseClientType,
      mode: 'domestic_cup',
    });

    expect(fixtures[0]?.penaltyShootout).toEqual({ homeScore: 1, awayScore: 2 });
  });

  it('getLeagueMatchday valida il read model RPC con rounds, default e shootout summary', async () => {
    const rpc = jest.fn().mockResolvedValue({
      data: [
        {
          rounds: [{
            season_id: 2026,
            stage_id: 23,
            round_id: 88,
            stage_label: 'Knockout',
            round_label: 'Final',
            round_order: null,
            order_reliable: false,
            sequence_complete: false,
            roster_complete: false,
          }],
          default_round: '2026:23:88',
          selected_round: '2026:23:88',
          fixtures: [
            {
              id: 19664693,
              league_id: 570,
              season_id: 2026,
              stage_id: 23,
              round_id: 88,
              round: 'Final',
              date: '2026-04-18T19:00:00.000Z',
              status: 'FTP',
              score_home: 2,
              score_away: 2,
              home_team: { id: 10, name: 'Atletico Madrid', logo: null },
              away_team: { id: 11, name: 'Real Sociedad', logo: null },
              referee_id: null,
              referee: null,
              penaltyShootout: { homeScore: 1, awayScore: 2 },
            },
          ],
        },
      ],
      error: null,
    });

    const readModel = await getLeagueMatchday('570', {
      client: { rpc } as unknown as SupabaseClientType,
      mode: 'domestic_cup',
      nowISO: '2026-04-18T10:00:00.000Z',
    });

    const windowStart = new Date('2026-04-18T10:00:00.000Z');
    windowStart.setHours(0, 0, 0, 0);
    const windowEnd = new Date(windowStart);
    windowEnd.setDate(windowEnd.getDate() + 1);
    expect(rpc).toHaveBeenCalledWith('get_league_matchday_v2', {
      p_league_id: 570,
      p_mode: 'domestic_cup',
      p_now: '2026-04-18T10:00:00.000Z',
      p_window_start: windowStart.toISOString(),
      p_window_end: windowEnd.toISOString(),
    });
    expect(readModel.rounds).toEqual(['2026:23:88']);
    expect(readModel.roundMetadata['2026:23:88']?.stageLabel).toBe('Knockout');
    expect(readModel.defaultRound).toBe('2026:23:88');
    expect(readModel.fixtures[0]?.penaltyShootout).toEqual({ homeScore: 1, awayScore: 2 });
  });

  it('getLeagueMatchday passa seasonId alla RPC', async () => {
    const rpc = jest.fn().mockResolvedValue({
      data: [{ rounds: [], default_round: null, selected_round: null, fixtures: [] }],
      error: null,
    });

    await getLeagueMatchday('82', {
      client: { rpc } as unknown as SupabaseClientType,
      seasonId: 25646,
      selectedRound: '25646:345:678',
    });

    expect(rpc).toHaveBeenCalledWith(
      'get_league_matchday_v2',
      expect.objectContaining({
        p_league_id: 82,
        p_season_id: 25646,
        p_selected_season_id: 25646,
        p_stage_id: 345,
        p_round_id: 678,
      }),
    );
  });

  it('getLeagueMatchday conserva la stagione nella selezione canonica senza season scope separato', async () => {
    const rpc = jest.fn().mockResolvedValue({
      data: [{ rounds: [], default_round: null, selected_round: null, fixtures: [] }],
      error: null,
    });

    await getLeagueMatchday('82', {
      client: { rpc } as unknown as SupabaseClientType,
      selectedRound: '25646:345:678',
    });

    expect(rpc).toHaveBeenCalledWith('get_league_matchday_v2', expect.objectContaining({
      p_league_id: 82,
      p_selected_season_id: 25646,
      p_stage_id: 345,
      p_round_id: 678,
    }));
    expect(rpc.mock.calls[0]?.[1]).not.toHaveProperty('p_season_id');
  });

  it('getLeagueMatchday rifiuta una stagione selezionata in conflitto con lo scope', async () => {
    const rpc = jest.fn();

    await expect(getLeagueMatchday('82', {
      client: { rpc } as unknown as SupabaseClientType,
      seasonId: 27947,
      selectedRound: '26808:345:678',
    })).rejects.toThrow('Selected matchday season must match the active season scope');
    expect(rpc).not.toHaveBeenCalled();
  });

  it('getLeagueScheduleIndex valida roster e non promuove completezza non attestata', async () => {
    const rpc = jest.fn().mockResolvedValue({
      data: {
        league_id: 636,
        season_id: 26808,
        completeness: 'partial',
        snapshot_as_of: null,
        unassigned_fixture_count: 0,
        fixtures: [{
          fixture_id: 197,
          stage_id: 700,
          round_id: 13,
          kickoff_at: '2026-04-01T18:00:00Z',
          status: 'NS',
          has_kickoff_at: true,
        }],
      },
      error: null,
    });

    const index = await getLeagueScheduleIndex('636', 26808, {
      client: { rpc } as unknown as SupabaseClientType,
    });

    expect(rpc).toHaveBeenCalledWith('get_league_schedule_index_v1', {
      p_league_id: 636,
      p_season_id: 26808,
    });
    expect(index.completeness).toBe('partial');
    expect(index.fixtures[0]?.stage_id).toBe('700');
  });
});
