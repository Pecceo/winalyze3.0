#!/usr/bin/env node

const { createClient } = require('@supabase/supabase-js');

const FINAL_STATUSES = new Set(['FT', 'AET', 'PEN', 'FTP']);

const REQUIRED_TEXT_ENV = [
  'E2E_TEST_EMAIL',
  'E2E_TEST_PASSWORD',
  'E2E_LEAGUE_SEARCH_TEXT',
  'E2E_QUOTES_CONTRACT',
  'E2E_PREDICTIONS_CONTRACT',
];

const REQUIRED_INT_ENV = [
  'E2E_LEAGUE_ID',
  'E2E_TEAM_ID',
  'E2E_OPPONENT_TEAM_ID',
  'E2E_PLAYER_ID',
  'E2E_UPCOMING_FIXTURE_ID',
  'E2E_COMPLETED_FIXTURE_ID',
];

const OPTIONAL_INT_ENV = ['E2E_REFEREE_ID'];

function printUsage() {
  console.log(`Usage: node scripts/e2e-contract-check.cjs [--dry-run]

Required runtime env:
  EXPO_PUBLIC_SUPABASE_URL
  EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY or EXPO_PUBLIC_SUPABASE_ANON_KEY

Required E2E env:
  ${[...REQUIRED_TEXT_ENV, ...REQUIRED_INT_ENV].join('\n  ')}

Optional E2E env:
  ${OPTIONAL_INT_ENV.join('\n  ')}`);
}

function readEnv(name) {
  const value = process.env[name];
  return typeof value === 'string' ? value.trim() : '';
}

function requireText(name) {
  const value = readEnv(name);
  if (!value) {
    throw new Error(`Missing required env ${name}`);
  }
  return value;
}

function optionalInt(name) {
  const value = readEnv(name);
  if (!value) {
    return null;
  }
  const parsed = Number.parseInt(value, 10);
  if (!Number.isInteger(parsed) || parsed <= 0) {
    throw new Error(`Env ${name} must be a positive integer`);
  }
  return parsed;
}

function requireInt(name) {
  const parsed = optionalInt(name);
  if (parsed === null) {
    throw new Error(`Missing required env ${name}`);
  }
  return parsed;
}

function getSupabaseKey() {
  return (
    readEnv('EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY') || readEnv('EXPO_PUBLIC_SUPABASE_ANON_KEY')
  );
}

function assertContractValue(name, value) {
  if (value !== 'non_empty' && value !== 'empty_allowed') {
    throw new Error(`${name} must be "non_empty" or "empty_allowed"`);
  }
}

function normalizeStatus(status) {
  return String(status || '')
    .trim()
    .toUpperCase();
}

function isFinalStatus(status) {
  const normalized = normalizeStatus(status);
  return FINAL_STATUSES.has(normalized) || normalized.startsWith('FT');
}

async function expectNoError(label, request) {
  const { data, error } = await request;
  if (error) {
    throw new Error(`${label} failed: ${error.message}`);
  }
  return data;
}

async function expectSingle(label, request) {
  const data = await expectNoError(label, request);
  if (!data) {
    throw new Error(`${label} returned no rows`);
  }
  return data;
}

function assertNonEmptyArray(label, data) {
  if (!Array.isArray(data) || data.length === 0) {
    throw new Error(`${label} returned no rows`);
  }
}

function createSummary() {
  const quotesContract = requireText('E2E_QUOTES_CONTRACT');
  const predictionsContract = requireText('E2E_PREDICTIONS_CONTRACT');
  assertContractValue('E2E_QUOTES_CONTRACT', quotesContract);
  assertContractValue('E2E_PREDICTIONS_CONTRACT', predictionsContract);

  return {
    url: requireText('EXPO_PUBLIC_SUPABASE_URL'),
    key: getSupabaseKey(),
    email: requireText('E2E_TEST_EMAIL'),
    password: requireText('E2E_TEST_PASSWORD'),
    leagueId: requireInt('E2E_LEAGUE_ID'),
    leagueSearchText: requireText('E2E_LEAGUE_SEARCH_TEXT'),
    teamId: requireInt('E2E_TEAM_ID'),
    opponentTeamId: requireInt('E2E_OPPONENT_TEAM_ID'),
    playerId: requireInt('E2E_PLAYER_ID'),
    upcomingFixtureId: requireInt('E2E_UPCOMING_FIXTURE_ID'),
    completedFixtureId: requireInt('E2E_COMPLETED_FIXTURE_ID'),
    refereeId: optionalInt('E2E_REFEREE_ID'),
    quotesContract,
    predictionsContract,
  };
}

