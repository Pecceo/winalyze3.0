'use strict';

const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const { prepareHistoryOnlyProject } = require('./prepare-history-only-migrations.cjs');

function hash(contents) {
  return crypto.createHash('sha256').update(contents).digest('hex');
}

function prepareFixture(data, options = {}) {
  return prepareHistoryOnlyProject({
    repoRoot: data.root,
    outputDir: data.output,
    expectedLedgerHash: data.expectedLedgerHash,
    expectedHistoryOnlyExclusions: [{ filename: 'pending-only.test.sql', requires_pending_versions: ['20261102000000'] }],
    ...options,
  });
}

function fixture(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'history-replay-fixture-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const migrations = path.join(root, 'supabase', 'migrations');
  const preconditionDir = path.join(root, 'supabase', 'migration-recovery', 'environmental-preconditions');
  fs.mkdirSync(migrations, { recursive: true });
  fs.mkdirSync(preconditionDir, { recursive: true });
  fs.writeFileSync(path.join(root, 'supabase', 'config.toml'), 'project_id = "fixture"\n');
  fs.writeFileSync(path.join(root, 'supabase', 'roles.sql'), '-- no secret provisioning\n');
  const testsDir = path.join(root, 'supabase', 'tests', 'database');
  fs.mkdirSync(testsDir, { recursive: true });
  fs.writeFileSync(path.join(testsDir, 'pending-only.test.sql'), 'select 1;\n');
  fs.writeFileSync(path.join(testsDir, 'common.test.sql'), 'select 2;\n');
  fs.writeFileSync(path.join(testsDir, 'replay-mode-manifest.json'), JSON.stringify({
    schema_version: 1,
    history_only_exclusions: [{
      filename: 'pending-only.test.sql',
      requires_pending_versions: ['20261102000000'],
      reason: 'Requires the fixture pending migration.',
    }],
  }));
  const appliedFile = '20261101000000_applied.sql';
  const pendingFile = '20261102000000_pending.sql';
  fs.writeFileSync(path.join(migrations, appliedFile), 'select 1;\n');
  fs.writeFileSync(path.join(migrations, pendingFile), 'select 2;\n');
  const observation = {
    project_ref: 'qxzlnjjzvljtdyewyjhb',
    remote_migration_count: 1,
    remote_version_list_sha256: hash(Buffer.from('20261101000000', 'utf8')),
    latest_version: '20261101000000',
    active_migration_count: 2,
    local_only_pending_count: 1,
    local_only_pending_versions: ['20261102000000'],
    remote_versions_not_in_active_files: [],
  };
  fs.writeFileSync(path.join(root, 'supabase', 'deployable-migrations.manifest.json'), JSON.stringify({
    current_ledger_observation: observation,
    deployable_migrations: [
      { filename: appliedFile, sha256: hash(fs.readFileSync(path.join(migrations, appliedFile))), remote_history_status: 'APPLIED_SQL_MATCH' },
      { filename: pendingFile, sha256: hash(fs.readFileSync(path.join(migrations, pendingFile))), remote_history_status: 'LOCAL_ONLY_PENDING' },
    ],
  }));
  const recoveryDir = path.join(root, 'supabase', 'migration-recovery');
  fs.writeFileSync(path.join(recoveryDir, '20261009_production_history_reconciliation_manifest.json'), JSON.stringify({ current_ledger_observation: observation }));
  const fixtureItems = [
    { filename: 'auth-signup-trigger.sql', version: '20260822165714', name: 'environmental_auth_signup_trigger_reconstruction', modes: ['history-only', 'full-active'], sql: 'create trigger on_auth_user_created\nafter insert on auth.users\nfor each row execute function public.handle_new_user();\n' },
    { filename: 'role.sql', version: '20261004132639', name: 'environmental_shadow_roles_state', modes: ['history-only'], sql: 'create role fixture_owner;\n' },
    { filename: 'shadow.sql', version: '20261008192940', name: 'environmental_shadow_schema_state', modes: ['history-only'], sql: 'create schema shadow authorization postgres;\n' },
    { filename: 'tables.sql', version: '20261020200407', name: 'environmental_live_standings_dashboard_state', modes: ['history-only', 'full-active'], sql: 'create table fixture_context(id integer);\n' },
    { filename: 'canary.sql', version: '20261028172322', name: 'environmental_app18_canary_prematch_minimal', modes: ['history-only', 'full-active'], sql: 'insert into public.fixtures(id,date,status) values (1, now(), \'NS\');\n' },
    { filename: 'writer-role.sql', version: '20261111080242', name: 'environmental_shb06_writer_role_minimal_reconstruction', modes: ['history-only', 'full-active'], sql: 'create role fixture_writer nologin noinherit nosuperuser nocreatedb nocreaterole noreplication nobypassrls;\n' },
  ];
  const preconditions = fixtureItems.map(item => {
    fs.writeFileSync(path.join(preconditionDir, item.filename), item.sql);
    return {
      filename: item.filename,
      sha256: hash(Buffer.from(item.sql)),
      scope: 'temporary-ci-replay-only',
      apply_modes: item.modes,
      temporary_migration_version: item.version,
      temporary_migration_name: item.name,
      provenance: { source: 'test fixture' },
    };
  });
  fs.writeFileSync(path.join(preconditionDir, 'manifest.json'), JSON.stringify({ preconditions }));
  return {
    root,
    migrations,
    appliedFile,
    pendingFile,
    preconditionDir,
    output: path.join(os.tmpdir(), `history-replay-output-${process.pid}-${Date.now()}-${Math.random().toString(16).slice(2)}`),
    expectedLedgerHash: observation.remote_version_list_sha256,
  };
}

