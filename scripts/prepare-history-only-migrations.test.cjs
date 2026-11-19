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

function fixture(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'history-only-fixture-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const migrations = path.join(root, 'supabase', 'migrations');
  fs.mkdirSync(migrations, { recursive: true });
  fs.writeFileSync(path.join(root, 'supabase', 'config.toml'), 'project_id = "fixture"\n');
  fs.writeFileSync(path.join(root, 'supabase', 'roles.sql'), '-- no secret provisioning\n');
  fs.writeFileSync(path.join(migrations, '20261101000000_applied.sql'), 'select 1;\n');
  fs.writeFileSync(path.join(migrations, '20261102000000_pending.sql'), 'select 2;\n');
  const appliedFile = '20261101000000_applied.sql';
  const pendingFile = '20261102000000_pending.sql';
  const observation = {
    project_ref: 'qxzlnjjzvljtdyewyjhb',
    remote_migration_count: 1,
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
  fs.mkdirSync(recoveryDir);
  fs.writeFileSync(path.join(recoveryDir, '20261009_production_history_reconciliation_manifest.json'), JSON.stringify({ current_ledger_observation: observation }));
  return { root, migrations, appliedFile, pendingFile, output: path.join(os.tmpdir(), `history-only-output-${process.pid}-${Date.now()}`) };
}

test('prepares only exact applied-history migrations and preserves the source tree', t => {
  const data = fixture(t);
  t.after(() => fs.rmSync(data.output, { recursive: true, force: true }));
  const result = prepareHistoryOnlyProject({ repoRoot: data.root, outputDir: data.output });
  assert.equal(result.expectedMigrationCount, 1);
  assert.equal(result.pendingExcludedCount, 1);
  assert.deepEqual(fs.readdirSync(path.join(data.output, 'supabase', 'migrations')), [data.appliedFile]);
  const inventory = JSON.parse(fs.readFileSync(result.inventoryPath, 'utf8'));
  assert.deepEqual(inventory.migrations.map(item => item.filename), [data.appliedFile]);
  assert.equal(fs.existsSync(path.join(data.migrations, data.pendingFile)), true);
});

test('fails before copying when an active SQL hash does not match the manifest', t => {
  const data = fixture(t);
  fs.appendFileSync(path.join(data.migrations, data.appliedFile), '-- tampered\n');
  assert.throws(() => prepareHistoryOnlyProject({ repoRoot: data.root, outputDir: data.output }), /SHA-256 mismatch/);
  assert.equal(fs.existsSync(data.output), false);
});

test('fails before copying when history migrations provision the cron credential', t => {
  const data = fixture(t);
  fs.writeFileSync(path.join(data.migrations, data.appliedFile), "select vault.create_secret('token', 'compare_v2_github_dispatch_token');\n");
  const manifestPath = path.join(data.root, 'supabase', 'deployable-migrations.manifest.json');
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  manifest.deployable_migrations[0].sha256 = hash(fs.readFileSync(path.join(data.migrations, data.appliedFile)));
  fs.writeFileSync(manifestPath, JSON.stringify(manifest));
  assert.throws(() => prepareHistoryOnlyProject({ repoRoot: data.root, outputDir: data.output }), /provisions compare_v2_github_dispatch_token/);
  assert.equal(fs.existsSync(data.output), false);
});
