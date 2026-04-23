import { track } from '@/core/analytics';

import { calibratePredictionCards } from '../services/calibratorStore';
import {
  generateMatchPredictionCards,
  generatePlayerPredictionCards,
  generateRefereePredictionCards,
  generateTeamPredictionCards,
  sortPredictionCards,
} from '../services/engine';
import { getFixturePredictionCards } from '../services/queries';
import { selectFinalPredictions } from '../services/selector';
import { createSupabaseMock, makeCard } from '../test-utils';
import type { PredictionCard } from '../types';

jest.mock('@/core/analytics', () => ({ track: jest.fn() }));
jest.mock('../services/engine', () => ({
  generateTeamPredictionCards: jest.fn(),
  generatePlayerPredictionCards: jest.fn(),
  generateRefereePredictionCards: jest.fn(),
  generateMatchPredictionCards: jest.fn(),
  sortPredictionCards: jest.fn((cards: PredictionCard[]) => cards),
}));
jest.mock('../services/calibratorStore', () => ({
  calibratePredictionCards: jest.fn(),
}));
jest.mock('../services/selector', () => ({
  selectFinalPredictions: jest.fn(),
}));

const mkPayload = () => ({
  fixtureId: 111,
  leagueId: 39,
  homeTeam: { id: 10, name: 'Home', logo: null },
  awayTeam: { id: 20, name: 'Away', logo: null },
  referee: { id: 77, commonName: 'Ref A' },
});

function makeFixtureTeamPacksRow(partial?: Record<string, unknown>) {
  return {
    fixture_id: 111,
    league_id: 39,
    season_id: 2026,
    fixture_date: '2026-02-10T18:00:00Z',
    fixture_status: 'NS',
    home_team_id: 10,
    away_team_id: 20,
    home_prior_sample_matches: 6,
    home_recent_sample_matches: 4,
    home_prior_shots: 11.8,
    home_recent_shots: 12.4,
    away_prior_sample_matches: 6,
    away_recent_sample_matches: 4,
    away_prior_shots: 10.6,
    away_recent_shots: 9.8,
    referee_id: 77,
    referee_matches_count: 18,
    referee_base_fouls_total: 25,
    referee_base_yellow_cards_total: 4.8,
    referee_base_red_cards_total: 0.3,
    referee_team_adjusted_fouls_total: 24.6,
    referee_team_adjusted_yellow_cards_total: 4.7,
    referee_team_adjusted_red_cards_total: 0.25,
    home_referee_factor_fouls: 1.04,
    home_referee_factor_yellow_cards: 1.08,
    home_referee_factor_red_cards: 1.1,
    away_referee_factor_fouls: 0.96,
    away_referee_factor_yellow_cards: 0.92,
    away_referee_factor_red_cards: 0.9,
    ...partial,
  };
}

function makeFixturePlayerPackRow(partial?: Record<string, unknown>) {
  return {
    fixture_id: 111,
    league_id: 39,
    season_id: 2026,
    home_team_id: 10,
    away_team_id: 20,
    player_id: 501,
    team_id: 10,
    candidate_source: 'lineup',
    is_starter: true,
    is_goalkeeper: false,
    position_group: 'att',
    player_name: 'Home Striker',
    player_image_path: '/players/501.png',
    recent_sample_matches: 5,
    prior_sample_matches: 12,
    recent_expected_minutes: 78,
    prior_shots_per90: 2.4,
    prior_key_passes_per90: 1.1,
    prior_xg_per90: 0.42,
    recent_shots_per90: 2.8,
    recent_key_passes_per90: 1.3,
    recent_xg_per90: 0.5,
    recent_accurate_pass_pct: 81,
    ...partial,
  };
}

function setupPredictiveMocks(cards: PredictionCard[]) {
  (sortPredictionCards as jest.Mock)
    .mockReset()
    .mockImplementation((input: PredictionCard[]) => input);
  (calibratePredictionCards as jest.Mock).mockReset().mockResolvedValue({
    cards,
    stats: {
      total: cards.length,
      calibrated: cards.length,
      fallback: 0,
      missing: 0,
      calibratedPct: 1,
      fallbackRate: 0,
    },
  });
  (selectFinalPredictions as jest.Mock)
    .mockReset()
    .mockImplementation((input: PredictionCard[]) => input);
}

