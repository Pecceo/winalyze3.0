#!/usr/bin/env node
/* eslint-disable @typescript-eslint/no-require-imports, no-console */

const { spawn, spawnSync } = require('node:child_process');

const { getAndroidToolingContext } = require('./android-tooling.cjs');
const { PERF_LOG_FILTER_GROUPS } = require('./android-perf-log-parser.cjs');

function printHelp() {
  console.log(
    'Usage: node scripts/android-logcat-perf.cjs [all|home|today|duels|price|account|leagues|team|player|team-player|match] [--clear]',
  );
  console.log('');
  console.log('Examples:');
  console.log('  node scripts/android-logcat-perf.cjs all --clear');
  console.log('  node scripts/android-logcat-perf.cjs home');
  console.log('  node scripts/android-logcat-perf.cjs today --clear');
  console.log('  node scripts/android-logcat-perf.cjs leagues --clear');
  console.log('  node scripts/android-logcat-perf.cjs team --clear');
  console.log('  node scripts/android-logcat-perf.cjs player --clear');
  console.log('  node scripts/android-logcat-perf.cjs team-player --clear');
  console.log('  node scripts/android-logcat-perf.cjs match --clear');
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

function main() {
  if (
    process.argv.includes('help') ||
    process.argv.includes('--help') ||
    process.argv.includes('-h')
  ) {
    printHelp();
    return;
  }

  const scope = process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : 'all';
  const shouldClear = process.argv.includes('--clear');

  const patterns = PERF_LOG_FILTER_GROUPS[scope];
  if (!patterns) {
    printHelp();
    process.exit(1);
  }

  const ctx = getAndroidToolingContext();
  if (!ctx.adbPath) {
    throw new Error('adb not found. Run `npm run android:doctor` first.');
  }

  if (shouldClear) {
    clearLogcat(ctx.adbPath);
  }

  console.log(`Streaming Android perf logs for scope: ${scope}`);
  console.log(`Patterns: ${patterns.join(', ')}`);
  console.log('Press Ctrl+C to stop.');
  console.log('');

  const child = spawn(ctx.adbPath, ['logcat', '-v', 'time'], {
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  const onChunk = (chunk) => {
    const text = String(chunk || '');
    const lines = text.split(/\r?\n/).filter(Boolean);
    for (const line of lines) {
      if (patterns.some((pattern) => line.includes(pattern))) {
        console.log(line);
      }
    }
  };

  child.stdout.on('data', onChunk);
  child.stderr.on('data', (chunk) => {
    const text = String(chunk || '').trim();
    if (text) {
      console.error(text);
    }
  });

  child.on('exit', (code) => {
    if (typeof code === 'number' && code !== 0) {
      process.exit(code);
    }
  });

  process.on('SIGINT', () => {
    child.kill('SIGINT');
    process.exit(0);
  });
}

try {
  main();
} catch (error) {
  console.error((error && error.message) || String(error));
  process.exit(1);
}
