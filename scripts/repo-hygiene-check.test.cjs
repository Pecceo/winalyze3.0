const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');

const { classify, render, resultCode } = require('./repo-hygiene-check.cjs');

const CHECKER = path.join(__dirname, 'repo-hygiene-check.cjs');

function makeTempDir(t) {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'repo-hygiene-check-'));
  t.after(() => fs.rmSync(directory, { recursive: true, force: true }));
  return directory;
}

function run(command, args, cwd) {
  return spawnSync(command, args, { cwd, encoding: 'utf8' });
}

function git(cwd, ...args) {
  const result = run('git', args, cwd);
  assert.equal(result.status, 0, result.stderr || result.stdout);
}

function runChecker(cwd) {
  return run(process.execPath, [CHECKER], cwd);
}

test('flags only stable tracked hygiene categories', () => {
  const findings = classify([
    'app/team/[id].md',
    'src/modules/leagues/newmodule.md',
    '.copilot/todo_list.json',
    '.tmp/performance/result.md',
    'supabase/.temp/cli-latest',
    'InternalBytecode.js',
    'DATABASE AGGIORNATO AL 26.12.25.txt',
  ]);

  assert.deepEqual(
    findings.map(({ rule }) => rule),
    [
      'runtime-route-markdown',
      'runtime-source-markdown',
      'local-process-artifact',
      'temporary-output',
      'temporary-output',
      'root-local-artifact',
      'root-local-artifact',
    ],
  );
});

test('allows repository documentation and module README files', () => {
  assert.deepEqual(
    classify([
      'docs/blueprints/routes/legacy-route-dumps.md',
      'src/modules/team/overview/README.md',
      'app/team/[id].tsx',
      'scripts/repo-hygiene-check.cjs',
    ]),
    [],
  );
});

test('reports findings without mutation instructions', () => {
  const findings = classify(['app/player/[id].md']);
  const output = render(findings);

  assert.match(output, /FAIL \(1 tracked violation\)/);
  assert.match(output, /Git index/);
  assert.match(output, /untracked files are intentionally ignored/);
  assert.match(output, /Read-only check/);
  assert.doesNotMatch(output, /\b(rm|del|unlink|Move-Item|Remove-Item)\b/i);
  assert.equal(resultCode(findings), 1);
  assert.equal(resultCode([]), 0);
});

test('CLI returns 0 for clean and untracked findings, then 1 once the file is tracked', (t) => {
  const repository = makeTempDir(t);
  git(repository, 'init', '-q');
  fs.writeFileSync(path.join(repository, 'README.md'), '# Temporary repository\n');
  git(repository, 'add', 'README.md');

  const clean = runChecker(repository);
  assert.equal(clean.status, 0, clean.stderr || clean.stdout);
  assert.match(clean.stdout, /PASS/);
  assert.match(clean.stdout, /untracked files are intentionally ignored/);

  fs.mkdirSync(path.join(repository, 'app'));
  fs.writeFileSync(path.join(repository, 'app', 'untracked.md'), '# Untracked\n');

  const untracked = runChecker(repository);
  assert.equal(untracked.status, 0, untracked.stderr || untracked.stdout);
  assert.match(untracked.stdout, /PASS/);

  git(repository, 'add', 'app/untracked.md');

  const tracked = runChecker(repository);
  assert.equal(tracked.status, 1, tracked.stderr || tracked.stdout);
  assert.match(tracked.stdout, /FAIL \(1 tracked violation\)/);
  assert.match(tracked.stdout, /app\/untracked\.md/);
});

test('CLI returns 2 when Git-index inspection cannot run', (t) => {
  const directory = makeTempDir(t);
  const result = runChecker(directory);

  assert.equal(result.status, 2, result.stderr || result.stdout);
  assert.match(result.stderr, /Repo hygiene check: ERROR/);
});