async function main() {
  const args = new Set(process.argv.slice(2));
  if (args.has('--help') || args.has('-h')) {
    printUsage();
    return;
  }

  if (args.has('--dry-run')) {
    printUsage();
    console.log('\nDry run passed. No network calls were made.');
    return;
  }

  const contract = createSummary();
  if (!contract.key) {
    throw new Error(
      'Missing EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY or EXPO_PUBLIC_SUPABASE_ANON_KEY',
    );
  }

  const client = createClient(contract.url, contract.key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const authResult = await client.auth.signInWithPassword({
    email: contract.email,
    password: contract.password,
  });
  if (authResult.error) {
    throw new Error(`E2E account sign-in failed: ${authResult.error.message}`);
  }
  if (!authResult.data.session) {
    throw new Error('E2E account sign-in did not return a session');
  }

  const league = await expectSingle(
    'league lookup',
    client.from('leagues').select('id,name').eq('id', contract.leagueId).maybeSingle(),
  );

  const teamIds = [contract.teamId, contract.opponentTeamId].filter(
    (id, index, ids) => ids.indexOf(id) === index,
  );
  const teams = await expectNoError(
    'team lookup',
    client.from('teams').select('id,name').in('id', teamIds),
  );
  if (!Array.isArray(teams) || teams.length !== teamIds.length) {
    throw new Error('team lookup did not return all required teams');
  }

  const player = await expectSingle(
    'player lookup',
    client
      .from('players')
      .select('id,display_name,team_id')
      .eq('id', contract.playerId)
      .maybeSingle(),
  );
  if (Number(player.team_id) !== contract.teamId) {
    throw new Error('E2E_PLAYER_ID is not linked to E2E_TEAM_ID');
  }

  const upcoming = await expectSingle(
    'upcoming fixture lookup',
    client
      .from('fixtures')
      .select(
        'id,league_id,home_team_id,away_team_id,status,date,season_id,referee_id,round,name_round',
      )
      .eq('id', contract.upcomingFixtureId)
      .maybeSingle(),
  );
  if (Number(upcoming.league_id) !== contract.leagueId) {
    throw new Error('E2E_UPCOMING_FIXTURE_ID is not in E2E_LEAGUE_ID');
  }
  if (isFinalStatus(upcoming.status)) {
    throw new Error('E2E_UPCOMING_FIXTURE_ID has a final status');
  }
  const upcomingRound = String(upcoming.round ?? upcoming.name_round ?? '').trim();
  if (!upcomingRound) {
    throw new Error('E2E_UPCOMING_FIXTURE_ID does not expose a stable round');
  }

  const completed = await expectSingle(
    'completed fixture lookup',
    client
      .from('fixtures')
      .select('id,league_id,home_team_id,away_team_id,status,date,season_id,referee_id')
      .eq('id', contract.completedFixtureId)
      .maybeSingle(),
  );
  if (Number(completed.league_id) !== contract.leagueId) {
    throw new Error('E2E_COMPLETED_FIXTURE_ID is not in E2E_LEAGUE_ID');
  }
  if (!isFinalStatus(completed.status)) {
    throw new Error('E2E_COMPLETED_FIXTURE_ID does not have a final status');
  }

  const searchResults = await expectNoError(
    'home_search_entities',
    client.rpc('home_search_entities', {
      search_text: contract.leagueSearchText,
      limit_count: 10,
    }),
  );
  assertNonEmptyArray('home_search_entities', searchResults);

  const matchday = await expectNoError(
    'get_league_matchday',
    client.rpc('get_league_matchday', {
      p_league_id: contract.leagueId,
      p_selected_round: upcomingRound,
      p_window_start: null,
      p_window_end: null,
      p_mode: 'classic',
    }),
  );
  assertNonEmptyArray('get_league_matchday', matchday);
  if (!Array.isArray(matchday[0].fixtures) || matchday[0].fixtures.length === 0) {
    throw new Error('get_league_matchday returned no fixtures');
  }
  if (!matchday[0].fixtures.some((fixture) => Number(fixture.id) === contract.upcomingFixtureId)) {
    throw new Error('get_league_matchday does not include E2E_UPCOMING_FIXTURE_ID');
  }

  const roster = await expectNoError(
    'get_team_roster',
    client.rpc('get_team_roster', { p_team_id: contract.teamId }),
  );
  assertNonEmptyArray('get_team_roster', roster);
  if (!Array.isArray(roster[0].players) || roster[0].players.length === 0) {
    throw new Error('get_team_roster returned no players');
  }

  const synopsis = await expectNoError(
    'get_player_synopsis_summary',
    client.rpc('get_player_synopsis_summary', {
      p_player_id: contract.playerId,
      p_scope_mode: 'single',
      p_league_ids: [contract.leagueId],
      p_single_league_id: contract.leagueId,
      p_single_season_id: completed.season_id,
    }),
  );
  assertNonEmptyArray('get_player_synopsis_summary', synopsis);
  if (!synopsis[0].overview && !synopsis[0].general_stats) {
    throw new Error('get_player_synopsis_summary returned no synopsis facts');
  }

  const playerForm = await expectNoError(
    'get_player_form_matches',
    client.rpc('get_player_form_matches', {
      p_player_id: contract.playerId,
      p_team_id: contract.teamId,
      p_league_ids: [contract.leagueId],
      p_season_id: completed.season_id,
      p_limit_count: 5,
    }),
  );
  assertNonEmptyArray('get_player_form_matches', playerForm);

  const quotes = await expectNoError(
    'get_league_open_fixtures_with_odds',
    client.rpc('get_league_open_fixtures_with_odds', {
      p_league_id: contract.leagueId,
      p_limit_count: 5,
    }),
  );
  if (contract.quotesContract === 'non_empty') {
    assertNonEmptyArray('get_league_open_fixtures_with_odds', quotes);
  }

  const teamPredictionPacks = await expectNoError(
    'get_prediction_fixture_team_packs',
    client.rpc('get_prediction_fixture_team_packs', {
      p_fixture_id: contract.upcomingFixtureId,
    }),
  );
  const playerPredictionPacks = await expectNoError(
    'get_prediction_fixture_player_packs',
    client.rpc('get_prediction_fixture_player_packs', {
      p_fixture_id: contract.upcomingFixtureId,
      p_recent_match_limit: 10,
      p_prior_match_limit: 28,
    }),
  );
  if (contract.predictionsContract === 'non_empty') {
    assertNonEmptyArray('get_prediction_fixture_team_packs', teamPredictionPacks);
    assertNonEmptyArray('get_prediction_fixture_player_packs', playerPredictionPacks);
  }

  if (contract.refereeId !== null) {
    await expectSingle(
      'referee lookup',
      client.from('referees').select('id,common_name').eq('id', contract.refereeId).maybeSingle(),
    );
    const referees = await expectNoError(
      'referees_by_league',
      client.rpc('referees_by_league', { league_id: contract.leagueId }),
    );
    if (
      !Array.isArray(referees) ||
      !referees.some((row) => Number(row.id) === contract.refereeId)
    ) {
      throw new Error('E2E_REFEREE_ID is not returned by referees_by_league');
    }
  }

  await client.auth.signOut();

  console.log('E2E data/account contract check passed.');
  console.log(
    JSON.stringify(
      {
        league_id: league.id,
        team_id: contract.teamId,
        opponent_team_id: contract.opponentTeamId,
        player_id: contract.playerId,
        upcoming_fixture_id: contract.upcomingFixtureId,
        completed_fixture_id: contract.completedFixtureId,
        referee_checked: contract.refereeId !== null,
        quotes_contract: contract.quotesContract,
        predictions_contract: contract.predictionsContract,
      },
      null,
      2,
    ),
  );
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