describe('queries fixture flow', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (generateTeamPredictionCards as jest.Mock).mockReset();
    (generatePlayerPredictionCards as jest.Mock).mockReset();
    (generateRefereePredictionCards as jest.Mock).mockReset();
    (generateMatchPredictionCards as jest.Mock).mockReset();
  });

  test('non-final fixture persists diversified emissions and skips settlement', async () => {
    const cards = [
      makeCard({ id: 't-home', scope: 'team', marketKey: 'team_shots', teamId: 10, prob: 0.63 }),
      makeCard({ id: 'p-home', scope: 'player', marketKey: 'player_key_passes', teamId: 10 }),
      makeCard({ id: 'r-ref', scope: 'referee', marketKey: 'ref_match_fouls', prob: 0.58 }),
      makeCard({ id: 'm-total', scope: 'match', marketKey: 'match_total_shots', prob: 0.6 }),
    ];
    (generateTeamPredictionCards as jest.Mock)
      .mockReturnValueOnce([cards[0]])
      .mockReturnValueOnce([]);
    (generatePlayerPredictionCards as jest.Mock).mockReturnValue([cards[1]]);
    (generateRefereePredictionCards as jest.Mock).mockReturnValue([cards[2]]);
    (generateMatchPredictionCards as jest.Mock).mockReturnValue([cards[3]]);
    setupPredictiveMocks(cards);

    const client = createSupabaseMock([
      {
        table: 'fixtures',
        kind: 'maybeSingle',
        data: {
          id: 111,
          league_id: 39,
          season_id: 2026,
          home_team_id: 10,
          away_team_id: 20,
          referee_id: 77,
          date: '2026-02-10T18:00:00Z',
          status: 'NS',
        },
      },
      {
        fn: 'get_prediction_fixture_team_packs',
        kind: 'rpc',
        assert: ({ state }) => {
          expect(state.args).toEqual({ p_fixture_id: 111 });
        },
        data: [makeFixtureTeamPacksRow()],
      },
      {
        fn: 'get_prediction_fixture_player_packs',
        kind: 'rpc',
        assert: ({ state }) => {
          expect(state.args).toEqual({
            p_fixture_id: 111,
            p_prior_match_limit: 28,
            p_recent_match_limit: 10,
          });
        },
        data: [makeFixturePlayerPackRow()],
      },
      { table: 'prediction_emissions', kind: 'then', data: [] },
      {
        table: 'prediction_emissions',
        kind: 'insertSelect',
        assert: ({ state }) => {
          const rows = state.insertValues as Array<{ scope: string }>;
          expect(rows.some((row) => row.scope === 'match')).toBe(true);
          expect(rows.some((row) => row.scope === 'referee')).toBe(true);
        },
        data: [
          { id: 1001, card_id: 't-home' },
          { id: 1002, card_id: 'p-home' },
          { id: 1003, card_id: 'r-ref' },
          { id: 1004, card_id: 'm-total' },
        ],
      },
    ]);

    const out = await getFixturePredictionCards(mkPayload(), { client });
    expect(out).toHaveLength(4);
    expect(out.every((card) => !card.settledOutcome)).toBe(true);
    expect(track).toHaveBeenCalledWith('Leagues.Predictions.Fixture.Success', expect.any(Object));
  });

  test('final fixture settles match and referee scopes separately', async () => {
    const cards = [
      makeCard({ id: 'r-ref', scope: 'referee', marketKey: 'ref_match_fouls', line: 24.5 }),
      makeCard({ id: 'm-total', scope: 'match', marketKey: 'match_total_shots', line: 21.5 }),
    ];
    (generateTeamPredictionCards as jest.Mock).mockReturnValue([]);
    (generatePlayerPredictionCards as jest.Mock).mockReturnValue([]);
    (generateRefereePredictionCards as jest.Mock).mockReturnValue([cards[0]]);
    (generateMatchPredictionCards as jest.Mock).mockReturnValue([cards[1]]);
    setupPredictiveMocks(cards);

    const client = createSupabaseMock([
      {
        table: 'fixtures',
        kind: 'maybeSingle',
        data: {
          id: 111,
          league_id: 39,
          season_id: 2026,
          home_team_id: 10,
          away_team_id: 20,
          referee_id: 77,
          date: '2026-02-10T18:00:00Z',
          status: 'FT',
        },
      },
      {
        fn: 'get_prediction_fixture_team_packs',
        kind: 'rpc',
        data: [makeFixtureTeamPacksRow({ fixture_status: 'FT' })],
      },
      {
        fn: 'get_prediction_fixture_player_packs',
        kind: 'rpc',
        data: [],
      },
      { table: 'prediction_emissions', kind: 'then', data: [] },
      {
        table: 'prediction_emissions',
        kind: 'insertSelect',
        data: [
          { id: 2001, card_id: 'r-ref' },
          { id: 2002, card_id: 'm-total' },
        ],
      },
      {
        table: 'match_statistics',
        kind: 'maybeSingle',
        data: {
          fixture_id: 111,
          shots_home: 12,
          shots_away: 11,
          fouls_home: 13,
          fouls_away: 12,
          yellow_cards_home: 3,
          yellow_cards_away: 2,
          red_cards_home: 0,
          red_cards_away: 0,
        },
      },
      {
        table: 'prediction_settlements',
        kind: 'upsert',
        assert: ({ state }) => {
          const rows = state.upsertValues as Array<{ outcome: string }>;
          expect(rows).toHaveLength(2);
          expect(rows.every((row) => row.outcome === 'win')).toBe(true);
        },
        data: [],
      },
    ]);

    const out = await getFixturePredictionCards(mkPayload(), { client });
    expect(out).toHaveLength(2);
    expect(out[0]?.settledOutcome).toBe('win');
    expect(out[1]?.settledOutcome).toBe('win');
  });
});
