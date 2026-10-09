const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');

function readJson(relativePath) {
  return JSON.parse(fs.readFileSync(path.join(root, relativePath), 'utf8'));
}

function sha256(relativePath) {
  const bytes = fs.readFileSync(path.join(root, relativePath));
  if (bytes.includes(0x0d)) {
    throw new Error(`${relativePath}: CR byte found; governed files must use LF`);
  }
  return crypto.createHash('sha256').update(bytes).digest('hex');
}

function assertHash(relativePath, expected) {
  const actual = sha256(relativePath);
  if (actual !== expected) {
    throw new Error(`${relativePath}: expected ${expected}, got ${actual}`);
  }
}

function sorted(values) {
  return [...values].sort((a, b) => a.localeCompare(b));
}

function assertSameFiles(label, actual, expected) {
  const left = JSON.stringify(sorted(actual));
  const right = JSON.stringify(sorted(expected));
  if (left !== right) {
    throw new Error(`${label}: file inventory differs from manifest`);
  }
}

try {
  const deployable = readJson('supabase/deployable-migrations.manifest.json');
  const provenance = readJson(
    'supabase/migration-recovery/20261009_production_history_reconciliation_manifest.json',
  );

  const activeDirectory = path.join(root, 'supabase', 'migrations');
  const activeFiles = fs
    .readdirSync(activeDirectory)
    .filter((filename) => filename.endsWith('.sql'));
  const declaredActive = deployable.deployable_migrations.map((entry) => entry.filename);
  assertSameFiles('active migrations', activeFiles, declaredActive);

  for (const entry of deployable.deployable_migrations) {
    assertHash(`supabase/migrations/${entry.filename}`, entry.sha256);
  }

  const provenanceActive = provenance.migrations.map((entry) => path.basename(entry.filename));
  assertSameFiles('provenance active migrations', activeFiles, provenanceActive);
  for (const entry of provenance.migrations) {
    assertHash(entry.filename, entry.file_sha256);
  }

  for (const entry of provenance.recovered_from_production_ledger) {
    assertHash(entry.filename, entry.file_sha256);
  }

  const localArchive = provenance.archived_origin_master_local_only;
  const localArchiveDirectory = path.join(root, localArchive.directory);
  const localArchiveFiles = fs
    .readdirSync(localArchiveDirectory)
    .filter((filename) => filename.endsWith('.sql'));
  assertSameFiles(
    'origin-master local-only archive',
    localArchiveFiles,
    localArchive.files.map((entry) => entry.filename),
  );
  for (const entry of localArchive.files) {
    assertHash(`${localArchive.directory}/${entry.filename}`, entry.sha256);
  }

  const remoteArchive = provenance.remote_production_history_archive;
  const remoteArchiveDirectory = path.join(root, remoteArchive.directory);
  const remoteArchiveFiles = fs
    .readdirSync(remoteArchiveDirectory)
    .filter((filename) => filename.endsWith('.sql'));
  assertSameFiles(
    'remote production-history archive',
    remoteArchiveFiles,
    remoteArchive.files.map((entry) => entry.filename),
  );
  for (const entry of remoteArchive.files) {
    assertHash(`${remoteArchive.directory}/${entry.filename}`, entry.sha256);
  }

  console.log(
    JSON.stringify({
      result: 'PASS',
      active: activeFiles.length,
      local_archive: localArchiveFiles.length,
      remote_archive: remoteArchiveFiles.length,
      hash_basis: deployable.hash_policy.basis,
    }),
  );
} catch (error) {
  console.error(JSON.stringify({ result: 'FAIL', error: error.message }));
  process.exitCode = 1;
}
