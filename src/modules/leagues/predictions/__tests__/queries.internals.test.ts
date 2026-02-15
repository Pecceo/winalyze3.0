import { track } from '@/core/analytics';

import { __queriesInternals } from '../services/queries';
import { makeCard, createSupabaseMock } from '../test-utils';

jest.mock('@/core/analytics', () => ({ track: jest.fn() }));

describe('queries internals', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('resolveFixtureContext throws when league is not available', async () => {
    const client = createSupabaseMock([
      {
        table: 'fixtures',
        kind: 'maybeSingle',
        data: {
          id: 9001,
          league_id: null,
          season_id: 2026,
          home_team_id: 10,
          away_team_id: 20,
          referee_id: null,
          date: '2026-02-10T18:00:00Z',
          status: 'NS',
        },
      },
    ]);

    await expect(
      __queriesInternals.resolveFixtureContext(client, {
        fixtureId: 9001,
        leagueId: 0,
        homeTeam: { id: 10, name: 'Home', logo: null },
        awayTeam: { id: 20, name: 'Away', logo: null },
        referee: null,
      }),
    ).rejects.toThrow('leagueId not available');
  });

  test('fetchTeamHistoricalAverages aggregates by fixture side', async () => {
    const client = createSupabaseMock([
      {
        table: 'fixtures',
        kind: 'then',
        data: [
          { id: 11, home_team_id: 10, away_team_id: 20, date: '2026-02-01T12:00:00Z' },
          { id: 12, home_team_id: 30, away_team_id: 10, date: '2026-01-25T12:00:00Z' },
          { id: null, home_team_id: 10, away_team_id: 20 },
        ],
      },
      {
        table: 'match_statistics',
        kind: 'then',
        data: [
          {
            fixture_id: 11,
            shots_home: 14,
            shots_away: 8,
            shots_on_target_home: 6,
            shots_on_target_away: 2,
            corners_home: 7,
            corners_away: 3,
            fouls_home: 10,
            fouls_away: 13,
            offsides_home: 2,
            offsides_away: 1,
            yellow_cards_home: 2,
            yellow_cards_away: 4,
            red_cards_home: 0,
            red_cards_away: 1,
            tackles_home: 20,
            tackles_away: 18,
            expected_goals_home: 1.5,
            expected_goals_away: 0.7,
            attacks_home: 90,
            attacks_away: 75,
            dangerous_attacks_home: 36,
            dangerous_attacks_away: 28,
            total_crosses_home: 17,
            total_crosses_away: 11,
            possession_home: 58,
            possession_away: 42,
          },
          {
            fixture_id: 12,
            shots_home: 16,
            shots_away: 9,
            shots_on_target_home: 7,
            shots_on_target_away: 4,
            corners_home: 5,
            corners_away: 4,
            fouls_home: 11,
            fouls_away: 12,
            offsides_home: 2,
            offsides_away: 3,
            yellow_cards_home: 3,
            yellow_cards_away: 1,
            red_cards_home: 0,
            red_cards_away: 0,
            tackles_home: 22,
            tackles_away: 19,
            expected_goals_home: 1.8,
            expected_goals_away: 1.1,
            attacks_home: 95,
            attacks_away: 80,
            dangerous_attacks_home: 38,
            dangerous_attacks_away: 31,
            total_crosses_home: 19,
            total_crosses_away: 13,
            possession_home: 55,
            possession_away: 45,
          },
          { fixture_id: 9999, shots_home: 1, shots_away: 1 },
        ],
      },
    ]);

    const out = await __queriesInternals.fetchTeamHistoricalAverages(client, {
      leagueId: 39,
      seasonId: 2026,
      teamId: 10,
      beforeDateISO: '2026-02-15T00:00:00Z',
      maxMatches: 8,
    });

    expect(out.sampleMatches).toBe(2);
    expect(out.averages.shots).toBe(11.5);
    expect(out.averages.corners).toBe(5.5);
    expect(out.averages.possession_pct).toBe(51.5);
  });

  test('resolveFixturePlayers falls back to per90 rows when lineup is empty', async () => {
    const client = createSupabaseMock([
      { table: 'lineups', kind: 'then', data: [] },
      {
        table: 'player_general_stats_per90',
        kind: 'then',
        data: [
          {
            player_id: 101,
            team_id: 10,
            saves_per90: 0.4,
            player: { display_name: 'GK Home', position_id: 24, image_path: ' /gk.png ' },
          },
          {
            player_id: 101,
            team_id: 10,
            saves_per90: 0.1,
            player: { display_name: 'Dup Home', position_id: 1 },
          },
          {
            player_id: 202,
            team_id: 20,
            saves_per90: 0.1,
            player: { name: 'Away Mid', position_id: 8 },
          },
          {
            player_id: null,
            team_id: 20,
            saves_per90: 0.2,
            player: { name: 'Invalid' },
          },
        ],
      },
    ]);

    const out = await __queriesInternals.resolveFixturePlayers(
      client,
      {
        fixtureId: 901,
        leagueId: 39,
        seasonId: 2026,
        date: '2026-03-01T20:00:00Z',
        status: 'NS',
        homeTeamId: 10,
        awayTeamId: 20,
        refereeId: null,
      },
      { 10: 'Home', 20: 'Away' },
    );

    expect(out).toHaveLength(3);
    expect(out[0]).toMatchObject({
      playerId: 101,
      teamId: 10,
      playerName: 'GK Home',
      isGoalkeeper: true,
      playerImagePath: '/gk.png',
    });
    expect(out[1]).toMatchObject({ playerId: 202, teamId: 20, playerName: 'Away Mid' });
    expect(out[2]).toMatchObject({ playerId: 0, teamId: 20, playerName: 'Invalid' });
  });

  test('buildPlayerPacks computes prior/recent and applies referee factors', async () => {
    const candidates = [
      {
        playerId: 11,
        teamId: 10,
        playerName: 'Home 11',
        playerImagePath: '/h11.png',
        teamName: 'Home',
        isStarter: true,
        isGoalkeeper: false,
      },
      {
        playerId: 21,
        teamId: 20,
        playerName: 'Away 21',
        teamName: 'Away',
        isStarter: true,
        isGoalkeeper: true,
      },
    ];

    const priorRows = [
      {
        player_id: 11,
        player_team_id: 10,
        fixture_id: 1,
        updated_at: '2026-02-10T12:00:00Z',
        minutes_played: 90,
        shots_total: 3,
        passes: 40,
        yellow_cards: 0,
      },
      {
        player_id: 21,
        player_team_id: 20,
        fixture_id: 2,
        updated_at: '2026-02-09T12:00:00Z',
        minutes_played: 90,
        shots_total: 1,
        saves: 4,
      },
    ];

    const recentRows = [
      {
        player_id: 11,
        player_team_id: 10,
        fixture_id: 3,
        updated_at: '2026-02-12T12:00:00Z',
        minutes_played: 80,
        shots_total: 2,
        passes: 36,
        yellow_cards: 1,
      },
      {
        player_id: 21,
        player_team_id: 20,
        fixture_id: 4,
        updated_at: '2026-02-11T12:00:00Z',
        minutes_played: 90,
        shots_total: 1,
        saves: 3,
      },
    ];

    const client = createSupabaseMock([
      {
        table: 'player_stats_match',
        kind: 'then',
        match: ({ state }) => state.limit === 448,
        data: priorRows,
      },
      {
        table: 'player_stats_match',
        kind: 'then',
        match: ({ state }) => state.limit === 160,
        data: recentRows,
      },
    ]);

    const out = await __queriesInternals.buildPlayerPacks(client, {
      context: {
        fixtureId: 901,
        leagueId: 39,
        seasonId: 2026,
        date: '2026-03-01T20:00:00Z',
        status: 'NS',
        homeTeamId: 10,
        awayTeamId: 20,
        refereeId: null,
      },
      candidates,
      refereeFactorsByTeam: {
        10: { fouls: 1.1, yellow_cards: 1.2, red_cards: 1 },
      },
    });

    expect(out).toHaveLength(2);
    expect(out[0]).toMatchObject({
      playerId: 11,
      teamId: 10,
      playerImagePath: '/h11.png',
      refereeFactor: { fouls: 1.1, yellow_cards: 1.2 },
    });
    expect(out[1]).toMatchObject({ playerId: 21, teamId: 20, isGoalkeeper: true });
  });

  test('buildRefereeContext computes team factors from historical referee fixtures', async () => {
    const client = createSupabaseMock([
      {
        table: 'fixtures',
        kind: 'then',
        data: [
          { id: 1001, home_team_id: 10, away_team_id: 33, date: '2026-02-01T10:00:00Z' },
          { id: 1002, home_team_id: 44, away_team_id: 20, date: '2026-01-20T10:00:00Z' },
        ],
      },
      {
        table: 'match_statistics',
        kind: 'then',
        data: [
          {
            fixture_id: 1001,
            fouls_home: 16,
            fouls_away: 9,
            yellow_cards_home: 4,
            yellow_cards_away: 1,
            red_cards_home: 1,
            red_cards_away: 0,
          },
          {
            fixture_id: 1002,
            fouls_home: 10,
            fouls_away: 15,
            yellow_cards_home: 2,
            yellow_cards_away: 5,
            red_cards_home: 0,
            red_cards_away: 1,
          },
        ],
      },
    ]);

    const out = await __queriesInternals.buildRefereeContext(client, {
      fixtureId: 901,
      leagueId: 39,
      seasonId: 2026,
      date: '2026-03-01T20:00:00Z',
      status: 'NS',
      homeTeamId: 10,
      awayTeamId: 20,
      refereeId: 70,
    });

    expect(out.pack).toBeNull();
    expect(out.teamFactors[10]?.fouls).toBe(0.75);
    expect(out.teamFactors[20]?.yellow_cards).toBeLessThan(1);
  });

  test('persistPredictionEmissions handles existing rows, legacy fallback and catch warning', async () => {
    const cards = [
      makeCard({ id: 'c1', scope: 'team', marketKey: 'team_shots', teamId: 10, probRaw: 0.6 }),
      makeCard({ id: 'c2', scope: 'team', marketKey: 'team_corners', teamId: 10, probRaw: 0.58 }),
    ];

    const okClient = createSupabaseMock([
      {
        table: 'prediction_emissions',
        kind: 'then',
        data: [
          { id: 10, card_id: 'c1' },
          { id: null, card_id: 'invalid' },
        ],
      },
      {
        table: 'prediction_emissions',
        kind: 'insertSelect',
        data: null,
        error: { message: 'column "prob_raw" does not exist' },
      },
      {
        table: 'prediction_emissions',
        kind: 'insertSelect',
        data: [{ id: 11, card_id: 'c2' }],
      },
    ]);

    const emissionMap = await __queriesInternals.persistPredictionEmissions(okClient, 901, cards);
    expect(emissionMap.get('c1')).toBe(10);
    expect(emissionMap.get('c2')).toBe(11);

    const catchClient = createSupabaseMock([
      {
        table: 'prediction_emissions',
        kind: 'then',
        assert: () => {
          throw new Error('select failed');
        },
      },
    ]);

    const emptyMap = await __queriesInternals.persistPredictionEmissions(catchClient, 901, cards);
    expect(emptyMap.size).toBe(0);
    expect(track).toHaveBeenCalledWith(
      'Leagues.Predictions.Persistence.Warning',
      expect.objectContaining({ stage: 'emissions_catch' }),
    );
  });

  test('persistPredictionSettlements tracks upsert error and catch branches', async () => {
    const cards = [
      {
        ...makeCard({
          id: 'c1',
          settledOutcome: 'win',
          settledValue: 12,
          direction: 'over',
          line: 9.5,
        }),
        oddsDecimal: 2.1,
      },
      {
        ...makeCard({ id: 'c2', settledOutcome: 'void' }),
        oddsDecimal: 1.8,
      },
      {
        ...makeCard({ id: 'c3', settledOutcome: 'loss' }),
        oddsDecimal: 2.6,
      },
    ];
    const emissionMap = new Map([
      ['c1', 1001],
      ['c2', 1002],
      ['c3', 1003],
    ]);

    const upsertErrorClient = createSupabaseMock([
      {
        table: 'prediction_settlements',
        kind: 'upsert',
        error: { message: 'upsert failed' },
      },
    ]);

    await __queriesInternals.persistPredictionSettlements(
      upsertErrorClient,
      901,
      cards,
      emissionMap,
    );
    expect(track).toHaveBeenCalledWith(
      'Leagues.Predictions.Persistence.Warning',
      expect.objectContaining({ stage: 'settlements_upsert' }),
    );

    const upsertCatchClient = createSupabaseMock([
      {
        table: 'prediction_settlements',
        kind: 'upsert',
        assert: () => {
          throw new Error('crash');
        },
      },
    ]);

    await __queriesInternals.persistPredictionSettlements(
      upsertCatchClient,
      901,
      cards,
      emissionMap,
    );
    expect(track).toHaveBeenCalledWith(
      'Leagues.Predictions.Persistence.Warning',
      expect.objectContaining({ stage: 'settlements_catch' }),
    );

    expect(__queriesInternals.computeProfitPerUnit(cards[0]!)).toBeCloseTo(1.1, 5);
    expect(__queriesInternals.computeProfitPerUnit(cards[1]!)).toBe(0);
    expect(__queriesInternals.computeProfitPerUnit(cards[2]!)).toBe(-1);
    expect(__queriesInternals.shouldFallbackToLegacyEmissionInsert('column prob_cal missing')).toBe(
      true,
    );
    expect(__queriesInternals.shouldFallbackToLegacyEmissionInsert('duplicate key')).toBe(false);
  });

  test('fetchTeamsById and fetchRefereesById normalize names', async () => {
    const client = createSupabaseMock([
      {
        table: 'teams',
        kind: 'then',
        data: [
          { id: 10, name: '   ', logo: '   ' },
          { id: 20, name: 'Team 20', logo: ' /logo.png ' },
          { id: null, name: 'Bad', logo: null },
        ],
      },
      {
        table: 'referees',
        kind: 'then',
        data: [
          { id: 70, common_name: ' Ref A ' },
          { id: 71, common_name: '   ' },
          { id: null, common_name: 'Bad' },
        ],
      },
    ]);

    const teams = await __queriesInternals.fetchTeamsById(client, [10, 20]);
    expect(teams.get(10)).toEqual({ id: 10, name: 'Team 10', logo: null });
    expect(teams.get(20)).toEqual({ id: 20, name: 'Team 20', logo: '/logo.png' });

    const refs = await __queriesInternals.fetchRefereesById(client, [70, 71]);
    expect(refs.get(70)).toBe(' Ref A ');
    expect(refs.get(71)).toBeNull();
  });

  test('runWithConcurrency and fetchFixturePlayerStatsByKey support edge paths', async () => {
    const seen: number[] = [];
    await __queriesInternals.runWithConcurrency([1, 2, 3, 4], 2, async (item: number) => {
      seen.push(item);
    });
    expect(seen.sort((a, b) => a - b)).toEqual([1, 2, 3, 4]);

    const empty = await __queriesInternals.fetchFixturePlayerStatsByKey(
      createSupabaseMock([]),
      {
        fixtureId: 901,
        leagueId: 39,
        seasonId: 2026,
        date: null,
        status: 'FT',
        homeTeamId: 10,
        awayTeamId: 20,
        refereeId: null,
      },
      [makeCard({ scope: 'team' })],
    );
    expect(empty.size).toBe(0);

    const client = createSupabaseMock([
      {
        table: 'player_stats_match',
        kind: 'then',
        data: [
          { player_id: 11, player_team_id: 10, shots_total: 2, minutes_played: 80 },
          { player_id: null, player_team_id: 10, shots_total: 1 },
        ],
      },
    ]);

    const byKey = await __queriesInternals.fetchFixturePlayerStatsByKey(
      client,
      {
        fixtureId: 901,
        leagueId: 39,
        seasonId: 2026,
        date: null,
        status: 'FT',
        homeTeamId: 10,
        awayTeamId: 20,
        refereeId: null,
      },
      [
        makeCard({
          id: 'p1',
          scope: 'player',
          entityId: 11,
          teamId: 10,
          marketKey: 'player_shots',
        }),
      ],
    );

    expect(byKey.get('10:11')).toEqual(
      expect.objectContaining({ player_id: 11, player_team_id: 10, shots_total: 2 }),
    );
  });

  test('settleFinalFixturePredictions resolves outcomes with match and player stats', async () => {
    const cards = [
      makeCard({
        id: 't1',
        scope: 'team',
        marketKey: 'team_shots',
        teamId: 10,
        line: 8.5,
        direction: 'over',
      }),
      makeCard({
        id: 'p1',
        scope: 'player',
        marketKey: 'player_shots',
        entityId: 11,
        teamId: 10,
        line: 1.5,
        direction: 'over',
      }),
    ];

    const client = createSupabaseMock([
      {
        table: 'match_statistics',
        kind: 'maybeSingle',
        data: {
          fixture_id: 901,
          shots_home: 10,
          shots_away: 7,
          shots_on_target_home: 5,
          shots_on_target_away: 2,
          corners_home: 6,
          corners_away: 3,
          fouls_home: 11,
          fouls_away: 13,
          offsides_home: 2,
          offsides_away: 1,
          yellow_cards_home: 2,
          yellow_cards_away: 3,
          red_cards_home: 0,
          red_cards_away: 1,
          tackles_home: 21,
          tackles_away: 18,
          possession_home: 57,
          possession_away: 43,
        },
      },
      {
        table: 'player_stats_match',
        kind: 'then',
        data: [{ player_id: 11, player_team_id: 10, minutes_played: 90, shots_total: 2 }],
      },
    ]);

    const settled = await __queriesInternals.settleFinalFixturePredictions(
      client,
      {
        fixtureId: 901,
        leagueId: 39,
        seasonId: 2026,
        date: null,
        status: 'FT',
        homeTeamId: 10,
        awayTeamId: 20,
        refereeId: null,
      },
      cards,
    );

    expect(settled[0]).toMatchObject({ id: 't1', settledOutcome: 'win' });
    expect(settled[1]).toMatchObject({ id: 'p1', settledOutcome: 'win', settledValue: 2 });
  });
});
