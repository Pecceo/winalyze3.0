#!/usr/bin/env node
/* eslint-disable @typescript-eslint/no-require-imports, no-console */

const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const { getAndroidToolingContext } = require('./android-tooling.cjs');
const { PERF_LOG_FILTER_GROUPS } = require('./android-perf-log-parser.cjs');

const REPO_ROOT = path.resolve(__dirname, '..');
const VALID_RUN_TYPES = new Set(['cold', 'warm', 'unspecified']);
const DEFAULT_OUT_DIR = '.tmp/performance/flashlight';

function printHelp() {
  console.log('Usage: node scripts/android-perf-flashlight-runner.cjs --flow <path> [options]');
  console.log('');
  console.log('Flashlight options:');
  console.log('  --bundle-id <id>       Android package id, default from app.json');
  console.log('  --flashlight-bin <cmd> Flashlight executable, default: flashlight');
  console.log('  --duration-ms <ms>     Measurement window per iteration, default: 15000');
  console.log('  --iteration-count <n>  Flashlight iterations, default: 3');
  console.log('  --max-retries <n>      Optional Flashlight max retries');
  console.log('  --results-file <path>  Flashlight JSON output path');
  console.log('  --title <text>         Flashlight results title');
  console.log('');
  console.log('Maestro/app-specific options:');
  console.log('  --flow <path>          Maestro target flow measured by Flashlight');
  console.log(
    '  --setup-flow <path>    Optional pre-iteration setup flow, for login/session setup',
  );
  console.log('  --maestro-bin <cmd>    Maestro executable, default: maestro');
  console.log('  --scope <name>         App perf log filter group, e.g. duels, today, leagues');
  console.log('  --module <name>        Optional app perf module override');
  console.log('  --run-type <type>      cold, warm, or unspecified');
  console.log('  --environment <name>   Report environment, default: android emulator');
  console.log('  --mode <name>          Report mode, default: release-like');
  console.log('  --post-flow-wait-ms    App log wait after each flow, default: 2000');
  console.log('');
  console.log('Output options:');
  console.log('  --out-dir <path>       Artifact directory, default: .tmp/performance/flashlight');
  console.log('  --summary-out <path>   Markdown pilot summary path');
  console.log('  --notes <text>         Add notes to app-specific reports and summary');
  console.log('  --dry-run              Print resolved commands without running tools');
  console.log('  --help                 Show this help');
  console.log('');
  console.log('Example:');
  console.log(
    '  node scripts/android-perf-flashlight-runner.cjs --flow .maestro/performance/homepage-duels.yml --scope duels --module homepage.duels --run-type warm --out-dir .tmp/performance/flashlight/duels',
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
    appReportDir: null,
    appReportPrefix: null,
    bundleId: null,
    counterFile: null,
    dryRun: false,
    durationMs: 15000,
    environment: 'android emulator',
    flashlightBin: 'flashlight',
    flow: null,
    help: false,
    internalRunMaestroIteration: false,
    internalRunMaestroSetup: false,
    iterationCount: 3,
    maestroBin: 'maestro',
    maxRetries: null,
    mode: 'release-like',
    module: null,
    notes: null,
    outDir: DEFAULT_OUT_DIR,
    postFlowWaitMs: 2000,
    resultsFile: null,
    runType: 'unspecified',
    scope: 'all',
    setupFlow: null,
    summaryOut: null,
    title: null,
  };

  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];

    if (arg === '--help' || arg === '-h') {
      options.help = true;
      continue;
    }

    if (arg === '--run-maestro-iteration') {
      options.internalRunMaestroIteration = true;
      continue;
    }

    if (arg === '--run-maestro-setup') {
      options.internalRunMaestroSetup = true;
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

    if (arg === '--bundle-id') {
      options.bundleId = readValue(argv, index, arg);
      index += 1;
      continue;
    }

    if (arg === '--flashlight-bin') {
      options.flashlightBin = readValue(argv, index, arg);
      index += 1;
      continue;
    }

    if (arg === '--maestro-bin') {
      options.maestroBin = readValue(argv, index, arg);
      index += 1;
      continue;
    }

    if (arg === '--duration-ms') {
      options.durationMs = parsePositiveInteger(readValue(argv, index, arg), arg);
      index += 1;
      continue;
    }

    if (arg === '--iteration-count') {
      options.iterationCount = parsePositiveInteger(readValue(argv, index, arg), arg);
      index += 1;
      continue;
    }

    if (arg === '--max-retries') {
      options.maxRetries = parseNonNegativeInteger(readValue(argv, index, arg), arg);
      index += 1;
      continue;
    }

    if (arg === '--results-file') {
      options.resultsFile = readValue(argv, index, arg);
      index += 1;
      continue;
    }

    if (arg === '--title') {
      options.title = readValue(argv, index, arg);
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

    if (arg === '--post-flow-wait-ms') {
      options.postFlowWaitMs = parseNonNegativeInteger(readValue(argv, index, arg), arg);
      index += 1;
      continue;
    }

    if (arg === '--out-dir') {
      options.outDir = readValue(argv, index, arg);
      index += 1;
      continue;
    }

    if (arg === '--summary-out') {
      options.summaryOut = readValue(argv, index, arg);
      index += 1;
      continue;
    }

    if (arg === '--app-report-dir') {
      options.appReportDir = readValue(argv, index, arg);
      index += 1;
      continue;
    }

    if (arg === '--app-report-prefix') {
      options.appReportPrefix = readValue(argv, index, arg);
      index += 1;
      continue;
    }

    if (arg === '--counter-file') {
      options.counterFile = readValue(argv, index, arg);
      index += 1;
      continue;
    }

    if (arg === '--notes') {
      options.notes = readValue(argv, index, arg);
      index += 1;
      continue;
    }

    if (arg === '--dry-run') {
      options.dryRun = true;
      continue;
    }

    throw new Error(`Unknown option: ${arg}`);
  }

  if (options.help) return options;

  if (options.internalRunMaestroSetup) {
    if (!options.setupFlow) throw new Error('Provide --setup-flow <path>');
    return options;
  }

  if (!options.flow) {
    throw new Error('Provide --flow <path>');
  }

  if (!PERF_LOG_FILTER_GROUPS[options.scope]) {
    throw new Error(`Unsupported --scope: ${options.scope}`);
  }

  if (!VALID_RUN_TYPES.has(options.runType)) {
    throw new Error(`Unsupported --run-type: ${options.runType}`);
  }

  if (options.internalRunMaestroIteration) {
    if (!options.appReportDir) throw new Error('Provide --app-report-dir <path>');
    if (!options.appReportPrefix) throw new Error('Provide --app-report-prefix <name>');
    if (!options.counterFile) throw new Error('Provide --counter-file <path>');
  }

  return options;
}

