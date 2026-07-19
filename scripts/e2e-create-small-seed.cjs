#!/usr/bin/env node
/* eslint-disable @typescript-eslint/no-require-imports, no-console */

const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const SOURCE_DIR = path.join(ROOT, '.tmp', 'e2e-db-copy', 'tables');
const OUT_DIR = path.join(ROOT, '.tmp', 'e2e-small-seed');
const OUT_SQL = path.join(OUT_DIR, 'data-small.sql');
const OUT_LOADER = path.join(OUT_DIR, 'load-small-e2e.ps1');

const PROJECT_REF = 'sxoipzvinbzdwaopjvha';
const PROJECT_URL = 'https://sxoipzvinbzdwaopjvha.supabase.co';
const POOLER_HOST = 'aws-0-eu-west-1.pooler.supabase.com';

const CONTRACT = {
  leagueId: 8,
  seasonId: 25583,
  teamId: 13,
  opponentTeamId: 9,
  playerId: 1826,
  upcomingFixtureId: 19427211,
  completedFixtureId: 19427202,
  refereeId: 15273,
};

const COPY_RE = /^COPY "public"\."([^"]+)" \((.+)\) FROM stdin;$/;

function fail(message) {
  console.error(message);
  process.exit(1);
}

function parseColumns(columnsText) {
  return [...columnsText.matchAll(/"([^"]+)"/g)].map((match) => match[1]);
}

function readTable(table) {
  const filePath = path.join(SOURCE_DIR, `${table}.sql`);
  if (!fs.existsSync(filePath)) {
    fail(`Missing source table dump: ${filePath}`);
  }

  const text = fs.readFileSync(filePath, 'utf8');
  const lines = text.split(/\r?\n/);
  const headerIndex = lines.findIndex((line) => COPY_RE.test(line));
  if (headerIndex === -1) {
    fail(`Cannot find COPY section in ${filePath}`);
  }

  const header = lines[headerIndex];
  const headerMatch = header.match(COPY_RE);
  const tableName = headerMatch[1];
  const columns = parseColumns(headerMatch[2]);
  const rows = [];

  for (let index = headerIndex + 1; index < lines.length; index += 1) {
    const line = lines[index];
    if (line === '\\.') break;
    if (!line) continue;
    rows.push(line);
  }

  const columnIndex = Object.fromEntries(columns.map((column, index) => [column, index]));

  return {
    tableName,
    columns,
    rows,
    columnIndex,
    field(row, column) {
      const index = columnIndex[column];
      if (index === undefined) return null;
      const value = row.split('\t')[index];
      return value === '\\N' ? null : value;
    },
  };
}

function asInt(value) {
  if (value === null || value === undefined || value === '\\N') return null;
  const parsed = Number.parseInt(String(value), 10);
  return Number.isFinite(parsed) ? parsed : null;
}

function asBool(value) {
  return value === 't' || value === 'true';
}

function selectRows(table, predicate) {
  const dump = readTable(table);
  const selected = [];
  for (const row of dump.rows) {
    if (predicate(row, dump)) selected.push(row);
  }
  return { dump, rows: selected };
}

function selectAll(table) {
  return selectRows(table, () => true);
}

function addAll(target, values) {
  for (const value of values) {
    if (value !== null && value !== undefined) target.add(value);
  }
}

function writeCopy(out, table, dump, rows) {
  if (rows.length === 0) return;
  const columns = dump.columns.map((column) => `"${column}"`).join(', ');
  out.push(`COPY "public"."${table}" (${columns}) FROM stdin;`);
  out.push(...rows);
  out.push('\\.');
  out.push('');
}

