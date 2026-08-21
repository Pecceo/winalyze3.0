#!/usr/bin/env node
/* eslint-disable @typescript-eslint/no-require-imports, no-console */

const { spawn, spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const { getAndroidToolingContext } = require('./android-tooling.cjs');
const {
  PERF_LOG_FILTER_GROUPS,
  buildPerformanceReport,
  parsePerformanceLogLine,
  renderMarkdownReport,
} = require('./android-perf-log-parser.cjs');

const REPO_ROOT = path.resolve(__dirname, '..');
const VALID_FORMATS = new Set(['json', 'markdown']);
const VALID_RUN_TYPES = new Set(['cold', 'warm', 'unspecified']);

function printHelp() {
  console.log('Usage: node scripts/android-perf-maestro-runner.cjs --flow <path> [options]');
  console.log('');
  console.log('Maestro options:');
  console.log('  --flow <path>          Performance flow to run while collecting logcat');
  console.log('  --setup-flow <path>    Optional pre-collection flow, for login/session setup');
  console.log('  --maestro-bin <name>   Maestro executable, default: maestro');
  console.log(
    '  --app-id <id>          Override the flow appId at runtime, e.g. host.exp.exponent',
  );
  console.log('  --open-url <url>       Open a deep link with adb before the target flow');
  console.log('  --skip-app-relaunch    Remove leading stopApp/launchApp in a temporary flow copy');
  console.log(
    '  --pre-flow-wait-ms     Wait after adb open-url before Maestro target flow, default: 0',
  );
  console.log('  --post-flow-wait-ms    Extra logcat collection after the flow, default: 10000');
  console.log('');
  console.log('Log/report options:');
  console.log(
    '  --scope <name>         Log filter group, e.g. all, home, leagues, team-player, match',
  );
  console.log('  --module <name>        Override inferred module or flow name');
  console.log('  --run-type <type>      cold, warm, or unspecified');
  console.log('  --environment <name>   Report environment, default: android emulator');
  console.log('  --mode <name>          Report mode, default: dev');
  console.log('  --format <format>      json or markdown, default: markdown');
  console.log('  --out <path>           Write report output to a file');
  console.log('  --notes <text>         Add short report notes');
  console.log('  --clear-logcat         Clear adb logcat before collection, default');
  console.log('  --keep-logcat          Do not clear adb logcat before collection');
  console.log('  --dry-run              Print resolved options without running adb or Maestro');
  console.log('  --help                 Show this help');
  console.log('');
  console.log('Examples:');
  console.log(
    '  node scripts/android-perf-maestro-runner.cjs --flow .maestro/performance/homepage-duels.yml --scope duels --module homepage.duels --run-type warm --out .tmp/performance/duels-warm.md',
  );
  console.log(
    '  node scripts/android-perf-maestro-runner.cjs --setup-flow .maestro/performance/setup-authenticated-home.yml --flow .maestro/performance/homepage-account.yml --scope account --module homepage.account --run-type cold --out .tmp/performance/account-cold.md',
  );
}

function readValue(argv, index, flag) {
  const value = argv[index + 1];
  if (!value || value.startsWith('--')) {
    throw new Error(`Missing value for ${flag}`);
  }
  return value;
}

function parsePositiveInteger(value, flag) {
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed <= 0) {
    throw new Error(`${flag} must be a positive integer`);
  }
  return parsed;
}

function parseNonNegativeInteger(value, flag) {
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed < 0) {
    throw new Error(`${flag} must be a non-negative integer`);
  }
  return parsed;
}

