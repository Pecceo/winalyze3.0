import { track } from '@/core/analytics';

import { __queriesInternals } from '../services/queries';
import { createSupabaseMock, makeCard } from '../test-utils';

jest.mock('@/core/analytics', () => ({ track: jest.fn() }));

function makeFixtureTeamPacksRow(partial?: Record<string, unknown>) {
  return {
    fixture_id: 901,
    league_id: 39,
    season_id: 2026,
    fixture_date: '2026-03-01T20:00:00Z',
    fixture_status: 'NS',
    home_team_id: 10,
    away_team_id: 20,
    home_prior_sample_matches: 8,
    home_recent_sample_matches: 5,
    home_prior_xg: 1.3,
    home_recent_attacks: 92,
    home_referee_factor_fouls: 1.1,
    home_referee_factor_yellow_cards: 1.2,
    home_referee_factor_red_cards: 1,
    away_prior_sample_matches: 7,
    away_recent_sample_matches: 4,
    away_prior_xg: 1.1,
    away_recent_crosses: 13,
    away_referee_factor_fouls: 0.95,
    away_referee_factor_yellow_cards: 0.9,
    away_referee_factor_red_cards: 0.85,
    referee_id: 70,
    referee_matches_count: 18,
    referee_base_fouls_total: 24,
    referee_base_yellow_cards_total: 4.8,
    referee_base_red_cards_total: 0.32,
    referee_team_adjusted_fouls_total: 24,
    referee_team_adjusted_yellow_cards_total: 4.75,
    referee_team_adjusted_red_cards_total: 0.3,
    ...partial,
  };
}

