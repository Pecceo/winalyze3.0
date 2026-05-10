#!/usr/bin/env node
/* eslint-disable @typescript-eslint/no-require-imports, no-console */

const { spawn, spawnSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const { getAndroidToolingContext } = require('./android-tooling.cjs');
const {
  PERF_LOG_FILTER_GROUPS,
  buildPerformanceReport,
  parsePerformanceLogLine,
  parsePerformanceLogText,
  renderMarkdownReport,
} = require('./android-perf-log-parser.cjs');

const VALID_FORMATS = new Set(['json', 'markdown']);
const VALID_RUN_TYPES = new Set(['cold', 'warm', 'unspecified']);

function printHelp() {
  console.log('Usage: node scripts/android-perf-report.cjs [options]');
  console.log('');
  console.log('Input options:');
  console.log('  --input <path|->      Read collected log lines from a file, or stdin with "-"');
  console.log(
    '  --stream              Read live adb logcat until Ctrl+C, --duration-ms, or --max-records',
  );
  console.log(
    '  --scope <name>        Filter group for live logcat, e.g. all, home, leagues, team-player, match',
  );
  console.log('  --clear               Clear adb logcat before --stream collection');
  console.log('  --duration-ms <ms>    Stop --stream collection after the given duration');
  console.log('  --max-records <n>     Stop --stream collection after n parsed summary records');
  console.log('');
  console.log('Report options:');
  console.log('  --run-type <type>     cold, warm, or unspecified');
  console.log('  --module <name>       Override inferred module or flow name');
  console.log('  --environment <name>  Report environment, default: android emulator');
  console.log('  --mode <name>         Report mode, default: dev');
  console.log('  --format <format>     json or markdown, default: markdown');
  console.log(
    '  --out <path>          Write output to a file, for example .tmp/performance/duels.md',
  );
  console.log('  --notes <text>        Add short report notes');
  console.log('  --dry-run             Print resolved options without reading adb or files');
  console.log('  --help                Show this help');
  console.log('');
  console.log('Examples:');
  console.log(
    '  node scripts/android-perf-report.cjs --input .tmp/performance/duels.log --run-type cold --module homepage.duels',
  );
  console.log(
    '  node scripts/android-perf-report.cjs --input - --run-type warm --format json < .tmp/performance/home.log',
  );
  console.log(
    '  node scripts/android-perf-report.cjs --stream --scope duels --clear --run-type warm --out .tmp/performance/duels-warm.md',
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

function parseArgs(argv) {
  const options = {
    clear: false,
    dryRun: false,
    durationMs: null,
    environment: 'android emulator',
    format: 'markdown',
    inputs: [],
    maxRecords: null,
    mode: 'dev',
    module: null,
    notes: null,
    out: null,
    runType: 'unspecified',
    scope: 'all',
    stream: false,
  };

  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];

    if (arg === '--help' || arg === '-h') {
      options.help = true;
      continue;
    }

    if (arg === '--input' || arg === '-i') {
      options.inputs.push(readValue(argv, index, arg));
      index += 1;
      continue;
    }

    if (arg === '--stream') {
      options.stream = true;
      continue;
    }

    if (arg === '--scope') {
      options.scope = readValue(argv, index, arg);
      index += 1;
      continue;
    }

    if (arg === '--clear') {
      options.clear = true;
      continue;
    }

    if (arg === '--duration-ms') {
      options.durationMs = parsePositiveInteger(readValue(argv, index, arg), arg);
      index += 1;
      continue;
    }

    if (arg === '--max-records') {
      options.maxRecords = parsePositiveInteger(readValue(argv, index, arg), arg);
      index += 1;
      continue;
    }

    if (arg === '--run-type') {
      options.runType = readValue(argv, index, arg);
      index += 1;
      continue;
    }

    if (arg === '--module') {
      options.module = readValue(argv, index, arg);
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

    if (arg === '--dry-run') {
      options.dryRun = true;
      continue;
    }

    throw new Error(`Unknown option: ${arg}`);
  }

  if (!VALID_FORMATS.has(options.format)) {
    throw new Error(`Unsupported --format: ${options.format}`);
  }

  if (!VALID_RUN_TYPES.has(options.runType)) {
    throw new Error(`Unsupported --run-type: ${options.runType}`);
  }

  if (!PERF_LOG_FILTER_GROUPS[options.scope]) {
    throw new Error(`Unsupported --scope: ${options.scope}`);
  }

  if (options.stream && options.inputs.length) {
    throw new Error('Use either --stream or --input, not both');
  }

  return options;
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

function readStdin() {
  return new Promise((resolve, reject) => {
    let text = '';

    process.stdin.setEncoding('utf8');
    process.stdin.on('data', (chunk) => {
      text += chunk;
    });
    process.stdin.on('error', reject);
    process.stdin.on('end', () => resolve(text));
  });
}

async function readInputRecords(options) {
  const records = [];
  const sources = [];

  for (const input of options.inputs) {
    const text = input === '-' ? await readStdin() : fs.readFileSync(input, 'utf8');
    sources.push(input === '-' ? 'stdin' : input);
    records.push(
      ...parsePerformanceLogText(text, {
        module: options.module,
        runType: options.runType,
      }),
    );
  }

  return { records, source: sources.join(', ') };
}

function streamLogcatRecords(options) {
  return new Promise((resolve, reject) => {
    const ctx = getAndroidToolingContext();
    if (!ctx.adbPath) {
      reject(new Error('adb not found. Run `npm run android:doctor` first.'));
      return;
    }

    if (options.clear) clearLogcat(ctx.adbPath);

    const records = [];
    const patterns = PERF_LOG_FILTER_GROUPS[options.scope];
    let pending = '';
    let finished = false;
    let durationTimer = null;

    const child = spawn(ctx.adbPath, ['logcat', '-v', 'time'], {
      stdio: ['ignore', 'pipe', 'pipe'],
    });

    const finish = () => {
      if (finished) return;
      finished = true;
      if (durationTimer) clearTimeout(durationTimer);
      child.kill('SIGINT');
      process.off('SIGINT', finish);
      resolve({ records, source: `adb logcat scope=${options.scope}` });
    };

    if (options.durationMs) {
      durationTimer = setTimeout(finish, options.durationMs);
    }

    child.stdout.on('data', (chunk) => {
      pending += String(chunk || '');
      const lines = pending.split(/\r?\n/);
      pending = lines.pop() || '';

      for (const line of lines) {
        if (!patterns.some((pattern) => line.includes(pattern))) continue;

        const record = parsePerformanceLogLine(line, {
          module: options.module,
          runType: options.runType,
        });

        if (!record) continue;
        records.push(record);

        if (options.maxRecords && records.length >= options.maxRecords) {
          finish();
          break;
        }
      }
    });

    child.stderr.on('data', (chunk) => {
      const text = String(chunk || '').trim();
      if (text) console.error(text);
    });

    child.on('error', (error) => {
      process.off('SIGINT', finish);
      reject(error);
    });

    child.on('exit', (code) => {
      if (finished) return;
      process.off('SIGINT', finish);
      if (typeof code === 'number' && code !== 0) {
        reject(new Error(`adb logcat exited with code ${code}`));
        return;
      }
      resolve({ records, source: `adb logcat scope=${options.scope}` });
    });

    process.on('SIGINT', finish);
  });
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

  if (options.dryRun) {
    console.log(JSON.stringify(options, null, 2));
    return;
  }

  if (!options.stream && !options.inputs.length) {
    printHelp();
    throw new Error('Provide --input <path|-> or --stream');
  }

  const collection = options.stream
    ? await streamLogcatRecords(options)
    : await readInputRecords(options);

  const report = buildPerformanceReport(collection.records, {
    environment: options.environment,
    mode: options.mode,
    module: options.module,
    notes: options.notes,
    runType: options.runType,
    scope: options.scope,
    source: collection.source,
  });

  writeOutput(renderReport(report, options.format), options.out);
}

if (require.main === module) {
  main().catch((error) => {
    console.error((error && error.message) || String(error));
    process.exit(1);
  });
}

module.exports = {
  parseArgs,
};