function resolveRepoPath(input) {
  if (!input) return null;
  return path.isAbsolute(input) ? input : path.resolve(REPO_ROOT, input);
}

function displayPath(filePath) {
  const relative = path.relative(REPO_ROOT, filePath);
  return relative && !relative.startsWith('..') ? relative.replace(/\\/g, '/') : filePath;
}

function assertFileExists(filePath, label) {
  if (!fs.existsSync(filePath)) {
    throw new Error(`${label} not found: ${filePath}`);
  }
}

function sanitizeFileName(input) {
  return String(input || 'flashlight')
    .replace(/\.[^.]+$/, '')
    .replace(/[^A-Za-z0-9_.-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .toLowerCase();
}

function timestampForFile(date = new Date()) {
  return date
    .toISOString()
    .replace(/[-:]/g, '')
    .replace(/\.\d{3}Z$/, 'Z');
}

function resolveRunConfig(options, context = {}) {
  const ctx = context.androidToolingContext || getAndroidToolingContext();
  const flowPath = resolveRepoPath(options.flow);
  const setupFlowPath = resolveRepoPath(options.setupFlow);

  assertFileExists(flowPath, 'Flow');
  if (setupFlowPath) assertFileExists(setupFlowPath, 'Setup flow');

  const bundleId = options.bundleId || ctx.appId;
  if (!bundleId) {
    throw new Error('Android package id not found. Provide --bundle-id <id>.');
  }

  const flowSlug = sanitizeFileName(path.basename(flowPath));
  const runSlug = [flowSlug, options.runType, timestampForFile(context.now || new Date())]
    .filter(Boolean)
    .join('-');
  const outDir = resolveRepoPath(options.outDir);
  const appReportDir = resolveRepoPath(options.appReportDir || path.join(options.outDir, runSlug));
  const counterFile = resolveRepoPath(options.counterFile || path.join(appReportDir, '.counter'));
  const appReportPrefix = options.appReportPrefix || `${flowSlug}-${options.runType}`;
  const resultsFile = resolveRepoPath(
    options.resultsFile || path.join(options.outDir, `${runSlug}-flashlight-results.json`),
  );
  const summaryOut = resolveRepoPath(
    options.summaryOut || path.join(options.outDir, `${runSlug}-pilot.md`),
  );
  const title =
    options.title || `WinAlyze ${flowSlug} ${options.runType} Flashlight release-like pilot`;

  return {
    ...options,
    appReportDir,
    appReportPrefix,
    bundleId,
    counterFile,
    flowPath,
    outDir,
    resultsFile,
    setupFlowPath,
    summaryOut,
    title,
  };
}

function quoteCommandArg(value) {
  const text = String(value);
  if (/^[A-Za-z0-9_./:=@+-]+$/.test(text)) return text;
  return `"${text.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`;
}

function buildCommandString(command, args) {
  return [command, ...args].map(quoteCommandArg).join(' ');
}

function buildInternalIterationArgs(config) {
  const args = [
    'scripts/android-perf-flashlight-runner.cjs',
    '--run-maestro-iteration',
    '--flow',
    displayPath(config.flowPath),
    '--scope',
    config.scope,
    '--run-type',
    config.runType,
    '--environment',
    config.environment,
    '--mode',
    config.mode,
    '--maestro-bin',
    config.maestroBin,
    '--app-report-dir',
    displayPath(config.appReportDir),
    '--app-report-prefix',
    config.appReportPrefix,
    '--counter-file',
    displayPath(config.counterFile),
    '--post-flow-wait-ms',
    String(config.postFlowWaitMs),
  ];

  if (config.module) {
    args.push('--module', config.module);
  }
  if (config.notes) {
    args.push('--notes', config.notes);
  }

  return args;
}

function buildInternalSetupArgs(config) {
  return [
    'scripts/android-perf-flashlight-runner.cjs',
    '--run-maestro-setup',
    '--setup-flow',
    displayPath(config.setupFlowPath),
    '--maestro-bin',
    config.maestroBin,
  ];
}

function buildFlashlightArgs(config) {
  const testCommand = buildCommandString('node', buildInternalIterationArgs(config));
  const args = [
    'test',
    '--bundleId',
    config.bundleId,
    '--testCommand',
    testCommand,
    '--duration',
    String(config.durationMs),
    '--iterationCount',
    String(config.iterationCount),
    '--resultsFilePath',
    config.resultsFile,
    '--resultsTitle',
    config.title,
  ];

  if (config.maxRetries !== null) {
    args.push('--maxRetries', String(config.maxRetries));
  }

  if (config.setupFlowPath) {
    args.push('--beforeEachCommand', buildCommandString('node', buildInternalSetupArgs(config)));
  }

  return { args, testCommand };
}

function runSpawn(command, args, options = {}) {
  return spawnSync(command, args, {
    cwd: REPO_ROOT,
    encoding: 'utf8',
    shell: false,
    stdio: 'inherit',
    ...options,
  });
}

function commandExists(command) {
  if (command.includes('/') || command.includes('\\') || path.isAbsolute(command)) {
    return fs.existsSync(command) ? command : null;
  }

  const locator = process.platform === 'win32' ? 'where' : 'which';
  const result = spawnSync(locator, [command], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'ignore'],
  });

  if (result.status !== 0) return null;
  return (
    String(result.stdout || '')
      .split(/\r?\n/)
      .find(Boolean) || null
  );
}

