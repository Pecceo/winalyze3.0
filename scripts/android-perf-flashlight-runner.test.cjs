/* eslint-disable @typescript-eslint/no-require-imports */

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');

const {
  buildFlashlightArgs,
  buildInternalIterationArgs,
  buildInternalSetupArgs,
  buildMaestroSetupEnv,
  iterationReportPath,
  parseArgs,
  readIterationNumber,
  resolveRunConfig,
  sanitizeFileName,
} = require('./android-perf-flashlight-runner.cjs');

function makeTempFlow(name = 'flow.yml') {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'winalyze-flashlight-test-'));
  const flowPath = path.join(tempDir, name);
  fs.writeFileSync(flowPath, ['appId: com.tempo.testtempo', '---', '- launchApp', ''].join('\n'));
  return { cleanup: () => fs.rmSync(tempDir, { force: true, recursive: true }), flowPath, tempDir };
}

test('parses Flashlight runner options with release-like defaults', () => {
  const options = parseArgs([
    '--flow',
    '.maestro/performance/homepage-duels.yml',
    '--scope',
    'duels',
    '--module',
    'homepage.duels',
    '--run-type',
    'warm',
  ]);

  assert.equal(options.flow, '.maestro/performance/homepage-duels.yml');
  assert.equal(options.scope, 'duels');
  assert.equal(options.module, 'homepage.duels');
  assert.equal(options.runType, 'warm');
  assert.equal(options.mode, 'release-like');
  assert.equal(options.durationMs, 15000);
  assert.equal(options.iterationCount, 3);
  assert.equal(options.postFlowWaitMs, 2000);
});

test('builds Flashlight command around an internal Maestro iteration command', () => {
  const { cleanup, flowPath, tempDir } = makeTempFlow('homepage-duels.yml');

  try {
    const options = parseArgs([
      '--flow',
      flowPath,
      '--scope',
      'duels',
      '--module',
      'homepage.duels',
      '--run-type',
      'warm',
      '--duration-ms',
      '12000',
      '--iteration-count',
      '2',
      '--max-retries',
      '1',
      '--out-dir',
      path.join(tempDir, 'out'),
    ]);
    const config = resolveRunConfig(options, {
      androidToolingContext: { appId: 'com.tempo.testtempo' },
      now: new Date('2026-05-10T08:00:00.000Z'),
    });
    const { args, testCommand } = buildFlashlightArgs(config);

    assert.deepEqual(args.slice(0, 5), [
      'test',
      '--bundleId',
      'com.tempo.testtempo',
      '--testCommand',
      testCommand,
    ]);
    assert.ok(testCommand.includes('--run-maestro-iteration'));
    assert.ok(testCommand.includes('--scope duels'));
    assert.ok(testCommand.includes('--module homepage.duels'));
    assert.ok(args.includes('--duration'));
    assert.ok(args.includes('12000'));
    assert.ok(args.includes('--iterationCount'));
    assert.ok(args.includes('2'));
    assert.ok(args.includes('--maxRetries'));
    assert.ok(args.includes('1'));
    assert.equal(config.mode, 'release-like');
    assert.match(
      config.resultsFile,
      /homepage-duels-warm-20260510T080000Z-flashlight-results\.json$/,
    );
  } finally {
    cleanup();
  }
});

test('adds setup flow as a Flashlight beforeEach command', () => {
  const target = makeTempFlow('target.yml');
  const setup = makeTempFlow('setup.yml');

  try {
    const options = parseArgs([
      '--flow',
      target.flowPath,
      '--setup-flow',
      setup.flowPath,
      '--scope',
      'today',
    ]);
    const config = resolveRunConfig(options, {
      androidToolingContext: { appId: 'com.tempo.testtempo' },
      now: new Date('2026-05-10T08:00:00.000Z'),
    });
    const { args } = buildFlashlightArgs(config);
    const beforeEachIndex = args.indexOf('--beforeEachCommand');

    assert.notEqual(beforeEachIndex, -1);
    assert.ok(args[beforeEachIndex + 1].includes('--run-maestro-setup'));
    assert.ok(args[beforeEachIndex + 1].includes('setup.yml'));
    assert.deepEqual(buildInternalSetupArgs(config).slice(0, 2), [
      'scripts/android-perf-flashlight-runner.cjs',
      '--run-maestro-setup',
    ]);
  } finally {
    target.cleanup();
    setup.cleanup();
  }
});

test('increments app-specific report paths for Flashlight iterations', () => {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'winalyze-flashlight-counter-'));
  const counterFile = path.join(tempDir, '.counter');

  try {
    assert.equal(readIterationNumber(counterFile), 1);
    assert.equal(readIterationNumber(counterFile), 2);
    assert.equal(
      iterationReportPath(
        {
          appReportDir: tempDir,
          appReportPrefix: 'homepage-duels-warm',
        },
        2,
      ),
      path.join(tempDir, 'homepage-duels-warm-app-perf-002.md'),
    );
  } finally {
    fs.rmSync(tempDir, { force: true, recursive: true });
  }
});

test('maps legacy E2E env to Maestro setup env', () => {
  const env = buildMaestroSetupEnv({
    E2E_LEAGUE_ID: '8',
    E2E_TEST_EMAIL: 'local@example.test',
    E2E_TEST_PASSWORD: 'secret',
  });

  assert.equal(env.MAESTRO_E2E_LEAGUE_ID, '8');
  assert.equal(env.MAESTRO_E2E_TEST_EMAIL, 'local@example.test');
  assert.equal(env.MAESTRO_E2E_TEST_PASSWORD, 'secret');
});

test('validates scopes and sanitizes artifact names', () => {
  assert.throws(
    () => parseArgs(['--flow', '.maestro/performance/homepage-home.yml', '--scope', 'missing']),
    /Unsupported --scope/,
  );
  assert.equal(sanitizeFileName('Homepage Duels Pilot.yml'), 'homepage-duels-pilot');

  const args = buildInternalIterationArgs({
    appReportDir: 'out',
    appReportPrefix: 'prefix',
    counterFile: 'out/.counter',
    environment: 'android emulator',
    flowPath: path.resolve('flow.yml'),
    maestroBin: 'maestro',
    mode: 'release-like',
    module: null,
    notes: null,
    postFlowWaitMs: 2000,
    runType: 'warm',
    scope: 'duels',
  });

  assert.ok(args.includes('--run-maestro-iteration'));
  assert.ok(args.includes('--post-flow-wait-ms'));
});
