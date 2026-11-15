import type { SupabaseClientType } from '@/core/supabase';

import {
  getLeagueHeaderReadModel,
  getMatchHeaderReadModel,
  getPlayerHeaderReadModel,
  getTeamHeaderReadModel,
} from '../services';

function createClient(
  data: unknown,
  error: unknown = null,
  rawEvents: unknown[] | null = null,
  league: { current_season_id: number | null } | null = null,
) {
  const rpc = jest.fn().mockResolvedValue({ data, error });
  const order = jest.fn().mockResolvedValue({ data: rawEvents, error: null });
  const inFilter = jest.fn(() => ({ order }));
  const maybeSingle = jest.fn().mockResolvedValue({ data: league, error: null });
  const eq = jest.fn(() => ({ in: inFilter, maybeSingle }));
  const select = jest.fn(() => ({ eq }));
  const from = jest.fn(() => ({ select }));
  return { client: { rpc, from } as unknown as SupabaseClientType, from, rpc };
}

describe('route header read models', () => {
  it('loads team header facts through get_team_header', async () => {
    const { client, rpc } = createClient([
      {
        team: {
          id: 10,
          name: 'Inter',
          logo: 'logo.png',
          founded: 1908,
          city: 'Milano',
          venue_name: 'San Siro',
          venue_capacity: 80018,
          league_id: 1,
          leagueName: null,
          leaguePosition: null,
          primaryColor: '#0057b8',
          secondaryColor: '#000000',
          textColor: '#ffffff',
          country: { name: 'Italy', flag_image: 'it.png' },
        },
        competition_options: [
          {
            leagueId: 1,
            leagueName: 'Serie A',
            seasonId: 2026,
            seasonName: '2025/2026',
            subType: 'domestic',
            leaguePosition: 2,
          },
          {
            leagueId: 1371,
            leagueName: 'Hidden',
            seasonId: 2026,
            seasonName: '2025/2026',
            subType: 'domestic',
            leaguePosition: 1,
          },
        ],
      },
    ]);

    const result = await getTeamHeaderReadModel('10', undefined, client);

    expect(rpc).toHaveBeenCalledWith('get_team_header', { p_team_id: 10 });
    expect(result?.teamData.primaryColor).toBe('#0057b8');
    expect(result?.competitionOptions).toEqual([
      {
        leagueId: 1,
        leagueName: 'Serie A',
        seasonId: 2026,
        seasonName: '2025/2026',
        subType: 'domestic',
        leaguePosition: 2,
      },
    ]);
  });

  it('loads player header facts through get_player_header', async () => {
    const { client, rpc } = createClient([
      {
        player: {
          id: 7,
          display_name: 'Ada Lovelace',
          image_path: null,
          captain: true,
          country: { name: 'England', flag_image: 'gb.png' },
          position: { id: 8, name: 'MID' },
          detailed_position: { id: 9, name: 'AM' },
          jersey: '10',
          date_of_birth: '1815-12-10',
          start: null,
          end: null,
          height: 170,
          weight: 60,
          team: {
            id: 10,
            logo: 'team.png',
            name: 'Analytical FC',
            shortCode: 'AFC',
            primaryColor: '#111111',
            textColor: '#ffffff',
          },
        },
        competition_options: [
          {
            leagueId: 2,
            leagueName: 'Cup',
            seasonId: null,
            seasonName: null,
            subType: 'domestic_cup',
          },
        ],
      },
    ]);

    const result = await getPlayerHeaderReadModel(7, undefined, client);

    expect(rpc).toHaveBeenCalledWith('get_player_header', { p_player_id: 7 });
    expect(result?.playerData.team?.primaryColor).toBe('#111111');
    expect(result?.playerData.position).toEqual({ name: 'MID' });
    expect(result?.competitionOptions).toEqual([
      {
        leagueId: 2,
        leagueName: 'Cup',
        seasonName: null,
        subType: 'domestic_cup',
        leaguePosition: null,
      },
    ]);
  });

  it('loads league header facts and season options through the season read model', async () => {
    const { client, rpc } = createClient([
      {
        league: {
          id: '1',
          name: 'Serie A',
          country: 'Italy',
          logo: 'league.png',
          countryFlag: 'it.png',
          subType: 'domestic',
          currentSeasonName: '2025/2026',
          season: 2026,
          startingAt: '2025-08-01',
          endingAt: '2026-05-30',
          lastUpdated: '2026-04-25',
          backgroundColor: '#ffffff',
          textColor: '#000000',
        },
        season_options: [
          {
            id: 2026,
            name: '2025/2026',
            current: true,
            startingAt: '2025-08-01',
            endingAt: '2026-05-30',
          },
        ],
      },
    ]);

    const result = await getLeagueHeaderReadModel(1, undefined, client);

    expect(rpc).toHaveBeenCalledWith('get_league_header_season_read_model', {
      p_league_id: 1,
      p_season_id: null,
    });
    expect(result?.leagueData.countryFlag).toBe('it.png');
    expect(result?.seasonOptions).toEqual([
      {
        id: 2026,
        name: '2025/2026',
        current: true,
        startingAt: '2025-08-01',
        endingAt: '2026-05-30',
      },
    ]);
    // payload legacy senza arricchimento -> campi nuovi null
    expect(result?.leagueData.leader).toBeNull();
    expect(result?.leagueData.progress).toBeNull();
  });

  it('passes through enriched league header facts (leader/scorer/progress)', async () => {
    const { client } = createClient([
      {
        season_options: [{ id: 26781, name: '2026', current: true }],
        league: {
          id: '444',
          name: 'Eliteserien',
          country: 'Norway',
          logo: 'league.png',
          countryFlag: 'no.png',
          subType: 'domestic',
          currentSeasonName: '2026',
          season: 26781,
          startingAt: '2026-03-28',
          endingAt: '2026-11-30',
          lastUpdated: null,
          backgroundColor: '#003a70',
          textColor: '#ffffff',
          teamsCount: 16,
          leader: { teamId: '321', name: 'Viking', logo: 'viking.png', points: 27, played: 10 },
          topScorer: { playerId: '15061513', name: 'Kasper Høgh', image: 'kh.png', goals: 7 },
          progress: {
            playedMatches: 89,
            totalMatches: 240,
            currentRound: 13,
            totalRounds: 30,
            avgGoals: 2.94,
          },
        },
      },
    ]);

    const result = await getLeagueHeaderReadModel(444, undefined, client);

    expect(result?.leagueData.leader?.name).toBe('Viking');
    expect(result?.leagueData.leader?.points).toBe(27);
    expect(result?.leagueData.topScorer?.goals).toBe(7);
    expect(result?.leagueData.progress?.currentRound).toBe(13);
    expect(result?.leagueData.teamsCount).toBe(16);
  });

  it('requests a selected historical season', async () => {
    const { client, rpc } = createClient([
      {
        league: {
          id: '444',
          name: 'Eliteserien',
          country: 'Norway',
          logo: null,
          countryFlag: null,
          currentSeasonName: '2025',
          season: 24971,
        },
        season_options: [{ id: 24971, name: '2025', current: false }],
      },
    ]);

    const result = await getLeagueHeaderReadModel(444, undefined, client, 24971);

    expect(rpc).toHaveBeenCalledWith('get_league_header_season_read_model', {
      p_league_id: 444,
      p_season_id: 24971,
    });
    expect(result?.leagueData.season).toBe(24971);
  });

  it.each([
    [25682, 25682], // valid canonical reference wins even when it has ended
    [null, 28203],
    [999999, 28203], // absent or foreign reference is outside the eligible set
  ])(
    'resolves canonical season %s as %s without rewriting current flags',
    async (canonical, expected) => {
      const options = [
        { id: 28203, name: '2026/2027', current: true, startingAt: '2026-08-14' },
        { id: 25682, name: '2025/2026', current: true, startingAt: '2025-08-08' },
      ];
      const payload = (season: number) => [
        {
          league: { id: '600', name: 'Super Lig', country: 'Turkey', season },
          season_options: options,
        },
      ];
      const { client, rpc } = createClient(payload(25682), null, null, {
        current_season_id: canonical,
      });
      rpc
        .mockResolvedValueOnce({ data: payload(25682), error: null })
        .mockResolvedValueOnce({ data: payload(expected), error: null });
      const result = await getLeagueHeaderReadModel(600, undefined, client);
      expect(result?.leagueData.season).toBe(expected);
      expect(result?.seasonOptions.map((option) => option.current)).toEqual([true, true]);
      expect(rpc).toHaveBeenCalledTimes(expected === 25682 ? 1 : 2);
    },
  );

  it('returns unavailable when no usable season exists', async () => {
    const { client } = createClient([
      { league: { id: '8', name: 'League', country: 'England', season: 99 }, season_options: [] },
    ]);
    expect(await getLeagueHeaderReadModel(8, undefined, client)).toBeNull();
  });

  it('rejects silent RPC substitution of an explicitly requested season', async () => {
    const { client } = createClient([
      {
        league: { id: '8', name: 'League', country: 'England', season: 2 },
        season_options: [{ id: 1, name: '2025', current: false }],
      },
    ]);
    await expect(getLeagueHeaderReadModel(8, undefined, client, 1)).rejects.toThrow(
      'different league or season',
    );
  });

  it('rejects an already aborted league request before starting any reads', async () => {
    const controller = new AbortController();
    controller.abort();
    const { client, rpc, from } = createClient(null);

    await expect(getLeagueHeaderReadModel(8, controller.signal, client)).rejects.toMatchObject({
      name: 'AbortError',
    });
    expect(rpc).not.toHaveBeenCalled();
    expect(from).not.toHaveBeenCalled();
  });

  it.each([false, true])(
    'rejects a late league response after abort (fallback request: %s)',
    async (fallback) => {
      const payload = (season: number) => [
        {
          league: { id: '8', name: 'League', country: 'England', season },
          season_options: [
            { id: 1, name: '2025', current: true },
            { id: 2, name: '2026', current: false },
          ],
        },
      ];
      const { client, rpc } = createClient(payload(1), null, null, {
        current_season_id: fallback ? 2 : 1,
      });
      let resolveRead!: (response: { data: ReturnType<typeof payload>; error: null }) => void;
      let markStarted!: () => void;
      const pending = new Promise((resolve) => {
        resolveRead = resolve;
      });
      const started = new Promise<void>((resolve) => {
        markStarted = resolve;
      });
      if (fallback) rpc.mockResolvedValueOnce({ data: payload(1), error: null });
      rpc.mockImplementationOnce(() => {
        markStarted();
        return pending;
      });
      const controller = new AbortController();
      const request = getLeagueHeaderReadModel(8, controller.signal, client);
      await started;
      controller.abort();
      resolveRead({ data: payload(fallback ? 2 : 1), error: null });

      await expect(request).rejects.toMatchObject({ name: 'AbortError' });
      expect(rpc).toHaveBeenCalledTimes(fallback ? 2 : 1);
    },
  );

  it('loads final match header facts through get_match_header', async () => {
    const { client, rpc } = createClient([
      {
        match: {
          id: 99,
          status: 'FT',
          date: '2026-04-25T19:45:00Z',
          league_id: 1,
          season_id: 2027,
          home_team_id: 10,
          away_team_id: 11,
          referee_id: 3,
          round: 'Round 1',
          name_round: null,
          score_home: 2,
          score_away: 1,
          home_team: { id: 10, name: 'Home', logo: 'h.png', venue_name: 'Home Ground' },
          away_team: { id: 11, name: 'Away', logo: 'a.png', venue_name: null },
          referee: { common_name: 'Ref Name' },
          league: {
            id: 1,
            name: 'League',
            season: 2026,
            current_season_name: '2025/2026',
            sub_type: 'domestic',
          },
        },
        events: {
          home: [
            {
              id: 1,
              type: 14,
              name: 'Scorer',
              display_name: 'Scorer',
              minute: '10, 20',
              player_id: 5,
            },
          ],
          away: [],
        },
        penalty_shootout: {
          home: [
            {
              id: 2,
              player_id: 5,
              playerName: 'Scorer',
              team_id: 10,
              order: 90,
              teamAttemptNumber: 1,
              scored: true,
            },
          ],
          away: [],
        },
      },
    ]);

    const result = await getMatchHeaderReadModel(99, undefined, client);

    expect(rpc).toHaveBeenCalledWith('get_match_header', { p_match_id: 99 });
    expect(result?.matchData.home_team?.venue_name).toBe('Home Ground');
    expect(result?.matchData.season_id).toBe(2027);
    expect(result?.matchEvents.home).toHaveLength(1);
    expect(result?.penaltyShootout.home[0]?.scored).toBe(true);
  });

  it('repairs final scorer sides from raw participant ids when RPC scorer totals conflict with fixture score', async () => {
    const { client, from } = createClient(
      [
        {
          match: {
            id: 19635972,
            status: 'FT',
            date: '2026-05-31T12:00:00Z',
            league_id: 573,
            season_id: 26806,
            home_team_id: 2535,
            away_team_id: 2353,
            referee_id: null,
            round: '10',
            name_round: '10',
            score_home: 3,
            score_away: 2,
            home_team: { id: 2535, name: 'Hacken', logo: 'h.png', venue_name: 'Arena' },
            away_team: { id: 2353, name: 'Hammarby', logo: 'a.png', venue_name: null },
            referee: null,
            league: {
              id: 573,
              name: 'Allsvenskan',
              season: 26806,
              current_season_name: '2026',
              sub_type: 'domestic',
            },
          },
          events: {
            home: [
              { id: 3, type: 16, name: 'Home One', display_name: 'Home One', minute: '48' },
              { id: 5, type: 14, name: 'Home Two', display_name: 'Home Two', minute: '79' },
            ],
            away: [
              { id: 1, type: 14, name: 'Away One', display_name: 'Away One', minute: '9, 39' },
              { id: 4, type: 14, name: 'Wrong Away', display_name: 'Wrong Away', minute: '55' },
            ],
          },
          penalty_shootout: { home: [], away: [] },
        },
      ],
      null,
      [
        {
          id: 1,
          type: 14,
          minute: 9,
          player_id: 101,
          participant_id: 2353,
          player: { name: 'Away One', display_name: 'Away One', team_id: 2353 },
        },
        {
          id: 2,
          type: 14,
          minute: 39,
          player_id: 101,
          participant_id: 2353,
          player: { name: 'Away One', display_name: 'Away One', team_id: 2353 },
        },
        {
          id: 3,
          type: 16,
          minute: 48,
          player_id: 201,
          participant_id: 2535,
          player: { name: 'Home One', display_name: 'Home One', team_id: 2535 },
        },
        {
          id: 4,
          type: 14,
          minute: 55,
          player_id: 202,
          participant_id: 2535,
          player: { name: 'Home Two', display_name: 'Home Two', team_id: 58 },
        },
        {
          id: 5,
          type: 14,
          minute: 79,
          player_id: 203,
          participant_id: 2535,
          player: { name: 'Home Three', display_name: 'Home Three', team_id: 2535 },
        },
      ],
    );

    const result = await getMatchHeaderReadModel(19635972, undefined, client);

    expect(from).toHaveBeenCalledWith('events');
    expect(result?.matchEvents.home.map((event) => event.display_name)).toEqual([
      'Home One',
      'Home Two',
      'Home Three',
    ]);
    expect(result?.matchEvents.away[0]?.minute).toBe('9, 39');
  });

  it('keeps upcoming match event buckets empty', async () => {
    const { client } = createClient([
      {
        match: {
          id: 100,
          status: 'NS',
          date: '2026-04-26T19:45:00Z',
          league_id: 1,
          home_team_id: 10,
          away_team_id: 11,
          referee_id: null,
          round: null,
          name_round: null,
          score_home: null,
          score_away: null,
          home_team: { id: 10, name: 'Home', logo: null, venue_name: null },
          away_team: { id: 11, name: 'Away', logo: null, venue_name: null },
          referee: null,
          league: null,
        },
        events: {
          home: [
            { id: 1, type: 14, name: 'Future?', display_name: 'Future?', minute: 1, player_id: 5 },
          ],
          away: [],
        },
        penalty_shootout: {
          home: [
            {
              id: 2,
              player_id: 5,
              playerName: 'Future?',
              team_id: 10,
              order: 1,
              teamAttemptNumber: 1,
              scored: true,
            },
          ],
          away: [],
        },
      },
    ]);

    const result = await getMatchHeaderReadModel(100, undefined, client);

    expect(result?.matchEvents).toEqual({ home: [], away: [] });
    expect(result?.penaltyShootout).toEqual({ home: [], away: [] });
  });

  it('rejects query errors explicitly', async () => {
    const { client } = createClient(null, { message: 'permission denied' });

    await expect(getLeagueHeaderReadModel(1, undefined, client)).rejects.toThrow(
      'get_league_header_season_read_model: permission denied',
    );
  });
});