function ensureCommandAvailable(command, label) {
  if (commandExists(command)) return;
  throw new Error(`${label} not found on PATH: ${command}`);
}

function readIterationNumber(counterFile) {
  fs.mkdirSync(path.dirname(counterFile), { recursive: true });
  const current = fs.existsSync(counterFile)
    ? Number(String(fs.readFileSync(counterFile, 'utf8') || '').trim())
    : 0;
  const next = Number.isFinite(current) && current >= 0 ? current + 1 : 1;
  fs.writeFileSync(counterFile, `${next}\n`, 'utf8');
  return next;
}

function iterationReportPath(config, iterationNumber) {
  return path.join(
    config.appReportDir,
    `${config.appReportPrefix}-app-perf-${String(iterationNumber).padStart(3, '0')}.md`,
  );
}

function buildMaestroSetupEnv(baseEnv = process.env) {
  const env = { ...baseEnv };
  for (const [key, value] of Object.entries(baseEnv)) {
    if (!key.startsWith('E2E_') || value === undefined) continue;
    env[`MAESTRO_${key}`] = env[`MAESTRO_${key}`] || value;
  }
  return {
    ...env,
    MAESTRO_E2E_TEST_EMAIL: env.MAESTRO_E2E_TEST_EMAIL || env.E2E_TEST_EMAIL,
    MAESTRO_E2E_TEST_PASSWORD: env.MAESTRO_E2E_TEST_PASSWORD || env.E2E_TEST_PASSWORD,
  };
}

