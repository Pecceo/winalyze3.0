#!/usr/bin/env node
/* eslint-disable @typescript-eslint/no-require-imports, no-console */

const { spawn, spawnSync } = require('node:child_process');

const { getAndroidToolingContext } = require('./android-tooling.cjs');

const FILTER_GROUPS = {
  all: [
    'perf:tti',
    'perf:tti:summary',
    'search:success',
    'search:summary',
    'perf:open',
    'perf:open:summary',
    'Homepage.Home.Perf.TTI',
    'Homepage.Today.Perf.Open',
    'Homepage.Duels.Perf.Open',
    'Homepage.DuelsAdhoc.Perf.Open',
    'Homepage.Price.Perf.Open',
    'Homepage.Account.Perf.Open',
  ],
  home: [
    'perf:tti',
    'perf:tti:summary',
    'search:success',
    'search:summary',
    'Homepage.Home.Perf.TTI',
  ],
  today: ['perf:open', 'perf:open:summary', 'Homepage.Today.Perf.Open', 'Homepage.Today.Grouping'],
  duels: [
    'homepage.duels',
    'perf:open',
    'perf:open:summary',
    'Homepage.Duels.Perf.Open',
    'Homepage.DuelsAdhoc.Perf.Open',
  ],
  price: ['homepage.price', 'perf:open', 'perf:open:summary', 'Homepage.Price.Perf.Open'],
  account: ['homepage.account', 'perf:open', 'perf:open:summary', 'Homepage.Account.Perf.Open'],
};

function printHelp() {
  console.log(
    'Usage: node scripts/android-logcat-perf.cjs [all|home|today|duels|price|account] [--clear]',
  );
  console.log('');
  console.log('Examples:');
  console.log('  node scripts/android-logcat-perf.cjs all --clear');
  console.log('  node scripts/android-logcat-perf.cjs home');
  console.log('  node scripts/android-logcat-perf.cjs today --clear');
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
  const scope = process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : 'all';
  const shouldClear = process.argv.includes('--clear');

  if (scope === 'help' || scope === '--help' || scope === '-h') {
    printHelp();
    return;
  }

  const patterns = FILTER_GROUPS[scope];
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