function parseArgs(argv) {
  const options = {
    clearLogcat: true,
    dryRun: false,
    environment: 'android emulator',
    appId: null,
    flow: null,
    format: 'markdown',
    maestroBin: 'maestro',
    mode: 'dev',
    module: null,
    notes: null,
    openUrl: null,
    out: null,
    postFlowWaitMs: 10000,
    preFlowWaitMs: 0,
    runType: 'unspecified',
    scope: 'all',
    setupFlow: null,
    skipAppRelaunch: false,
  };

  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];

    if (arg === '--help' || arg === '-h') {
      options.help = true;
      continue;
    }

    if (arg === '--flow') {
      options.flow = readValue(argv, index, arg);
      index += 1;
      continue;
    }

    if (arg === '--setup-flow') {
      options.setupFlow = readValue(argv, index, arg);
      index += 1;
      continue;
    }

    if (arg === '--maestro-bin') {
      options.maestroBin = readValue(argv, index, arg);
      index += 1;
      continue;
    }

    if (arg === '--app-id') {
      options.appId = readValue(argv, index, arg);
      index += 1;
      continue;
    }

    if (arg === '--open-url') {
      options.openUrl = readValue(argv, index, arg);
      index += 1;
      continue;
    }

    if (arg === '--skip-app-relaunch') {
      options.skipAppRelaunch = true;
      continue;
    }

    if (arg === '--post-flow-wait-ms') {
      options.postFlowWaitMs = parsePositiveInteger(readValue(argv, index, arg), arg);
      index += 1;
      continue;
    }

    if (arg === '--pre-flow-wait-ms') {
      options.preFlowWaitMs = parseNonNegativeInteger(readValue(argv, index, arg), arg);
      index += 1;
      continue;
    }

    if (arg === '--scope') {
      options.scope = readValue(argv, index, arg);
      index += 1;
      continue;
    }

    if (arg === '--module') {
      options.module = readValue(argv, index, arg);
      index += 1;
      continue;
    }

    if (arg === '--run-type') {
      options.runType = readValue(argv, index, arg);
      index += 1;
      continue;
    }

    if (arg === '--environment') {
      options.environment = readValue(argv, index, arg);
      index += 1;
      continue;
    }

    if (arg === '--mode') {
      options.mode = readValue(argv, index, arg);
      index += 1;
      continue;
    }

    if (arg === '--format') {
      options.format = readValue(argv, index, arg);
      index += 1;
      continue;
    }

    if (arg === '--out' || arg === '--output') {
      options.out = readValue(argv, index, arg);
      index += 1;
      continue;
    }

    if (arg === '--notes') {
      options.notes = readValue(argv, index, arg);
      index += 1;
      continue;
    }

    if (arg === '--clear-logcat') {
      options.clearLogcat = true;
      continue;
    }

    if (arg === '--keep-logcat') {
      options.clearLogcat = false;
      continue;
    }

    if (arg === '--dry-run') {
      options.dryRun = true;
      continue;
    }

    throw new Error(`Unknown option: ${arg}`);
  }

  if (options.help) return options;

  if (!options.flow) {
    throw new Error('Provide --flow <path>');
  }

  if (!PERF_LOG_FILTER_GROUPS[options.scope]) {
    throw new Error(`Unsupported --scope: ${options.scope}`);
  }

  if (!VALID_RUN_TYPES.has(options.runType)) {
    throw new Error(`Unsupported --run-type: ${options.runType}`);
  }

  if (!VALID_FORMATS.has(options.format)) {
    throw new Error(`Unsupported --format: ${options.format}`);
  }

  if (options.openUrl && !options.appId) {
    throw new Error('--open-url requires --app-id so adb can force-stop the target app first');
  }

  if (options.openUrl && !options.skipAppRelaunch) {
    throw new Error(
      '--open-url requires --skip-app-relaunch because adb opens the app before Maestro',
    );
  }

  return options;
}

function resolveRepoPath(input) {
  if (!input) return null;
  return path.isAbsolute(input) ? input : path.resolve(REPO_ROOT, input);
}

function assertFileExists(filePath, label) {
  if (!fs.existsSync(filePath)) {
    throw new Error(`${label} not found: ${filePath}`);
  }
}

function stripInitialAppRelaunchCommands(content) {
  const newline = content.includes('\r\n') ? '\r\n' : '\n';
  const lines = content.split(/\r?\n/);
  const separatorIndex = lines.findIndex((line) => line.trim() === '---');

  if (separatorIndex === -1) return content;

  let index = separatorIndex + 1;
  while (index < lines.length && !lines[index].trim()) index += 1;

  if (lines[index]?.trim() === '- stopApp') {
    lines.splice(index, 1);
  }

  while (index < lines.length && !lines[index].trim()) index += 1;

  if (lines[index]?.trim() === '- launchApp') {
    lines.splice(index, 1);
  }

  return lines.join(newline);
}