test('prepares production history plus ordered test preconditions and preserves source', t => {
  const data = fixture(t);
  t.after(() => fs.rmSync(data.output, { recursive: true, force: true }));
  const result = prepareFixture(data);
  assert.equal(result.mode, 'history-only');
  assert.equal(result.expectedMigrationCount, 1);
  assert.equal(result.environmentalPreconditionCount, 6);
  assert.equal(result.pendingExcludedCount, 1);
  assert.equal(result.historyOnlyExcludedTestCount, 1);
  assert.deepEqual(fs.readdirSync(path.join(data.output, 'supabase', 'tests', 'database')).sort(), ['common.test.sql', 'replay-mode-manifest.json']);
  const files = fs.readdirSync(path.join(data.output, 'supabase', 'migrations')).sort();
  assert.deepEqual(files, [
    '20260822165714_environmental_auth_signup_trigger_reconstruction.sql',
    '20261004132639_environmental_shadow_roles_state.sql',
    '20261008192940_environmental_shadow_schema_state.sql',
    '20261020200407_environmental_live_standings_dashboard_state.sql',
    '20261028172322_environmental_app18_canary_prematch_minimal.sql',
    '20261111080242_environmental_shb06_writer_role_minimal_reconstruction.sql',
    data.appliedFile,
  ].sort());
  const inventory = JSON.parse(fs.readFileSync(result.inventoryPath, 'utf8'));
  assert.equal(inventory.production_history_migration_count, 1);
  assert.equal(inventory.replay_migration_count, 1);
  assert.equal(inventory.environmental_preconditions.length, 6);
  assert.deepEqual(inventory.test_profile.excluded_history_only_tests.map(item => item.filename), ['pending-only.test.sql']);
  assert.equal(fs.existsSync(path.join(data.migrations, data.pendingFile)), true);
});

test('full-active mode includes pending repository migrations and keeps their count separate', t => {
  const data = fixture(t);
  t.after(() => fs.rmSync(data.output, { recursive: true, force: true }));
  const result = prepareFixture(data, { mode: 'full-active' });
  assert.equal(result.expectedMigrationCount, 2);
  assert.equal(result.environmentalPreconditionCount, 4);
  assert.equal(result.pendingIncludedCount, 1);
  assert.equal(result.historyOnlyExcludedTestCount, 0);
  assert.deepEqual(fs.readdirSync(path.join(data.output, 'supabase', 'migrations')).sort(), [
    '20260822165714_environmental_auth_signup_trigger_reconstruction.sql',
    '20261020200407_environmental_live_standings_dashboard_state.sql',
    '20261028172322_environmental_app18_canary_prematch_minimal.sql',
    '20261111080242_environmental_shb06_writer_role_minimal_reconstruction.sql',
    data.appliedFile,
    data.pendingFile,
  ].sort());
  const inventory = JSON.parse(fs.readFileSync(result.inventoryPath, 'utf8'));
  assert.equal(inventory.production_history_migration_count, 1);
  assert.equal(inventory.replay_migration_count, 2);
  assert.equal(inventory.local_pending_included, true);
  assert.deepEqual(inventory.test_profile.excluded_history_only_tests, []);
  assert.equal(fs.existsSync(path.join(data.output, 'supabase', 'tests', 'database', 'pending-only.test.sql')), true);
  assert.deepEqual(inventory.environmental_preconditions.map(item => item.version), ['20260822165714', '20261020200407', '20261028172322', '20261111080242']);
});