function writeLoader() {
  const script = `$ErrorActionPreference = "Stop"

function ConvertTo-PlainText($secure) {
  $ptr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure)
  try {
    [Runtime.InteropServices.Marshal]::PtrToStringBSTR($ptr)
  } finally {
    [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($ptr)
  }
}

cd "${ROOT.replaceAll('\\', '\\\\')}"

$destPassword = Read-Host "Password DB DESTINAZIONE winalyze-e2e" -AsSecureString
$destPlain = ConvertTo-PlainText $destPassword
$env:SUPABASE_DB_PASSWORD = $destPlain

npx supabase link --project-ref ${PROJECT_REF}
if ($LASTEXITCODE -ne 0) { throw "Link Supabase E2E fallito" }

$dumpDir = "${path.join(ROOT, '.tmp', 'e2e-db-copy').replaceAll('\\', '\\\\')}"
$seedDir = "${OUT_DIR.replaceAll('\\', '\\\\')}"
$schemaMount = "$($dumpDir):/work"
$seedMount = "$($seedDir):/seed"
$image = "public.ecr.aws/supabase/postgres:17.4.1.048"

docker run --rm -i -e PGPASSWORD="$destPlain" -v "$schemaMount" $image \`
  psql -h ${POOLER_HOST} -p 5432 \`
  -U postgres.${PROJECT_REF} -d postgres \`
  -v ON_ERROR_STOP=1 \`
  -c "CREATE EXTENSION IF NOT EXISTS pg_trgm WITH SCHEMA public; CREATE EXTENSION IF NOT EXISTS unaccent WITH SCHEMA public;"
if ($LASTEXITCODE -ne 0) { throw "Creazione estensioni fallita" }

docker run --rm -i -e PGPASSWORD="$destPlain" -v "$schemaMount" $image \`
  psql -h ${POOLER_HOST} -p 5432 \`
  -U postgres.${PROJECT_REF} -d postgres \`
  -v ON_ERROR_STOP=1 -f /work/schema.sql
if ($LASTEXITCODE -ne 0) { throw "Caricamento schema fallito" }

docker run --rm -i -e PGPASSWORD="$destPlain" -v "$seedMount" $image \`
  psql -h ${POOLER_HOST} -p 5432 \`
  -U postgres.${PROJECT_REF} -d postgres \`
  -v ON_ERROR_STOP=1 -f /seed/data-small.sql
if ($LASTEXITCODE -ne 0) { throw "Caricamento mini dataset fallito" }

$env:SUPABASE_DB_PASSWORD = $null

Write-Host "Mini dataset E2E caricato."
Write-Host "Project URL: ${PROJECT_URL}"
Write-Host "Publishable key: configure EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY outside git."
`;
  fs.writeFileSync(OUT_LOADER, script, 'utf8');
}

