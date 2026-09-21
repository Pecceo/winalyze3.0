/* eslint-disable @typescript-eslint/no-require-imports */

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');

const {
  buildMaestroEnv,
  createFlowWithAppIdOverride,
  parseArgs,
  resolveRepoPath,
  stripInitialAppRelaunchCommands,
} = require('./android-perf-maestro-runner.cjs');

test('parses required Maestro runner options with safe defaults', () => {
  const options = parseArgs([
    '--flow',
    '.maestro/performance/homepage-duels.yml',
    '--scope',
    'duels',
    '--module',
    'homepage.duels',
    '--run-type',
    'warm',
    '--out',
    '.tmp/performance/duels-warm.md',
  ]);

  assert.equal(options.flow, '.maestro/performance/homepage-duels.yml');
  assert.equal(options.scope, 'duels');
  assert.equal(options.module, 'homepage.duels');
  assert.equal(options.runType, 'warm');
  assert.equal(options.clearLogcat, true);
  assert.equal(options.format, 'markdown');
  assert.equal(options.postFlowWaitMs, 10000);
  assert.equal(options.preFlowWaitMs, 0);
  assert.equal(options.appId, null);
  assert.equal(options.openUrl, null);
});

test('parses optional setup flow and keep-logcat mode', () => {
  const options = parseArgs([
    '--setup-flow',
    '.maestro/performance/setup-authenticated-home.yml',
    '--flow',
    '.maestro/performance/homepage-account.yml',
    '--scope',
    'account',
    '--keep-logcat',
    '--app-id',
    'host.exp.exponent',
    '--skip-app-relaunch',
    '--open-url',
    'exp://127.0.0.1:8081',
    '--post-flow-wait-ms',
    '1500',
    '--pre-flow-wait-ms',
    '2000',
  ]);

  assert.equal(options.setupFlow, '.maestro/performance/setup-authenticated-home.yml');
  assert.equal(options.clearLogcat, false);
  assert.equal(options.appId, 'host.exp.exponent');
  assert.equal(options.openUrl, 'exp://127.0.0.1:8081');
  assert.equal(options.skipAppRelaunch, true);
  assert.equal(options.postFlowWaitMs, 1500);
  assert.equal(options.preFlowWaitMs, 2000);
});

test('can override a Maestro flow app id and skip relaunch in a temporary copy', () => {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'winalyze-runner-test-'));
  const sourceFlow = path.join(tempDir, 'flow.yml');
  fs.writeFileSync(
    sourceFlow,
    ['appId: com.winalyze.app', '---', '- launchApp', ''].join('\n'),
    'utf8',
  );

  const result = createFlowWithAppIdOverride(sourceFlow, 'host.exp.exponent', {
    skipAppRelaunch: true,
  });

  try {
    assert.notEqual(result.flowPath, sourceFlow);
    const overridden = fs.readFileSync(result.flowPath, 'utf8');
    assert.match(overridden, /^appId: host\.exp\.exponent$/m);
    assert.doesNotMatch(overridden, /^- launchApp$/m);
    assert.match(fs.readFileSync(sourceFlow, 'utf8'), /^appId: com\.winalyze\.app$/m);
  } finally {
    result.cleanup();
    fs.rmSync(tempDir, { force: true, recursive: true });
  }

  assert.equal(fs.existsSync(result.flowPath), false);
});

test('strips only leading app relaunch commands from a Maestro flow', () => {
  const stripped = stripInitialAppRelaunchCommands(
    [
      'appId: com.winalyze.app',
      '---',
      '- stopApp',
      '- launchApp',
      '- extendedWaitUntil:',
      '    visible:',
      '      id: screen.home.leagues',
      '- launchApp',
      '',
    ].join('\n'),
  );

  assert.doesNotMatch(stripped, /^- stopApp$/m);
  assert.match(stripped, /^- extendedWaitUntil:$/m);
  assert.match(stripped, /^- launchApp$/m);
});

test('requires skip relaunch and app id when opening a URL via adb', () => {
  assert.throws(
    () =>
      parseArgs([
        '--flow',
        '.maestro/performance/leagues-matchday.yml',
        '--scope',
        'leagues-matchday',
        '--open-url',
        'exp://127.0.0.1:8081',
      ]),
    /--open-url requires --app-id/,
  );

  assert.throws(
    () =>
      parseArgs([
        '--flow',
        '.maestro/performance/leagues-matchday.yml',
        '--scope',
        'leagues-matchday',
        '--app-id',
        'host.exp.exponent',
        '--open-url',
        'exp://127.0.0.1:8081',
      ]),
    /--open-url requires --skip-app-relaunch/,
  );
});

test('accepts leagues scopes and rejects missing flow', () => {
  const leagueOptions = parseArgs([
    '--flow',
    '.maestro/performance/leagues-value-surfaces.yml',
    '--scope',
    'leagues',
    '--module',
    'leagues',
  ]);

  assert.equal(leagueOptions.scope, 'leagues');
  assert.equal(leagueOptions.module, 'leagues');

  assert.throws(
    () => parseArgs(['--flow', '.maestro/performance/homepage-home.yml', '--scope', 'not-a-scope']),
    /Unsupported --scope/,
  );
  assert.throws(() => parseArgs(['--scope', 'home']), /Provide --flow/);
});

test('accepts team and player performance scopes', () => {
  const teamOptions = parseArgs([
    '--flow',
    '.maestro/performance/team-player-details.yml',
    '--scope',
    'team',
  ]);
  const playerOptions = parseArgs([
    '--flow',
    '.maestro/performance/team-player-details.yml',
    '--scope',
    'player',
  ]);
  const combinedOptions = parseArgs([
    '--flow',
    '.maestro/performance/team-player-details.yml',
    '--scope',
    'team-player',
  ]);

  assert.equal(teamOptions.scope, 'team');
  assert.equal(playerOptions.scope, 'player');
  assert.equal(combinedOptions.scope, 'team-player');
});

test('resolves repo-relative paths from the scripts directory', () => {
  const resolved = resolveRepoPath('.maestro/performance/homepage-home.yml');

  assert.equal(resolved, path.resolve(__dirname, '..', '.maestro/performance/homepage-home.yml'));
});

test('maps performance credentials to Maestro-prefixed runner env', () => {
  const env = buildMaestroEnv({
    PERF_TEST_EMAIL: 'local@example.test',
    PERF_TEST_PASSWORD: 'secret',
  });

  assert.equal(env.MAESTRO_PERF_TEST_EMAIL, 'local@example.test');
  assert.equal(env.MAESTRO_PERF_TEST_PASSWORD, 'secret');
});

test('omits credential env for target-only Maestro flows', () => {
  const env = buildMaestroEnv(
    {
      PERF_LEAGUE_ID: '8',
      PERF_TEST_EMAIL: 'local@example.test',
      PERF_TEST_PASSWORD: 'secret',
      KEEP_ME: 'yes',
      MAESTRO_PERF_TEST_EMAIL: 'maestro@example.test',
      MAESTRO_PERF_TEST_PASSWORD: 'maestro-secret',
    },
    { includeCredentials: false },
  );

  assert.equal(env.KEEP_ME, 'yes');
  assert.equal(env.MAESTRO_PERF_LEAGUE_ID, '8');
  assert.equal(env.PERF_TEST_EMAIL, undefined);
  assert.equal(env.PERF_TEST_PASSWORD, undefined);
  assert.equal(env.MAESTRO_PERF_TEST_EMAIL, undefined);
  assert.equal(env.MAESTRO_PERF_TEST_PASSWORD, undefined);
});