function runMaestroSetup(options) {
  const setupFlowPath = resolveRepoPath(options.setupFlow);
  assertFileExists(setupFlowPath, 'Setup flow');

  const result = spawnSync(options.maestroBin, ['--no-ansi', 'test', setupFlowPath], {
    cwd: REPO_ROOT,
    env: buildMaestroSetupEnv(process.env),
    shell: process.platform === 'win32',
    stdio: 'inherit',
  });

  if (result.error) {
    throw result.error;
  }
  if (result.status !== 0) {
    throw new Error(`Maestro setup flow failed with exit code ${result.status}`);
  }
}

function runMaestroIteration(options) {
  const config = resolveRunConfig(options, {
    androidToolingContext: { appId: options.bundleId || 'internal' },
  });
  const iterationNumber = readIterationNumber(config.counterFile);
  const outPath = iterationReportPath(config, iterationNumber);
  fs.mkdirSync(path.dirname(outPath), { recursive: true });

  const runnerArgs = [
    path.join('scripts', 'android-perf-maestro-runner.cjs'),
    '--flow',
    config.flowPath,
    '--scope',
    config.scope,
    '--run-type',
    config.runType,
    '--environment',
    config.environment,
    '--mode',
    config.mode,
    '--format',
    'markdown',
    '--out',
    outPath,
    '--post-flow-wait-ms',
    String(config.postFlowWaitMs),
    '--maestro-bin',
    config.maestroBin,
  ];

  if (config.module) {
    runnerArgs.push('--module', config.module);
  }
  if (config.notes) {
    runnerArgs.push('--notes', config.notes);
  }

  const result = runSpawn('node', runnerArgs);
  if (result.error) {
    throw result.error;
  }
  if (result.status !== 0) {
    throw new Error(`App-specific Maestro perf iteration failed with exit code ${result.status}`);
  }
}

function listMarkdownFiles(dirPath) {
  if (!fs.existsSync(dirPath)) return [];
  return fs
    .readdirSync(dirPath)
    .filter((name) => name.endsWith('.md'))
    .sort()
    .map((name) => path.join(dirPath, name));
}