test('fails closed when a history-only test exclusion references a non-pending version', t => {
  const data = fixture(t);
  const manifestPath = path.join(data.root, 'supabase', 'tests', 'database', 'replay-mode-manifest.json');
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  manifest.history_only_exclusions[0].requires_pending_versions = ['20261101000000'];
  fs.writeFileSync(manifestPath, JSON.stringify(manifest));
  assert.throws(() => prepareFixture(data), /not classified LOCAL_ONLY_PENDING/);
  assert.equal(fs.existsSync(data.output), false);
});

test('fails closed when a declared history-only test exclusion does not exist', t => {
  const data = fixture(t);
  const manifestPath = path.join(data.root, 'supabase', 'tests', 'database', 'replay-mode-manifest.json');
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  manifest.history_only_exclusions[0].filename = 'missing.test.sql';
  fs.writeFileSync(manifestPath, JSON.stringify(manifest));
  assert.throws(() => prepareFixture(data), /test does not exist/);
  assert.equal(fs.existsSync(data.output), false);
});

test('fails closed when the history-only manifest adds an unapproved exclusion', t => {
  const data = fixture(t);
  const testsDir = path.join(data.root, 'supabase', 'tests', 'database');
  fs.writeFileSync(path.join(testsDir, 'extra.test.sql'), 'select 3;\n');
  const manifestPath = path.join(testsDir, 'replay-mode-manifest.json');
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  manifest.history_only_exclusions.push({
    filename: 'extra.test.sql',
    requires_pending_versions: ['20261102000000'],
    reason: 'Unapproved extra exclusion.',
  });
  fs.writeFileSync(manifestPath, JSON.stringify(manifest));
  assert.throws(() => prepareFixture(data), /frozen approved test allowlist/);
  assert.equal(fs.existsSync(data.output), false);
});

test('fails before copying when an active SQL hash does not match the manifest', t => {
  const data = fixture(t);
  fs.appendFileSync(path.join(data.migrations, data.appliedFile), '-- tampered\n');
  assert.throws(() => prepareFixture(data), /SHA-256 mismatch/);
  assert.equal(fs.existsSync(data.output), false);
});

test('fails before copying when history migrations provision the cron credential', t => {
  const data = fixture(t);
  const sql = "select vault.create_secret('token', 'compare_v2_github_dispatch_token');\n";
  fs.writeFileSync(path.join(data.migrations, data.appliedFile), sql);
  const manifestPath = path.join(data.root, 'supabase', 'deployable-migrations.manifest.json');
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  manifest.deployable_migrations[0].sha256 = hash(Buffer.from(sql));
  fs.writeFileSync(manifestPath, JSON.stringify(manifest));
  assert.throws(() => prepareFixture(data), /provisions compare_v2_github_dispatch_token/);
  assert.equal(fs.existsSync(data.output), false);
});

test('fails before copying when the selected version set differs from the frozen ledger fingerprint', t => {
  const data = fixture(t);
  assert.throws(() => prepareFixture(data, { expectedLedgerHash: '0'.repeat(64) }), /version IDs do not match/);
  assert.equal(fs.existsSync(data.output), false);
});

test('fails before copying when an environmental precondition is changed', t => {
  const data = fixture(t);
  fs.appendFileSync(path.join(data.preconditionDir, 'tables.sql'), '-- changed\n');
  assert.throws(() => prepareFixture(data), /precondition SHA-256 mismatch/);
  assert.equal(fs.existsSync(data.output), false);
});

test('includes active environmental preconditions in the static Vault provisioning guard', t => {
  const data = fixture(t);
  const sql = "select vault.create_secret('token', 'compare_v2_github_dispatch_token');\n";
  fs.writeFileSync(path.join(data.preconditionDir, 'tables.sql'), sql);
  const manifestPath = path.join(data.preconditionDir, 'manifest.json');
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  manifest.preconditions.find(item => item.filename === 'tables.sql').sha256 = hash(Buffer.from(sql));
  fs.writeFileSync(manifestPath, JSON.stringify(manifest));
  assert.throws(() => prepareFixture(data), /provisions compare_v2_github_dispatch_token/);
  assert.equal(fs.existsSync(data.output), false);
});
