'use strict';

const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const test = require('node:test');
const { assertNoPendingProductionMigrations } = require('./assert-no-pending-production-migrations.cjs');

const blockedVersions = [
  '20260905175150', '20260908071836', '20260908090742', '20260908091822',
  '20260908101545', '20260908204511', '20261004132640', '20261008192940', '20261011193613',
];
const appliedVersions = ['20261001000000', '20261101000000'];

function manifests({ pending = blockedVersions, expected = pending } = {}) {
  const appliedFingerprint = crypto.createHash('sha256').update(appliedVersions.join('\n'), 'utf8').digest('hex');
  const observation = {
    project_ref: 'qxzlnjjzvljtdyewyjhb',
    remote_migration_count: 2,
    remote_version_list_sha256: appliedFingerprint,
    latest_version: '20261101000000',
    active_migration_count: 2 + pending.length,
    local_only_pending_count: expected.length,
    local_only_pending_versions: expected,
  };
  const deployable = {
    current_ledger_observation: observation,
    deployable_migrations: [
      { filename: `${appliedVersions[0]}_first.sql`, remote_history_status: 'APPLIED_SQL_MATCH' },
      { filename: `${appliedVersions[1]}_second.sql`, remote_history_status: 'RECOVERED_FROM_PRODUCTION_LEDGER' },
      ...pending.map(version => ({ filename: `${version}_pending.sql`, remote_history_status: 'LOCAL_ONLY_PENDING' })),
    ],
  };
  const recovery = { current_ledger_observation: structuredClone(observation) };
  return { deployable, recovery };
}

test('allows deployment only when the frozen manifests agree and contain no pending migrations', () => {
  const { deployable, recovery } = manifests({ pending: [], expected: [] });
  assert.deepEqual(assertNoPendingProductionMigrations(deployable, recovery, new Set()), {
    projectRef: 'qxzlnjjzvljtdyewyjhb',
    productionHistoryCount: 2,
    ledgerFingerprint: deployable.current_ledger_observation.remote_version_list_sha256,
  });
});

test('blocks and lists pending migration files when their frozen inventory agrees', () => {
  const { deployable, recovery } = manifests();
  assert.throws(
    () => assertNoPendingProductionMigrations(deployable, recovery),
    /Refusing production deployment: 9 migration\(s\).*20260905175150_pending\.sql/s,
  );
});

test('fails closed when a pending migration is removed from its frozen observation', () => {
  const { deployable, recovery } = manifests({ expected: [] });
  assert.throws(() => assertNoPendingProductionMigrations(deployable, recovery), /do not match the frozen production observations/);
});

test('fails closed when the two production observations disagree', () => {
  const { deployable, recovery } = manifests({ pending: [], expected: [] });
  recovery.current_ledger_observation.project_ref = 'different-project';
  assert.throws(() => assertNoPendingProductionMigrations(deployable, recovery), /manifests disagree: project_ref/);
});

test('fails closed when the active migration inventory or a status is invalid', () => {
  const { deployable, recovery } = manifests({ pending: [], expected: [] });
  deployable.deployable_migrations.pop();
  assert.throws(() => assertNoPendingProductionMigrations(deployable, recovery), /Active migration entries/);
  deployable.deployable_migrations.push({ filename: `${appliedVersions[1]}_second.sql`, remote_history_status: 'UNKNOWN' });
  assert.throws(() => assertNoPendingProductionMigrations(deployable, recovery), /Unrecognized production migration entry/);
});

test('fails closed if pinned pending versions are relabeled as applied without explicit guard removal', () => {
  const { deployable, recovery } = manifests({ pending: [], expected: [] });
  deployable.deployable_migrations.push(...blockedVersions.map(version => ({
    filename: `${version}_relabeled.sql`,
    remote_history_status: 'APPLIED_SQL_MATCH',
  })));
  deployable.current_ledger_observation.active_migration_count = deployable.deployable_migrations.length;
  recovery.current_ledger_observation.active_migration_count = deployable.deployable_migrations.length;
  assert.throws(() => assertNoPendingProductionMigrations(deployable, recovery), /Applied migration count does not match/);
});

test('keeps the explicit block when both manifests agree on the relabeled migration count and fingerprint', () => {
  const { deployable, recovery } = manifests();
  const versions = [...appliedVersions, ...blockedVersions].sort();
  const fingerprint = crypto.createHash('sha256').update(versions.join('\n'), 'utf8').digest('hex');
  for (const entry of deployable.deployable_migrations) {
    if (entry.remote_history_status === 'LOCAL_ONLY_PENDING') entry.remote_history_status = 'APPLIED_SQL_MATCH';
  }
  for (const manifest of [deployable, recovery]) {
    Object.assign(manifest.current_ledger_observation, {
      remote_migration_count: versions.length,
      remote_version_list_sha256: fingerprint,
      latest_version: versions.at(-1),
      local_only_pending_count: 0,
      local_only_pending_versions: [],
    });
  }
  assert.throws(() => assertNoPendingProductionMigrations(deployable, recovery), /explicit deployment block for these nine migrations/);
});