function createFlowWithAppIdOverride(flowPath, appId, flowOptions = {}) {
  const skipAppRelaunch = flowOptions.skipAppRelaunch === true;

  if (!appId && !skipAppRelaunch) {
    return {
      cleanup: () => {},
      flowPath,
    };
  }

  let content = fs.readFileSync(flowPath, 'utf8');
  if (appId && !/^appId:\s*.+$/m.test(content)) {
    throw new Error(`Flow does not define appId: ${flowPath}`);
  }

  if (appId) {
    content = content.replace(/^appId:\s*.+$/m, `appId: ${appId}`);
  }
  if (skipAppRelaunch) {
    content = stripInitialAppRelaunchCommands(content);
  }

  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'winalyze-maestro-flow-'));
  const tempFlowPath = path.join(tempDir, path.basename(flowPath));
  fs.writeFileSync(tempFlowPath, content, 'utf8');

  return {
    cleanup: () => fs.rmSync(tempDir, { force: true, recursive: true }),
    flowPath: tempFlowPath,
  };
}

function displayPath(filePath) {
  const relative = path.relative(REPO_ROOT, filePath);
  return relative && !relative.startsWith('..') ? relative : filePath;
}

function clearLogcat(adbPath) {
  const result = spawnSync(adbPath, ['logcat', '-c'], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  if (result.status !== 0) {
    throw new Error(String(result.stderr || result.stdout || 'Failed to clear logcat').trim());
  }
}

function runAdb(adbPath, args, label) {
  const result = spawnSync(adbPath, args, {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  if (result.status !== 0) {
    throw new Error(
      `${label} failed: ${String(result.stderr || result.stdout || 'adb command failed').trim()}`,
    );
  }
}

function sleep(ms) {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

function buildMaestroEnv(baseEnv = process.env, envOptions = {}) {
  const env = { ...baseEnv };
  const includeCredentials = envOptions.includeCredentials !== false;

  for (const [key, value] of Object.entries(baseEnv)) {
    if (!key.startsWith('PERF_') || value === undefined) continue;
    const maestroKey = `MAESTRO_${key}`;
    env[maestroKey] = env[maestroKey] || value;
  }

  if (!includeCredentials) {
    delete env.MAESTRO_PERF_TEST_EMAIL;
    delete env.MAESTRO_PERF_TEST_PASSWORD;
    delete env.PERF_TEST_EMAIL;
    delete env.PERF_TEST_PASSWORD;
    return env;
  }

  return {
    ...env,
    MAESTRO_PERF_TEST_EMAIL: env.MAESTRO_PERF_TEST_EMAIL || env.PERF_TEST_EMAIL,
    MAESTRO_PERF_TEST_PASSWORD: env.MAESTRO_PERF_TEST_PASSWORD || env.PERF_TEST_PASSWORD,
  };
}

async function openUrlWithAdb(adbPath, options) {
  runAdb(adbPath, ['shell', 'am', 'force-stop', options.appId], 'adb force-stop');
  await sleep(1000);
  runAdb(
    adbPath,
    ['shell', 'am', 'start', '-a', 'android.intent.action.VIEW', '-d', options.openUrl],
    'adb open-url',
  );
}

function runMaestroFlow(options, flowPath, label) {
  return new Promise((resolve, reject) => {
    const args = ['--no-ansi', 'test', flowPath];
    console.error(`[maestro:${label}] ${options.maestroBin} ${args.join(' ')}`);

    const child = spawn(options.maestroBin, args, {
      cwd: REPO_ROOT,
      env: buildMaestroEnv(process.env, { includeCredentials: label === 'setup' }),
      shell: process.platform === 'win32',
      stdio: 'inherit',
    });

    child.on('error', (error) => {
      reject(
        new Error(
          error && error.code === 'ENOENT'
            ? 'Maestro CLI not found. Install Maestro or pass --maestro-bin.'
            : error.message,
        ),
      );
    });

    child.on('exit', (code) => {
      if (code === 0) {
        resolve();
        return;
      }
      reject(new Error(`Maestro ${label} flow failed with exit code ${code}`));
    });
  });
}

function createLogcatCollector(ctx, options) {
  if (!ctx.adbPath) {
    throw new Error('adb not found. Run `npm run android:doctor` first.');
  }

  const patterns = PERF_LOG_FILTER_GROUPS[options.scope];
  const records = [];
  const rawLines = [];
  let pending = '';

  const child = spawn(ctx.adbPath, ['logcat', '-v', 'time'], {
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  child.stdout.on('data', (chunk) => {
    pending += String(chunk || '');
    const lines = pending.split(/\r?\n/);
    pending = lines.pop() || '';

    for (const line of lines) {
      if (!patterns.some((pattern) => line.includes(pattern))) continue;

      rawLines.push(line);
      const record = parsePerformanceLogLine(line, {
        module: options.module,
        runType: options.runType,
      });
      if (record) records.push(record);
    }
  });

  child.stderr.on('data', (chunk) => {
    const text = String(chunk || '').trim();
    if (text) console.error(text);
  });

  const stop = () =>
    new Promise((resolve) => {
      if (child.killed) {
        resolve();
        return;
      }

      const timer = setTimeout(resolve, 2000);
      child.once('exit', () => {
        clearTimeout(timer);
        resolve();
      });
      child.kill('SIGINT');
    });

  return {
    rawLines,
    records,
    stop,
  };
}

function renderReport(report, format) {
  if (format === 'json') return `${JSON.stringify(report, null, 2)}\n`;
  return renderMarkdownReport(report);
}

function writeOutput(output, outPath) {
  if (!outPath) {
    process.stdout.write(output);
    return;
  }

  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, output, 'utf8');
  console.error(`Wrote performance report: ${outPath}`);
}

async function main() {
  const options = parseArgs(process.argv.slice(2));

  if (options.help) {
    printHelp();
    return;
  }

  const flowPath = resolveRepoPath(options.flow);
  const setupFlowPath = resolveRepoPath(options.setupFlow);

  assertFileExists(flowPath, 'Flow');
  if (setupFlowPath) assertFileExists(setupFlowPath, 'Setup flow');

  if (options.dryRun) {
    console.log(
      JSON.stringify(
        {
          ...options,
          flowPath,
          setupFlowPath,
        },
        null,
        2,
      ),
    );
    return;
  }

  const effectiveFlow = createFlowWithAppIdOverride(flowPath, options.appId, {
    skipAppRelaunch: options.skipAppRelaunch,
  });
  const effectiveSetupFlow = setupFlowPath
    ? createFlowWithAppIdOverride(setupFlowPath, options.appId)
    : null;

  try {
    if (effectiveSetupFlow) {
      await runMaestroFlow(options, effectiveSetupFlow.flowPath, 'setup');
    }

    const ctx = getAndroidToolingContext();
    if (!ctx.adbPath) {
      throw new Error('adb not found. Run `npm run android:doctor` first.');
    }

    if (options.clearLogcat) {
      clearLogcat(ctx.adbPath);
    }

    const collector = createLogcatCollector(ctx, options);
    let flowError = null;

    try {
      if (options.openUrl) {
        await openUrlWithAdb(ctx.adbPath, options);
      }
      if (options.preFlowWaitMs > 0) {
        await sleep(options.preFlowWaitMs);
      }
      await runMaestroFlow(options, effectiveFlow.flowPath, 'target');
    } catch (error) {
      flowError = error;
    }

    await sleep(options.postFlowWaitMs);
    await collector.stop();

    if (flowError) {
      throw flowError;
    }

    const report = buildPerformanceReport(collector.records, {
      environment: options.environment,
      mode: options.mode,
      module: options.module,
      notes: options.notes,
      runType: options.runType,
      scope: options.scope,
      source: `maestro ${displayPath(flowPath)} + adb logcat scope=${options.scope}${
        options.appId ? ` appId=${options.appId}` : ''
      }${options.openUrl ? ` openUrl=${options.openUrl}` : ''}${
        options.skipAppRelaunch ? ' skipAppRelaunch=true' : ''
      }`,
    });

    writeOutput(renderReport(report, options.format), options.out);

    if (!collector.records.length) {
      throw new Error(
        `No parseable performance summary lines found for scope=${options.scope}. Raw matching log lines: ${collector.rawLines.length}.`,
      );
    }
  } finally {
    effectiveFlow.cleanup();
    if (effectiveSetupFlow) effectiveSetupFlow.cleanup();
  }
}

if (require.main === module) {
  main().catch((error) => {
    console.error((error && error.message) || String(error));
    process.exit(1);
  });
}

module.exports = {
  buildMaestroEnv,
  createFlowWithAppIdOverride,
  openUrlWithAdb,
  parseArgs,
  resolveRepoPath,
  stripInitialAppRelaunchCommands,
};
