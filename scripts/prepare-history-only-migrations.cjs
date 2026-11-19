#!/usr/bin/env node
'use strict';

const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

const APPLIED_STATUSES = new Set([
  'APPLIED_MARKER_WITH_ARCHIVED_SQL_MATCH',
  'APPLIED_SQL_MATCH',
  'RECOVERED_FROM_PRODUCTION_LEDGER',
]);
const PENDING_STATUS = 'LOCAL_ONLY_PENDING';
const TOKEN_NAME = 'compare_v2_github_dispatch_token';

function sha256(contents) {
  return crypto.createHash('sha256').update(contents).digest('hex');
}

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

function assertNoCredentialProvisioning(sqlFiles) {
  const provisioner = /vault\s*\.\s*(?:create_secret|update_secret|upsert_secret)\s*\(/i;
  for (const filePath of sqlFiles) {
    const sql = fs.readFileSync(filePath, 'utf8');
    if (sql.includes(TOKEN_NAME) && provisioner.test(sql)) {
      throw new Error(`Refusing history-only replay: ${path.basename(filePath)} provisions ${TOKEN_NAME}.`);
    }
  }
}

function prepareHistoryOnlyProject({ repoRoot, outputDir }) {
  const root = path.resolve(repoRoot);
  const output = path.resolve(outputDir);
  const supabaseRoot = path.join(root, 'supabase');
  const migrationDir = path.join(supabaseRoot, 'migrations');
  const outputSupabase = path.join(output, 'supabase');
  if (output === root || output.startsWith(`${root}${path.sep}`)) {
    throw new Error('Output directory must be outside the repository.');
  }
  if (fs.existsSync(output) && fs.readdirSync(output).length !== 0) {
    throw new Error('Output directory must not exist or must be empty.');
  }

  const deployManifest = readJson(path.join(supabaseRoot, 'deployable-migrations.manifest.json'));
  const recoveryManifest = readJson(path.join(supabaseRoot, 'migration-recovery', '20261009_production_history_reconciliation_manifest.json'));
  const observation = deployManifest.current_ledger_observation;
  const recoveryObservation = recoveryManifest.current_ledger_observation;
  if (!observation || !recoveryObservation || observation.project_ref !== recoveryObservation.project_ref) {
    throw new Error('Migration manifests do not contain matching current production observations.');
  }
  if (observation.project_ref !== 'qxzlnjjzvljtdyewyjhb') {
    throw new Error(`Unexpected production project ref in migration manifest: ${observation.project_ref}`);
  }
  if (observation.remote_migration_count !== recoveryObservation.remote_migration_count ||
      observation.latest_version !== recoveryObservation.latest_version ||
      observation.active_migration_count !== recoveryObservation.active_migration_count) {
    throw new Error('Current production observations disagree between the migration manifests.');
  }

  const entries = deployManifest.deployable_migrations;
  if (!Array.isArray(entries)) throw new Error('Deploy manifest has no migration inventory.');
  const byFilename = new Map(entries.map(entry => [entry.filename, entry]));
  if (byFilename.size !== entries.length) throw new Error('Deploy manifest contains duplicate filenames.');

  const diskFiles = fs.readdirSync(migrationDir).filter(name => name.endsWith('.sql')).sort();
  const manifestFiles = [...byFilename.keys()].sort();
  if (JSON.stringify(diskFiles) !== JSON.stringify(manifestFiles)) {
    throw new Error('Active SQL file inventory differs from the deploy manifest.');
  }
  if (entries.length !== observation.active_migration_count) {
    throw new Error(`Active migration count mismatch: manifest has ${entries.length}, observation says ${observation.active_migration_count}.`);
  }

  const pending = [];
  const applied = [];
  const ids = new Set();
  for (const entry of entries) {
    const match = /^(\d{14})_.+\.sql$/.exec(entry.filename);
    if (!match) throw new Error(`Invalid migration filename: ${entry.filename}`);
    if (ids.has(match[1])) throw new Error(`Duplicate migration version: ${match[1]}`);
    ids.add(match[1]);
    if (entry.remote_history_status === PENDING_STATUS) {
      pending.push(match[1]);
      continue;
    }
    if (!APPLIED_STATUSES.has(entry.remote_history_status)) {
      throw new Error(`Unrecognized migration status for ${entry.filename}: ${entry.remote_history_status}`);
    }
    const contents = fs.readFileSync(path.join(migrationDir, entry.filename));
    if (sha256(contents) !== entry.sha256) throw new Error(`SHA-256 mismatch: ${entry.filename}`);
    applied.push(entry.filename);
  }

  const expectedPending = [...(recoveryObservation.local_only_pending_versions || [])].sort();
  if (JSON.stringify(pending.sort()) !== JSON.stringify(expectedPending)) {
    throw new Error('LOCAL_ONLY_PENDING versions differ from the recovery manifest.');
  }
  if (observation.local_only_pending_count !== pending.length ||
      recoveryObservation.local_only_pending_count !== pending.length) {
    throw new Error('Pending migration count differs from the production observation.');
  }
  if (observation.remote_versions_not_in_active_files?.length || recoveryObservation.remote_versions_not_in_active_files?.length) {
    throw new Error('At least one production ledger version is missing from the active migration inventory.');
  }
  if (applied.length !== observation.remote_migration_count) {
    throw new Error(`History-only count mismatch: selected ${applied.length}, production ledger has ${observation.remote_migration_count}.`);
  }
  applied.sort();

  const sqlFiles = entries.map(entry => path.join(migrationDir, entry.filename));
  const rolesFile = path.join(supabaseRoot, 'roles.sql');
  if (fs.existsSync(rolesFile)) sqlFiles.push(rolesFile);
  assertNoCredentialProvisioning(sqlFiles);

  fs.mkdirSync(path.join(outputSupabase, 'migrations'), { recursive: true });
  fs.copyFileSync(path.join(supabaseRoot, 'config.toml'), path.join(outputSupabase, 'config.toml'));
  if (fs.existsSync(rolesFile)) fs.copyFileSync(rolesFile, path.join(outputSupabase, 'roles.sql'));
  for (const relativeDir of ['tests']) {
    const source = path.join(supabaseRoot, relativeDir);
    if (fs.existsSync(source)) fs.cpSync(source, path.join(outputSupabase, relativeDir), { recursive: true, errorOnExist: true });
  }
  for (const filename of applied) {
    fs.copyFileSync(path.join(migrationDir, filename), path.join(outputSupabase, 'migrations', filename), fs.constants.COPYFILE_EXCL);
  }

  const inventory = {
    project_ref: observation.project_ref,
    observed_at_utc: observation.observed_at_utc,
    latest_production_version: observation.latest_version,
    production_migration_count: applied.length,
    excluded_local_only_pending_count: pending.length,
    migrations: applied.map(filename => ({
      version: filename.slice(0, 14),
      filename,
      sha256: byFilename.get(filename).sha256,
    })),
  };
  fs.writeFileSync(path.join(output, 'production-history-inventory.json'), `${JSON.stringify(inventory, null, 2)}\n`, { flag: 'wx' });

  return {
    outputDir: output,
    projectRef: observation.project_ref,
    expectedMigrationCount: applied.length,
    pendingExcludedCount: pending.length,
    latestProductionVersion: observation.latest_version,
    inventoryPath: path.join(output, 'production-history-inventory.json'),
    migrations: applied,
  };
}

function main() {
  const args = process.argv.slice(2);
  const outputIndex = args.indexOf('--output');
  if (outputIndex < 0 || !args[outputIndex + 1]) {
    throw new Error('Usage: node scripts/prepare-history-only-migrations.cjs --output <temporary-directory>');
  }
  const result = prepareHistoryOnlyProject({ repoRoot: process.cwd(), outputDir: args[outputIndex + 1] });
  console.log(`Prepared ${result.expectedMigrationCount} production-history migrations (${result.pendingExcludedCount} pending files excluded).`);
  console.log(`Project: ${result.projectRef}; latest ledger version: ${result.latestProductionVersion}.`);
  console.log(`Temporary Supabase project: ${result.outputDir}`);
  console.log(`Recorded exact migration inventory: ${result.inventoryPath}`);
}

if (require.main === module) {
  try {
    main();
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}

module.exports = { prepareHistoryOnlyProject };