function main() {
  if (!fs.existsSync(SOURCE_DIR)) {
    fail(`Missing source dump directory: ${SOURCE_DIR}`);
  }

  fs.mkdirSync(OUT_DIR, { recursive: true });

  const fixturesSelection = selectRows('fixtures', (row, dump) => {
    return (
      asInt(dump.field(row, 'league_id')) === CONTRACT.leagueId &&
      asInt(dump.field(row, 'season_id')) === CONTRACT.seasonId
    );
  });
  const fixtureRows = fixturesSelection.rows;
  const fixtureIds = new Set(
    fixtureRows.map((row) => asInt(fixturesSelection.dump.field(row, 'id'))),
  );
  if (!fixtureIds.has(CONTRACT.upcomingFixtureId)) {
    fail('Mini fixture set does not include E2E_UPCOMING_FIXTURE_ID');
  }
  if (!fixtureIds.has(CONTRACT.completedFixtureId)) {
    fail('Mini fixture set does not include E2E_COMPLETED_FIXTURE_ID');
  }

  const teamIds = new Set([CONTRACT.teamId, CONTRACT.opponentTeamId]);
  for (const row of fixtureRows) {
    addAll(teamIds, [
      asInt(fixturesSelection.dump.field(row, 'home_team_id')),
      asInt(fixturesSelection.dump.field(row, 'away_team_id')),
    ]);
  }

  const selected = new Map();

  function put(table, selection) {
    selected.set(table, selection);
  }

  put('countries', selectAll('countries'));
  put('type', selectAll('type'));
  put('plans', selectAll('plans'));
  put('seasons', selectAll('seasons'));
  put(
    'leagues',
    selectRows('leagues', (row, dump) => asInt(dump.field(row, 'id')) === CONTRACT.leagueId),
  );
  put(
    'league_colors',
    selectRows(
      'league_colors',
      (row, dump) => asInt(dump.field(row, 'league_id')) === CONTRACT.leagueId,
    ),
  );
  put(
    'league_teams',
    selectRows(
      'league_teams',
      (row, dump) => asInt(dump.field(row, 'league_id')) === CONTRACT.leagueId,
    ),
  );

  const leagueTeamRows = selected.get('league_teams').rows;
  for (const row of leagueTeamRows) {
    addAll(teamIds, [asInt(selected.get('league_teams').dump.field(row, 'team_id'))]);
  }

  put(
    'teams',
    selectRows('teams', (row, dump) => teamIds.has(asInt(dump.field(row, 'id')))),
  );
  put(
    'team_colors',
    selectRows('team_colors', (row, dump) => teamIds.has(asInt(dump.field(row, 'team_id')))),
  );
  put('fixtures', fixturesSelection);

  put(
    'standings',
    selectRows('standings', (row, dump) => {
      return (
        asInt(dump.field(row, 'league_id')) === CONTRACT.leagueId &&
        asInt(dump.field(row, 'season_id')) === CONTRACT.seasonId
      );
    }),
  );

  const refereeIds = new Set([CONTRACT.refereeId]);
  for (const row of fixtureRows) {
    addAll(refereeIds, [asInt(fixturesSelection.dump.field(row, 'referee_id'))]);
  }
  put(
    'referees',
    selectRows('referees', (row, dump) => refereeIds.has(asInt(dump.field(row, 'id')))),
  );

  put(
    'team_coaches',
    selectRows('team_coaches', (row, dump) => teamIds.has(asInt(dump.field(row, 'team_id')))),
  );
  const coachIds = new Set(
    selected
      .get('team_coaches')
      .rows.map((row) => asInt(selected.get('team_coaches').dump.field(row, 'coach_id')))
      .filter((id) => id !== null),
  );
  put(
    'coaches',
    selectRows('coaches', (row, dump) => coachIds.has(asInt(dump.field(row, 'id')))),
  );

  put(
    'lineups',
    selectRows('lineups', (row, dump) => fixtureIds.has(asInt(dump.field(row, 'fixture_id')))),
  );
  put(
    'match_statistics',
    selectRows('match_statistics', (row, dump) =>
      fixtureIds.has(asInt(dump.field(row, 'fixture_id'))),
    ),
  );
  put(
    'player_stats_match',
    selectRows('player_stats_match', (row, dump) =>
      fixtureIds.has(asInt(dump.field(row, 'fixture_id'))),
    ),
  );

  const playerIds = new Set([CONTRACT.playerId]);
  for (const table of ['lineups', 'player_stats_match']) {
    const selection = selected.get(table);
    for (const row of selection.rows) {
      addAll(playerIds, [asInt(selection.dump.field(row, 'player_id'))]);
    }
  }

  const playerTeamIds = new Set([CONTRACT.teamId, CONTRACT.opponentTeamId]);
  put(
    'player_general_stats_per90',
    selectRows('player_general_stats_per90', (row, dump) => {
      return (
        asInt(dump.field(row, 'league_id')) === CONTRACT.leagueId &&
        asInt(dump.field(row, 'season_id')) === CONTRACT.seasonId &&
        (playerTeamIds.has(asInt(dump.field(row, 'team_id'))) ||
          asInt(dump.field(row, 'player_id')) === CONTRACT.playerId)
      );
    }),
  );
  for (const row of selected.get('player_general_stats_per90').rows) {
    addAll(playerIds, [
      asInt(selected.get('player_general_stats_per90').dump.field(row, 'player_id')),
    ]);
  }

  put(
    'players',
    selectRows('players', (row, dump) => {
      return (
        playerIds.has(asInt(dump.field(row, 'id'))) ||
        playerTeamIds.has(asInt(dump.field(row, 'team_id')))
      );
    }),
  );

  put(
    'player_general_stats',
    selectRows('player_general_stats', (row, dump) => {
      return (
        asInt(dump.field(row, 'league_id')) === CONTRACT.leagueId &&
        asInt(dump.field(row, 'season_id')) === CONTRACT.seasonId &&
        (playerIds.has(asInt(dump.field(row, 'player_id'))) ||
          playerTeamIds.has(asInt(dump.field(row, 'team_id'))))
      );
    }),
  );

  for (const table of [
    'player_home_stats',
    'player_home_stats_per90',
    'player_away_stats',
    'player_away_stats_per90',
  ]) {
    put(
      table,
      selectRows(table, (row, dump) => {
        return (
          asInt(dump.field(row, 'league_id')) === CONTRACT.leagueId &&
          asInt(dump.field(row, 'season_id')) === CONTRACT.seasonId &&
          (playerIds.has(asInt(dump.field(row, 'player_id'))) ||
            playerTeamIds.has(asInt(dump.field(row, 'team_id'))))
        );
      }),
    );
  }

  put(
    'sidelined',
    selectRows('sidelined', (row, dump) => {
      return (
        playerIds.has(asInt(dump.field(row, 'player_id'))) ||
        playerTeamIds.has(asInt(dump.field(row, 'team_id'))) ||
        fixtureIds.has(asInt(dump.field(row, 'fixture_id')))
      );
    }),
  );

  for (const table of [
    'team_general_stats',
    'team_home_stats',
    'team_away_stats',
    'team_last5_general_stats',
    'team_last5_home_stats',
    'team_last5_away_stats',
    'team_last10_general_stats',
    'team_last10_home_stats',
    'team_last10_away_stats',
  ]) {
    put(
      table,
      selectRows(table, (row, dump) => {
        return (
          asInt(dump.field(row, 'league_id')) === CONTRACT.leagueId &&
          asInt(dump.field(row, 'season_id')) === CONTRACT.seasonId &&
          teamIds.has(asInt(dump.field(row, 'team_id')))
        );
      }),
    );
  }

  put(
    'referee_statistics',
    selectRows('referee_statistics', (row, dump) => {
      return refereeIds.has(asInt(dump.field(row, 'referee_id')));
    }),
  );
  put(
    'referee_team_statistics',
    selectRows('referee_team_statistics', (row, dump) => {
      return (
        refereeIds.has(asInt(dump.field(row, 'referee_id'))) &&
        teamIds.has(asInt(dump.field(row, 'team_id')))
      );
    }),
  );

  put('bookmakers', selectAll('bookmakers'));
  put('markets', selectAll('markets'));

  const oddsCountsByFixture = new Map();
  put(
    'premium_odds',
    selectRows('premium_odds', (row, dump) => {
      const fixtureId = asInt(dump.field(row, 'fixture_id'));
      if (!fixtureIds.has(fixtureId)) return false;
      if (asBool(dump.field(row, 'stopped'))) return false;
      const count = oddsCountsByFixture.get(fixtureId) ?? 0;
      if (count >= 200) return false;
      oddsCountsByFixture.set(fixtureId, count + 1);
      return true;
    }),
  );

  const loadOrder = [
    'countries',
    'type',
    'plans',
    'seasons',
    'leagues',
    'league_colors',
    'teams',
    'team_colors',
    'league_teams',
    'referees',
    'coaches',
    'team_coaches',
    'fixtures',
    'standings',
    'players',
    'lineups',
    'match_statistics',
    'player_stats_match',
    'player_general_stats',
    'player_general_stats_per90',
    'player_home_stats',
    'player_home_stats_per90',
    'player_away_stats',
    'player_away_stats_per90',
    'sidelined',
    'team_general_stats',
    'team_home_stats',
    'team_away_stats',
    'team_last5_general_stats',
    'team_last5_home_stats',
    'team_last5_away_stats',
    'team_last10_general_stats',
    'team_last10_home_stats',
    'team_last10_away_stats',
    'referee_statistics',
    'referee_team_statistics',
    'bookmakers',
    'markets',
    'premium_odds',
  ];

  const truncateTables = loadOrder.map((table) => `"public"."${table}"`).join(', ');
  const out = [
    '\\set ON_ERROR_STOP on',
    `TRUNCATE TABLE ${truncateTables} CASCADE;`,
    'SET session_replication_role = replica;',
    '',
  ];

  for (const table of loadOrder) {
    const selection = selected.get(table);
    if (!selection) continue;
    writeCopy(out, table, selection.dump, selection.rows);
  }

  out.push('SET session_replication_role = origin;');
  out.push('ANALYZE;');
  out.push('');

  fs.writeFileSync(OUT_SQL, out.join('\n'), 'utf8');
  writeLoader();

  console.log(`Wrote ${OUT_SQL}`);
  console.log(`Wrote ${OUT_LOADER}`);
  console.log('Selected row counts:');
  for (const table of loadOrder) {
    const selection = selected.get(table);
    console.log(`  ${table}: ${selection?.rows.length ?? 0}`);
  }
}

main();
