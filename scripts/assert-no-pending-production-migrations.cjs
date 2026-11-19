#!/usr/bin/env node
'use strict';

const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

const PENDING_STATUS = 'LOCAL_ONLY_PENDING';
// These migration versions require a separate project-owner approval before any deployment can unblock them.
const DEPLOYMENT_BLOCKED_VERSIONS = new Set([
  '20260905175150',
  '20260908071836',
  '20260908090742',
  '20260908091822',
  '20260908101545',
  '20260908204511',
  '20261004132640',
  '20261008192940',
  '20261011193613',
]);
const APPLIED_STATUSES = new Set([
  'APPLIED_MARKER_WITH_ARCHIVED_SQL_MATCH',
  'APPLIED_SQL_MATCH',
  'RECOVERED_FROM_PRODUCTION_LEDGER',
]);
const OBSERVATION_KEYS = [
  'project_ref',
  'remote_migration_count',
  'remote_version_list_sha256',
  'latest_version',
  'active_migration_count',
  'local_only_pending_count',
  'local_only_pending_versions',
];

function sorted(values) {
  return [...values].sort((a, b) => a.localeCompare(b));
}

function assertNoPendingProductionMigrations(deployableManifest, recoveryManifest, blockedVersions = DEPLOYMENT_BLOCKED_VERSIONS) {
  const deployableObservation = deployableManifest?.current_ledger_observation;
  const recoveryObservation = recoveryManifest?.current_ledger_observation;
  const entries = deployableManifest?.deployable_migrations;
  if (!deployableObservation || !recoveryObservation || !Array.isArray(entries)) {
    throw new Error('Production migration manifests are incomplete.');
  }
  if (entries.length !== deployableObservation.active_migration_count) {
    throw new Error('Active migration entries do not match the frozen production observation.');
  }
  if (deployableObservation.project_ref !== 'qxzlnjjzvljtdyewyjhb') {
    throw new Error(`Unexpected production project in migration manifest: ${deployableObservation.project_ref}`);
  }
  const seenVersions = new Set();
  for (const entry of entries) {
    if (!entry || typeof entry.filename !== 'string' ||
        (!APPLIED_STATUSES.has(entry.remote_history_status) && entry.remote_history_status !== PENDING_STATUS)) {
      throw new Error(`Unrecognized production migration entry: ${entry?.filename || '(missing filename)'}`);
    }
    const match = /^(\d{14})_.+\.sql$/.exec(entry.filename);
    if (!match || seenVersions.has(match[1])) throw new Error(`Invalid or duplicate production migration version: ${entry.filename}`);
    seenVersions.add(match[1]);
  }

  for (const key of OBSERVATION_KEYS) {
    const left = JSON.stringify(deployableObservation[key]);
    const right = JSON.stringify(recoveryObservation[key]);
    if (left !== right) throw new Error(`Production migration manifests disagree: ${key}.`);
  }

  const pendingEntries = entries.filter(entry => entry.remote_history_status === PENDING_STATUS);
  const actualVersions = sorted(pendingEntries.map(entry => {
    const match = /^(\d{14})_.+\.sql$/.exec(entry.filename || '');
    if (!match) throw new Error(`Invalid pending migration filename: ${entry.filename}`);
    return match[1];
  }));
  const expectedVersions = recoveryObservation.local_only_pending_versions;
  if (!Array.isArray(expectedVersions) || !expectedVersions.every(version => /^\d{14}$/.test(version)) ||
      new Set(expectedVersions).size !== expectedVersions.length) {
    throw new Error('Frozen production observation has an invalid pending version list.');
  }
  if (JSON.stringify(actualVersions) !== JSON.stringify(sorted(expectedVersions)) ||
      deployableObservation.local_only_pending_count !== actualVersions.length ||
      recoveryObservation.local_only_pending_count !== actualVersions.length) {
    throw new Error('Pending migration entries do not match the frozen production observations.');
  }

  const appliedVersions = sorted(entries
    .filter(entry => APPLIED_STATUSES.has(entry.remote_history_status))
    .map(entry => entry.filename.slice(0, 14)));
  if (appliedVersions.length !== deployableObservation.remote_migration_count) {
    throw new Error('Applied migration count does not match the frozen production ledger count.');
  }
  const appliedVersionHash = crypto.createHash('sha256').update(appliedVersions.join('\n'), 'utf8').digest('hex');
  if (appliedVersionHash !== deployableObservation.remote_version_list_sha256) {
    throw new Error('Applied migration versions do not match the frozen production ledger fingerprint.');
  }
  const stillExplicitlyBlocked = entries.filter(entry => blockedVersions.has(entry.filename.slice(0, 14)));
  if (stillExplicitlyBlocked.length !== blockedVersions.size) {
    throw new Error('The explicit deployment block list does not match the active migration inventory.');
  }
  if (stillExplicitlyBlocked.some(entry => APPLIED_STATUSES.has(entry.remote_history_status))) {
    throw new Error('The explicit deployment block for these nine migrations requires a separately authorized code change.');
  }

  if (pendingEntries.length > 0) {
    const filenames = pendingEntries.map(entry => entry.filename).sort((a, b) => a.localeCompare(b));
    throw new Error(`Refusing production deployment: ${pendingEntries.length} migration(s) remain ${PENDING_STATUS}:\n${filenames.map(filename => ` - ${filename}`).join('\n')}`);
  }

  return {
    projectRef: deployableObservation.project_ref,
    productionHistoryCount: deployableObservation.remote_migration_count,
    ledgerFingerprint: deployableObservation.remote_version_list_sha256,
  };
}

function main() {
  const root = process.cwd();
  const deployableManifest = JSON.parse(fs.readFileSync(path.join(root, 'supabase/deployable-migrations.manifest.json'), 'utf8'));
  const recoveryManifest = JSON.parse(fs.readFileSync(path.join(root, 'supabase/migration-recovery/20261009_production_history_reconciliation_manifest.json'), 'utf8'));
  const result = assertNoPendingProductionMigrations(deployableManifest, recoveryManifest);
  console.log(JSON.stringify({ result: 'PASS', ...result }));
}

if (require.main === module) {
  try { main(); } catch (error) { console.error(error.message); process.exitCode = 1; }
}

module.exports = { assertNoPendingProductionMigrations };
