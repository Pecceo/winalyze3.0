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
const EXPECTED_LEDGER_HASH = '6f39ddc9677fe42d118c6237966163bbfc038c154337f4eb993466f0f2ca9a32';
const EXPECTED_HISTORY_ONLY_EXCLUSIONS = [
  { filename: 'compare_v2_phase_1_5_sports_time_research_dataset.test.sql', requires_pending_versions: ['20260905175150'] },
  { filename: 'compare_v2_phase_3_statistics_research_dataset.test.sql', requires_pending_versions: ['20260908071836'] },
  { filename: 'compare_v2_phase_4_discipline_possession_research_dataset.test.sql', requires_pending_versions: ['20260908090742', '20260908091822'] },
  { filename: 'compare_v2_phase_5_defensive_statistics_research_dataset.test.sql', requires_pending_versions: ['20260908101545'] },
  { filename: 'compare_v2_phase_6_1_goal_first_half_research_dataset.test.sql', requires_pending_versions: ['20260908204511'] },
  { filename: 'home_search_index_alignment.test.sql', requires_pending_versions: ['20261011193613'] },
];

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
      throw new Error(`Refusing replay: ${path.basename(filePath)} provisions ${TOKEN_NAME}.`);
    }
  }
}

function prepareHistoryOnlyProject({ repoRoot, outputDir, mode = 'history-only', expectedLedgerHash = EXPECTED_LEDGER_HASH, expectedHistoryOnlyExclusions = EXPECTED_HISTORY_ONLY_EXCLUSIONS }) {
  if (!['history-only', 'full-active'].includes(mode)) throw new Error(`Unknown replay mode: ${mode}`);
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
  for (const key of ['remote_migration_count', 'remote_version_list_sha256', 'latest_version', 'active_migration_count']) {
    if (observation[key] !== recoveryObservation[key]) throw new Error(`Current production observations disagree: ${key}.`);
  }

  const entries = deployManifest.deployable_migrations;
  if (!Array.isArray(entries)) throw new Error('Deploy manifest has no migration inventory.');
  const byFilename = new Map(entries.map(entry => [entry.filename, entry]));
  if (byFilename.size !== entries.length) throw new Error('Deploy manifest contains duplicate filenames.');
  const diskFiles = fs.readdirSync(migrationDir).filter(name => name.endsWith('.sql')).sort();
  if (JSON.stringify(diskFiles) !== JSON.stringify([...byFilename.keys()].sort())) {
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
    const source = path.join(migrationDir, entry.filename);
    if (sha256(fs.readFileSync(source)) !== entry.sha256) throw new Error(`SHA-256 mismatch: ${entry.filename}`);
    if (entry.remote_history_status === PENDING_STATUS) pending.push(entry.filename);
    else if (APPLIED_STATUSES.has(entry.remote_history_status)) applied.push(entry.filename);
    else throw new Error(`Unrecognized migration status for ${entry.filename}: ${entry.remote_history_status}`);
  }

  const expectedPending = [...(recoveryObservation.local_only_pending_versions || [])].sort();
  const pendingVersions = pending.map(filename => filename.slice(0, 14)).sort();
  if (JSON.stringify(pendingVersions) !== JSON.stringify(expectedPending)) {
    throw new Error('LOCAL_ONLY_PENDING versions differ from the recovery manifest.');
  }
  if (observation.local_only_pending_count !== pending.length || recoveryObservation.local_only_pending_count !== pending.length) {
    throw new Error('Pending migration count differs from the production observation.');
  }
  if (observation.remote_versions_not_in_active_files?.length || recoveryObservation.remote_versions_not_in_active_files?.length) {
    throw new Error('At least one production ledger version is missing from the active migration inventory.');
  }
  if (applied.length !== observation.remote_migration_count) {
    throw new Error(`History-only count mismatch: selected ${applied.length}, production ledger has ${observation.remote_migration_count}.`);
  }
  applied.sort();
  const versionSetHash = sha256(Buffer.from(applied.map(filename => filename.slice(0, 14)).join('\n'), 'utf8'));
  if (observation.remote_version_list_sha256 !== expectedLedgerHash || versionSetHash !== expectedLedgerHash) {
    throw new Error('Selected migration version IDs do not match the independently frozen production-ledger version-list SHA-256.');
  }

  const preconditionDir = path.join(supabaseRoot, 'migration-recovery', 'environmental-preconditions');
  const preconditionsManifest = readJson(path.join(preconditionDir, 'manifest.json'));
  const preconditions = preconditionsManifest.preconditions;
  if (!Array.isArray(preconditions) || preconditions.length !== 6) throw new Error('Expected exactly six reviewed test-only environmental preconditions.');
  const fixtureVersions = new Set();
  const validatedPreconditions = preconditions.map(item => {
    if (item.scope !== 'temporary-ci-replay-only') throw new Error(`Invalid precondition scope: ${item.filename}`);
    if (!Array.isArray(item.apply_modes) || item.apply_modes.some(value => !['history-only', 'full-active'].includes(value)) || !item.apply_modes.includes('history-only')) {
      throw new Error(`Invalid precondition replay modes: ${item.filename}`);
    }
    if (fixtureVersions.has(item.temporary_migration_version)) throw new Error(`Duplicate precondition version: ${item.temporary_migration_version}`);
    fixtureVersions.add(item.temporary_migration_version);
    if (!/^\d{14}$/.test(item.temporary_migration_version)) throw new Error(`Invalid fixture version: ${item.temporary_migration_version}`);
    const source = path.join(preconditionDir, item.filename);
    const contents = fs.readFileSync(source);
    if (sha256(contents) !== item.sha256) throw new Error(`Environmental precondition SHA-256 mismatch: ${item.filename}`);
    return { ...item, source, contents };
  }).sort((a, b) => a.temporary_migration_version.localeCompare(b.temporary_migration_version));
  const expectedFixtureVersions = ['20260822165714', '20261004132639', '20261008192940', '20261020200407', '20261028172322', '20261111080242'];
  if (JSON.stringify(validatedPreconditions.map(item => item.temporary_migration_version)) !== JSON.stringify(expectedFixtureVersions)) {
    throw new Error('Environmental precondition versions do not preserve their required historical ordering.');
  }
  const selected = mode === 'history-only' ? applied : [...applied, ...pending].sort();
  const activePreconditions = validatedPreconditions.filter(item => item.apply_modes.includes(mode));
  const selectedVersions = new Set(selected.map(filename => filename.slice(0, 14)));
  for (const item of activePreconditions) {
    if (selectedVersions.has(item.temporary_migration_version)) {
      throw new Error(`Precondition version collides with a replayed migration: ${item.temporary_migration_version}`);
    }
  }

  const sqlFiles = selected.map(filename => path.join(migrationDir, filename));
  const rolesFile = path.join(supabaseRoot, 'roles.sql');
  if (fs.existsSync(rolesFile)) sqlFiles.push(rolesFile);
  sqlFiles.push(...activePreconditions.map(item => item.source));
  assertNoCredentialProvisioning(sqlFiles);

  const testsSource = path.join(supabaseRoot, 'tests');
  const testModeManifestPath = path.join(testsSource, 'database', 'replay-mode-manifest.json');
  if (!fs.existsSync(testModeManifestPath)) throw new Error('Database replay-mode manifest is required.');
  const testModeManifest = readJson(testModeManifestPath);
  if (testModeManifest.schema_version !== 1 || !Array.isArray(testModeManifest.history_only_exclusions)) {
    throw new Error('Database replay-mode manifest is invalid.');
  }
  const seenTestPaths = new Set();
  for (const item of testModeManifest.history_only_exclusions) {
    if (typeof item.filename !== 'string' || path.basename(item.filename) !== item.filename || !item.filename.endsWith('.test.sql') ||
        typeof item.reason !== 'string' || item.reason.trim() === '' ||
        !Array.isArray(item.requires_pending_versions) || item.requires_pending_versions.length === 0 ||
        new Set(item.requires_pending_versions).size !== item.requires_pending_versions.length) {
      throw new Error('Database replay-mode manifest contains an invalid test exclusion.');
    }
    if (seenTestPaths.has(item.filename)) throw new Error(`Duplicate test profile entry: ${item.filename}`);
    seenTestPaths.add(item.filename);
    const testSource = path.join(testsSource, 'database', item.filename);
    if (!fs.existsSync(testSource)) throw new Error(`Database replay-mode test does not exist: ${item.filename}`);
    for (const version of item.requires_pending_versions) {
      if (!expectedPending.includes(version)) {
        throw new Error(`Database replay-mode test ${item.filename} requires a version not classified LOCAL_ONLY_PENDING: ${version}`);
      }
    }
  }
  const normalizedExclusions = testModeManifest.history_only_exclusions
    .map(item => ({ filename: item.filename, requires_pending_versions: [...item.requires_pending_versions].sort() }))
    .sort((a, b) => a.filename.localeCompare(b.filename));
  const normalizedExpectedExclusions = expectedHistoryOnlyExclusions
    .map(item => ({ filename: item.filename, requires_pending_versions: [...item.requires_pending_versions].sort() }))
    .sort((a, b) => a.filename.localeCompare(b.filename));
  if (JSON.stringify(normalizedExclusions) !== JSON.stringify(normalizedExpectedExclusions)) {
    throw new Error('Database replay-mode exclusions differ from the frozen approved test allowlist.');
  }

  fs.mkdirSync(path.join(outputSupabase, 'migrations'), { recursive: true });
  fs.copyFileSync(path.join(supabaseRoot, 'config.toml'), path.join(outputSupabase, 'config.toml'));
  if (fs.existsSync(rolesFile)) fs.copyFileSync(rolesFile, path.join(outputSupabase, 'roles.sql'));
  const testsOutput = path.join(outputSupabase, 'tests');
  let historyOnlyExcludedTests = [];
  if (fs.existsSync(testsSource)) {
    fs.cpSync(testsSource, testsOutput, { recursive: true, errorOnExist: true });
    for (const item of testModeManifest.history_only_exclusions) {
      const testOutput = path.join(testsOutput, 'database', item.filename);
      if (mode === 'history-only') {
        fs.rmSync(testOutput);
        historyOnlyExcludedTests.push({
          filename: item.filename,
          requires_pending_versions: [...item.requires_pending_versions].sort(),
          reason: item.reason,
        });
      }
    }
  } else {
    throw new Error('Database tests are required for migration replay validation.');
  }
  for (const filename of selected) {
    fs.copyFileSync(path.join(migrationDir, filename), path.join(outputSupabase, 'migrations', filename), fs.constants.COPYFILE_EXCL);
  }
  for (const item of activePreconditions) {
    const fixtureFilename = `${item.temporary_migration_version}_${item.temporary_migration_name}.sql`;
    fs.writeFileSync(path.join(outputSupabase, 'migrations', fixtureFilename), item.contents, { flag: 'wx' });
    item.temporary_filename = fixtureFilename;
  }

  const inventory = {
    replay_mode: mode,
    project_ref: observation.project_ref,
    observed_at_utc: observation.observed_at_utc,
    latest_production_version: observation.latest_version,
    production_history_migration_count: applied.length,
    replay_migration_count: selected.length,
    active_repository_migration_count: entries.length,
    local_pending_count: pending.length,
    local_pending_included: mode === 'full-active',
    version_list_sha256: versionSetHash,
    environmental_preconditions: activePreconditions.map(item => ({
      version: item.temporary_migration_version,
      filename: item.temporary_filename,
      sha256: item.sha256,
      provenance: item.provenance,
      scope: item.scope,
    })),
    test_profile: {
      mode,
      excluded_history_only_test_count: historyOnlyExcludedTests.length,
      excluded_history_only_tests: historyOnlyExcludedTests,
    },
    migrations: selected.map(filename => ({ version: filename.slice(0, 14), filename, sha256: byFilename.get(filename).sha256 })),
  };
  const inventoryPath = path.join(output, 'production-history-inventory.json');
  fs.writeFileSync(inventoryPath, `${JSON.stringify(inventory, null, 2)}\n`, { flag: 'wx' });

  return {
    outputDir: output,
    projectRef: observation.project_ref,
    mode,
    expectedMigrationCount: selected.length,
    environmentalPreconditionCount: activePreconditions.length,
    historyOnlyExcludedTestCount: historyOnlyExcludedTests.length,
    pendingExcludedCount: mode === 'history-only' ? pending.length : 0,
    pendingIncludedCount: mode === 'full-active' ? pending.length : 0,
    latestProductionVersion: observation.latest_version,
    inventoryPath,
  };
}

function main() {
  const args = process.argv.slice(2);
  const getArg = (name, fallback) => {
    const index = args.indexOf(name);
    return index < 0 ? fallback : args[index + 1];
  };
  const output = getArg('--output');
  const mode = getArg('--mode', 'history-only');
  if (!output) throw new Error('Usage: node scripts/prepare-history-only-migrations.cjs --mode history-only|full-active --output <temporary-directory>');
  const result = prepareHistoryOnlyProject({ repoRoot: process.cwd(), outputDir: output, mode });
  console.log(`Prepared ${result.expectedMigrationCount} ${mode} migrations plus ${result.environmentalPreconditionCount} test-only environmental preconditions.`);
  console.log(`Pending migrations excluded: ${result.pendingExcludedCount}; included: ${result.pendingIncludedCount}.`);
  console.log(`Project: ${result.projectRef}; latest ledger version: ${result.latestProductionVersion}.`);
  console.log(`Temporary Supabase project: ${result.outputDir}`);
  console.log(`Recorded replay inventory: ${result.inventoryPath}`);
}

if (require.main === module) {
  try { main(); } catch (error) { console.error(error.message); process.exitCode = 1; }
}

module.exports = { prepareHistoryOnlyProject };