function makeFixturePlayerPackRow(partial?: Record<string, unknown>) {
  return {
    fixture_id: 901,
    league_id: 39,
    season_id: 2026,
    home_team_id: 10,
    away_team_id: 20,
    player_id: 11,
    team_id: 10,
    candidate_source: 'lineup',
    is_starter: true,
    is_goalkeeper: false,
    position_group: 'att',
    player_name: 'Home 11',
    player_image_path: '/h11.png',
    recent_sample_matches: 4,
    prior_sample_matches: 12,
    recent_expected_minutes: 79,
    prior_shots_per90: 2.1,
    prior_key_passes_per90: 0.9,
    prior_xg_per90: 0.38,
    recent_shots_per90: 2.6,
    recent_key_passes_per90: 1.2,
    recent_xg_per90: 0.44,
    recent_accurate_pass_pct: 82,
    ...partial,
  };
}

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

  test('fetchFixtureTeamPacksReadModel maps SQL team packs and referee context', async () => {
    const client = createSupabaseMock([
      {
        fn: 'get_prediction_fixture_team_packs',
        kind: 'rpc',
        assert: ({ state }) => {
          expect(state.args).toEqual({ p_fixture_id: 901 });
        },
        data: [makeFixtureTeamPacksRow()],
      },
    ]);

    const out = await __queriesInternals.fetchFixtureTeamPacksReadModel(
      client,
      {
        fixtureId: 901,
        leagueId: 39,
        seasonId: 2026,
        date: '2026-03-01T20:00:00Z',
        status: 'NS',
        homeTeamId: 10,
        awayTeamId: 20,
        refereeId: 70,
        refereeCommonName: 'Marco Di Bello',
      },
      {
        fixtureId: 901,
        leagueId: 39,
        homeTeam: { id: 10, name: 'Home', logo: null },
        awayTeam: { id: 20, name: 'Away', logo: null },
        referee: { id: 70, commonName: 'Marco Di Bello' },
      },
    );

    expect(out.homePack).toMatchObject({
      teamId: 10,
      side: 'home',
      sampleMatches: 5,
      prior: { xg: 1.3 },
      recent: { attacks: 92 },
      refereeFactor: { fouls: 1.1, yellow_cards: 1.2, red_cards: 1 },
    });
    expect(out.awayPack).toMatchObject({
      teamId: 20,
      side: 'away',
      sampleMatches: 4,
      prior: { xg: 1.1 },
      recent: { crosses: 13 },
    });
    expect(out.refereeContext.pack).toMatchObject({
      refereeId: 70,
      refereeName: 'Di Bello',
      matchesCount: 18,
      teamAdjusted: { yellow_cards_total: 4.75 },
    });
    expect(out.refereeContext.teamFactors[10]).toMatchObject({ fouls: 1.1, yellow_cards: 1.2 });
  });

  test('resolveFixturePlayers falls back to per90 rows and keeps role groups', async () => {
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
            player_id: 202,
            team_id: 20,
            saves_per90: 0.1,
            player: { name: 'Away Mid', position_id: 8 },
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

    expect(out).toHaveLength(2);
    expect(out[0]).toMatchObject({
      playerId: 101,
      teamId: 10,
      positionGroup: 'gk',
      playerImagePath: '/gk.png',
    });
    expect(out[1]).toMatchObject({ playerId: 202, teamId: 20, positionGroup: 'mid' });
  });

  test('buildPlayerPacks computes prior/recent and keeps role metadata', async () => {
    const candidates = [
      {
        playerId: 11,
        teamId: 10,
        playerName: 'Home 11',
        playerImagePath: '/h11.png',
        teamName: 'Home',
        isStarter: true,
        isGoalkeeper: false,
        positionGroup: 'att' as const,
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
        expected_assists: 0.4,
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
        successful_dribbles: 4,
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

    expect(out).toHaveLength(1);
    expect(out[0]).toMatchObject({
      playerId: 11,
      positionGroup: 'att',
      playerImagePath: '/h11.png',
      refereeFactor: { fouls: 1.1, yellow_cards: 1.2 },
    });
  });

  test('fetchFixturePlayerPacksReadModel maps rpc player packs and referee factors', async () => {
    const client = createSupabaseMock([
      {
        fn: 'get_prediction_fixture_player_packs',
        kind: 'rpc',
        assert: ({ state }) => {
          expect(state.args).toEqual({
            p_fixture_id: 901,
            p_prior_match_limit: 28,
            p_recent_match_limit: 10,
          });
        },
        data: [makeFixturePlayerPackRow()],
      },
    ]);

    const out = await __queriesInternals.fetchFixturePlayerPacksReadModel(
      client,
      {
        fixtureId: 901,
        leagueId: 39,
        seasonId: 2026,
        date: '2026-03-01T20:00:00Z',
        status: 'NS',
        homeTeamId: 10,
        awayTeamId: 20,
        refereeId: 70,
        refereeCommonName: 'Marco Di Bello',
      },
      {
        teamNameById: { 10: 'Home', 20: 'Away' },
        refereeFactorsByTeam: {
          10: { fouls: 1.1, yellow_cards: 1.2, red_cards: 1 },
          20: { fouls: 0.95, yellow_cards: 0.9, red_cards: 0.85 },
        },
      },
    );

    expect(out.playerPacks).toHaveLength(1);
    expect(out.playerPacks[0]).toMatchObject({
      playerId: 11,
      teamId: 10,
      teamName: 'Home',
      playerImagePath: '/h11.png',
      sampleMatches: 4,
      expectedMinutes: 79,
      priorPer90: { shots: 2.1 },
      recentPer90: { key_passes: 1.2, xg: 0.44 },
      recentPct: { accurate_pass_pct: 82 },
      refereeFactor: { fouls: 1.1, yellow_cards: 1.2 },
    });
  });

  test('fetchFixturePlayerPacksReadModel rejects incoherent rpc rows', async () => {
    const client = createSupabaseMock([
      {
        fn: 'get_prediction_fixture_player_packs',
        kind: 'rpc',
        data: [makeFixturePlayerPackRow({ team_id: 999 })],
      },
    ]);

    await expect(
      __queriesInternals.fetchFixturePlayerPacksReadModel(
        client,
        {
          fixtureId: 901,
          leagueId: 39,
          seasonId: 2026,
          date: '2026-03-01T20:00:00Z',
          status: 'NS',
          homeTeamId: 10,
          awayTeamId: 20,
          refereeId: 70,
          refereeCommonName: 'Marco Di Bello',
        },
        {
          teamNameById: { 10: 'Home', 20: 'Away' },
          refereeFactorsByTeam: {},
        },
      ),
    ).rejects.toMatchObject({
      name: 'PredictionFixturePlayerPacksError',
      code: 'validation-error',
    });
  });

  test('fetchFixtureTeamPacksReadModel rejects incoherent rpc rows', async () => {
    const client = createSupabaseMock([
      {
        fn: 'get_prediction_fixture_team_packs',
        kind: 'rpc',
        data: [makeFixtureTeamPacksRow({ home_team_id: 999 })],
      },
    ]);

    await expect(
      __queriesInternals.fetchFixtureTeamPacksReadModel(
        client,
        {
          fixtureId: 901,
          leagueId: 39,
          seasonId: 2026,
          date: '2026-03-01T20:00:00Z',
          status: 'NS',
          homeTeamId: 10,
          awayTeamId: 20,
          refereeId: 70,
          refereeCommonName: 'Marco Di Bello',
        },
        {
          fixtureId: 901,
          leagueId: 39,
          homeTeam: { id: 10, name: 'Home', logo: null },
          awayTeam: { id: 20, name: 'Away', logo: null },
          referee: { id: 70, commonName: 'Marco Di Bello' },
        },
      ),
    ).rejects.toMatchObject({
      name: 'PredictionFixtureTeamPacksError',
      code: 'validation-error',
    });
  });

  test('resolveRefereeDisplayName keeps surname particles and avoids id-like fallback labels', () => {
    expect(__queriesInternals.resolveRefereeDisplayName('Juan de la Cruz')).toBe('de la Cruz');
    expect(__queriesInternals.resolveRefereeDisplayName('Marco Di Bello')).toBe('Di Bello');
    expect(__queriesInternals.resolveRefereeDisplayName(null)).toBe("L'arbitro");
  });

  test('persistPredictionEmissions handles existing rows, legacy fallback and catch warning', async () => {
    const cards = [
      makeCard({ id: 'c1', scope: 'team', marketKey: 'team_shots', teamId: 10, probRaw: 0.6 }),
      makeCard({ id: 'c2', scope: 'match', marketKey: 'match_total_shots', probRaw: 0.58 }),
    ];

    const client = createSupabaseMock([
      {
        table: 'prediction_emissions',
        kind: 'then',
        data: [{ id: 10, card_id: 'c1' }],
      },
      {
        table: 'prediction_emissions',
        kind: 'insertSelect',
        data: [{ id: 11, card_id: 'c2' }],
      },
    ]);

    const out = await __queriesInternals.persistPredictionEmissions(client, 901, cards);
    expect(out.get('c1')).toBe(10);
    expect(out.get('c2')).toBe(11);
    expect(track).not.toHaveBeenCalledWith(
      'Leagues.Predictions.Persistence.Warning',
      expect.objectContaining({ stage: 'emissions_insert' }),
    );
  });
});