function renderPilotSummary(config, result) {
  const lines = ['# Flashlight Release-like Pilot', ''];
  lines.push(`- Status: ${result.ok ? 'success' : 'blocked'}`);
  lines.push(`- Flow: ${displayPath(config.flowPath)}`);
  lines.push(`- Scope: ${config.scope}`);
  lines.push(`- Run type: ${config.runType}`);
  lines.push(`- Environment: ${config.environment}`);
  lines.push(`- Mode: ${config.mode}`);
  lines.push(`- Bundle id: ${config.bundleId}`);
  lines.push(`- Iterations: ${config.iterationCount}`);
  lines.push(`- Duration per iteration: ${config.durationMs}ms`);
  if (config.setupFlowPath) {
    lines.push(`- Setup flow: ${displayPath(config.setupFlowPath)}`);
  }
  if (config.notes) {
    lines.push(`- Notes: ${config.notes}`);
  }
  lines.push('');
  lines.push('## Artifacts');
  lines.push('');
  lines.push(`- Flashlight results JSON: ${displayPath(config.resultsFile)}`);
  lines.push(`- App-specific reports: ${displayPath(config.appReportDir)}`);
  lines.push(`- Pilot summary: ${displayPath(config.summaryOut)}`);
  lines.push('');

  const appReports = listMarkdownFiles(config.appReportDir);
  if (appReports.length) {
    lines.push('## App-specific Marker Reports');
    lines.push('');
    for (const reportPath of appReports) {
      lines.push(`- ${displayPath(reportPath)}`);
    }
    lines.push('');
  }

  lines.push('## Commands');
  lines.push('');
  lines.push('```powershell');
  lines.push(buildCommandString(config.flashlightBin, result.flashlightArgs));
  lines.push('```');
  lines.push('');
  lines.push('To open the Flashlight web report after a successful run:');
  lines.push('');
  lines.push('```powershell');
  lines.push(buildCommandString(config.flashlightBin, ['report', config.resultsFile]));
  lines.push('```');
  lines.push('');

  if (!result.ok) {
    lines.push('## Blocker');
    lines.push('');
    lines.push(result.errorMessage || 'Flashlight pilot did not complete in this environment.');
    lines.push('');
  }

  lines.push('## Recommendation');
  lines.push('');
  lines.push(
    result.ok
      ? 'Use this as a manual release-like profiling pilot only until the same flow is stable across repeated local runs.'
      : 'Keep Flashlight as blocked/manual until the missing local dependency or Android target is available, then rerun the command above before extending coverage.',
  );
  lines.push('');

  return lines.join('\n');
}

function writePilotSummary(config, result) {
  fs.mkdirSync(path.dirname(config.summaryOut), { recursive: true });
  fs.writeFileSync(config.summaryOut, renderPilotSummary(config, result), 'utf8');
  console.error(`Wrote Flashlight pilot summary: ${config.summaryOut}`);
}

function runFlashlight(config) {
  fs.mkdirSync(config.outDir, { recursive: true });
  fs.mkdirSync(config.appReportDir, { recursive: true });
  if (fs.existsSync(config.counterFile)) fs.rmSync(config.counterFile, { force: true });

  const { args, testCommand } = buildFlashlightArgs(config);
  let result = null;
  let availabilityError = null;

  try {
    ensureCommandAvailable(config.flashlightBin, 'Flashlight CLI');
    result = runSpawn(config.flashlightBin, args);
  } catch (error) {
    availabilityError = error;
  }

  if (availabilityError) {
    writePilotSummary(config, {
      errorMessage: `${availabilityError.message}. Install Flashlight locally, then rerun the command above.`,
      flashlightArgs: args,
      ok: false,
      testCommand,
    });
    throw availabilityError;
  }

  const ok = !result.error && result.status === 0;
  const errorMessage = result.error
    ? result.error.message
    : ok
      ? null
      : `Flashlight exited with code ${result.status}`;

  writePilotSummary(config, {
    errorMessage,
    flashlightArgs: args,
    ok,
    testCommand,
  });

  if (!ok) {
    throw new Error(errorMessage);
  }
}

function main() {
  const options = parseArgs(process.argv.slice(2));

  if (options.help) {
    printHelp();
    return;
  }

  if (options.internalRunMaestroSetup) {
    runMaestroSetup(options);
    return;
  }

  if (options.internalRunMaestroIteration) {
    runMaestroIteration(options);
    return;
  }

  const config = resolveRunConfig(options);
  const { args, testCommand } = buildFlashlightArgs(config);

  if (options.dryRun) {
    console.log(
      JSON.stringify(
        {
          appReportDir: config.appReportDir,
          beforeEachCommand: config.setupFlowPath
            ? buildCommandString('node', buildInternalSetupArgs(config))
            : null,
          bundleId: config.bundleId,
          flashlightArgs: args,
          flashlightCommand: buildCommandString(config.flashlightBin, args),
          resultsFile: config.resultsFile,
          summaryOut: config.summaryOut,
          testCommand,
        },
        null,
        2,
      ),
    );
    return;
  }

  runFlashlight(config);
}

if (require.main === module) {
  try {
    main();
  } catch (error) {
    console.error((error && error.message) || String(error));
    process.exit(1);
  }
}

module.exports = {
  buildFlashlightArgs,
  buildInternalIterationArgs,
  buildInternalSetupArgs,
  buildMaestroSetupEnv,
  iterationReportPath,
  parseArgs,
  quoteCommandArg,
  readIterationNumber,
  resolveRunConfig,
  sanitizeFileName,
};
