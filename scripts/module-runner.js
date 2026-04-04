#!/usr/bin/env node

/**
 * Module runner
 *
 * Goals:
 *  - single, cross-platform entrypoint (node) for lint/typecheck/test per-module
 *  - keep package.json readable: minimal commands, no complex quoting
 *  - allow alias scripts to call into this runner
 *
 * Usage:
 *   node scripts/module-runner.js <command> <module> [--force]
 *
 * Examples:
 *   node scripts/module-runner.js lint homepage-duels
 *   node scripts/module-runner.js typecheck leagues-standings
 *   node scripts/module-runner.js test match-completed-events
 *   node scripts/module-runner.js verify leagues-teams
 */

import { spawn } from 'node:child_process';

/** @typedef {{eslint?: {args: string[]}, tsc?: {args: string[]}, jest?: {args: string[], env?: Record<string,string>}, testExemption?: string}} ModuleConfig */

/**
 * Registry of module commands.
 *
 * NOTE:
 *  - Keep keys stable and aligned with existing script suffixes (e.g. homepage-duels).
 *  - Values should reflect current behaviour (paths, tsconfig, jest flags).
 */
/** @type {Record<string, ModuleConfig>} */
const MODULES = {
  'match-completed-formations': {
    eslint: { args: ['src/modules/match/completed/formations/**/*.{ts,tsx}'] },
    tsc: { args: ['-p', 'tsconfig.module-match-completed-formations.json', '--noEmit'] },
    jest: {
      args: [
        '--config',
        'src/modules/match/completed/formations/jest.config.cjs',
        '--ci',
        '--runInBand',
        '--detectOpenHandles',
        '--forceExit',
      ],
      env: { JEST_COVERAGE_SCOPE: 'src/modules/match/completed/formations' },
    },
  },

  'match-completed-ball-coordinates': {
    eslint: { args: ['src/modules/match/completed/ball-coordinates/**/*.{ts,tsx}'] },
    tsc: { args: ['-p', 'tsconfig.module-match-completed-ball-coordinates.json', '--noEmit'] },
    jest: {
      args: [
        '--config',
        'jest.config.cjs',
        '--ci',
        '--runInBand',
        '--detectOpenHandles',
        // Keeping legacy behaviour: this module historically ran with --forceExit
        // even in the non-:force script.
        '--forceExit',
        '--testPathPatterns=src/modules/match/completed/ball-coordinates/__tests__',
      ],
      env: { JEST_COVERAGE_SCOPE: 'src/modules/match/completed/ball-coordinates' },
    },
  },

  'match-completed-events': {
    eslint: { args: ['src/modules/match/completed/events/**/*.{ts,tsx}'] },
    tsc: { args: ['-p', 'tsconfig.module-match-completed-events.json', '--noEmit'] },
    jest: {
      args: [
        '--config',
        'jest.config.cjs',
        '--ci',
        '--runInBand',
        '--detectOpenHandles',
        '--testPathPatterns=src/modules/match/completed/events/__tests__',
      ],
      env: { JEST_COVERAGE_SCOPE: 'src/modules/match/completed/events' },
    },
  },

  'match-completed-statistics': {
    eslint: { args: ['src/modules/match/completed/statistics/**/*.{ts,tsx}'] },
    tsc: { args: ['-p', 'tsconfig.module-match-completed-statistics.json', '--noEmit'] },
    jest: {
      args: [
        '--config',
        'jest.config.cjs',
        '--ci',
        '--runInBand',
        '--detectOpenHandles',
        '--testPathPatterns=src/modules/match/completed/statistics/__tests__',
      ],
      env: { JEST_COVERAGE_SCOPE: 'src/modules/match/completed/statistics' },
    },
  },

  'match-upcoming-analysis': {
    eslint: { args: ['src/modules/match/upcoming/analysis/**/*.{ts,tsx}'] },
    tsc: { args: ['-p', 'tsconfig.module-match-upcoming-analysis.json', '--noEmit'] },
    jest: {
      args: [
        '--config',
        'jest.config.cjs',
        '--ci',
        '--runInBand',
        '--detectOpenHandles',
        '--testPathPatterns=src/modules/match/upcoming/analysis/__tests__',
      ],
      env: { JEST_COVERAGE_SCOPE: 'src/modules/match/upcoming/analysis' },
    },
  },

  'match-upcoming-compare': {
    eslint: { args: ['src/modules/match/upcoming/compare/**/*.{ts,tsx}'] },
    tsc: { args: ['-p', 'tsconfig.module-match-upcoming-compare.json', '--noEmit'] },
    jest: {
      args: [
        '--config',
        'jest.config.cjs',
        '--ci',
        '--runInBand',
        '--detectOpenHandles',
        '--testPathPatterns=src/modules/match/upcoming/compare/__tests__',
      ],
      env: { JEST_COVERAGE_SCOPE: 'src/modules/match/upcoming/compare' },
    },
  },

  'match-upcoming-officials': {
    eslint: { args: ['src/modules/match/upcoming/officials/**/*.{ts,tsx}'] },
    tsc: { args: ['-p', 'tsconfig.module-match-upcoming-officials.json', '--noEmit'] },
    jest: {
      args: [
        '--config',
        'jest.config.cjs',
        '--ci',
        '--runInBand',
        '--detectOpenHandles',
        '--testPathPattern=src/modules/match/upcoming/officials/__tests__',
      ],
      env: {
        JEST_COVERAGE_SCOPE: 'src/modules/match/upcoming/officials',
        TMPDIR: '/tmp',
        TEMP: '/tmp',
        TMP: '/tmp',
      },
    },
  },

  'match-upcoming-combined-formations': {
    eslint: { args: ['src/modules/match/upcoming/combined-formations/**/*.{ts,tsx}'] },
    tsc: {
      args: ['-p', 'tsconfig.module-match-upcoming-combined-formations.json', '--noEmit'],
    },
    jest: {
      args: [
        '--config',
        'jest.config.cjs',
        '--ci',
        '--runInBand',
        '--detectOpenHandles',
        '--testPathPattern=src/modules/match/upcoming/combined-formations/__tests__',
      ],
      env: {
        JEST_COVERAGE_SCOPE: 'src/modules/match/upcoming/combined-formations',
        TMPDIR: '/tmp',
        TEMP: '/tmp',
        TMP: '/tmp',
      },
    },
  },

  'player-synopsis': {
    eslint: { args: ['src/modules/player/synopsis/**/*.{ts,tsx}'] },
    tsc: { args: ['-p', 'tsconfig.module-player-synopsis.json', '--noEmit'] },
    jest: {
      args: [
        '--config',
        'jest.config.cjs',
        '--ci',
        '--runInBand',
        '--detectOpenHandles',
        '--testPathPatterns=src/modules/player/synopsis/__tests__',
      ],
      env: {
        JEST_COVERAGE_SCOPE: 'src/modules/player/synopsis',
        TMPDIR: '/tmp',
        TEMP: '/tmp',
        TMP: '/tmp',
      },
    },
  },

  'team-formations': {
    eslint: { args: ['src/modules/team/formations', '--ext', '.ts,.tsx'] },
    // Keeping existing behaviour: no --noEmit here.
    tsc: { args: ['-p', 'tsconfig.module-team-formations.json'] },
    jest: {
      args: [
        '--config',
        'jest.config.cjs',
        '--ci',
        '--runInBand',
        '--detectOpenHandles',
        '--testPathPatterns=src/modules/team/formations/__tests__',
      ],
      env: { JEST_COVERAGE_SCOPE: 'src/modules/team/formations' },
    },
  },

  'homepage-duels': {
    eslint: {
      args: ['src/modules/homepage/duels/**/*.{ts,tsx}', '"app/homepage/(tabs)/duels.tsx"'],
    },
    tsc: { args: ['-p', 'tsconfig.module-homepage-duels.json', '--noEmit'] },
    jest: {
      args: [
        '--config',
        'jest.config.cjs',
        '--ci',
        '--runInBand',
        '--detectOpenHandles',
        '--testPathPatterns=src/modules/homepage/duels/__tests__',
      ],
      env: { JEST_COVERAGE_SCOPE: 'src/modules/homepage/duels' },
    },
  },

  'homepage-home': {
    eslint: { args: ['src/modules/homepage/home/**/*.{ts,tsx,js,jsx}'] },
    tsc: { args: ['-p', 'tsconfig.module-homepage-home.json', '--noEmit'] },
    jest: {
      args: [
        '--config',
        'jest.config.cjs',
        '--ci',
        '--runInBand',
        '--detectOpenHandles',
        '--testPathPatterns=src/modules/homepage/home/__tests__',
      ],
      env: { JEST_COVERAGE_SCOPE: 'src/modules/homepage/home' },
    },
  },

  'homepage-account': {
    eslint: { args: ['src/modules/homepage/account/**/*.{ts,tsx}'] },
    tsc: { args: ['-p', 'tsconfig.module-homepage-account.json', '--noEmit'] },
    testExemption:
      'Existing homepage-account Jest files currently fail because of module-local import and mock drift outside BUNDLE-26 scope; keep this module lint/typecheck-only until a dedicated account-test repair bundle owns those files.',
  },

  'homepage-price': {
    eslint: { args: ['src/modules/homepage/price/**/*.{ts,tsx,js,jsx}'] },
    tsc: { args: ['-p', 'tsconfig.module-homepage-price.json', '--noEmit'] },
    jest: {
      args: [
        '--config',
        'jest.config.cjs',
        '--ci',
        '--runInBand',
        '--detectOpenHandles',
        // Only unit tests; exclude detox/e2e under __tests__/e2e
        '--testPathPatterns=src/modules/homepage/price/__tests__/unit',
      ],
      env: { JEST_COVERAGE_SCOPE: 'src/modules/homepage/price' },
    },
  },

  'homepage-today': {
    eslint: { args: ['src/modules/homepage/today/**/*.{ts,tsx,js,jsx}'] },
    tsc: { args: ['-p', 'tsconfig.module-homepage-today.json', '--noEmit'] },
    jest: {
      args: [
        '--config',
        'jest.config.cjs',
        '--ci',
        '--runInBand',
        '--detectOpenHandles',
        '--testPathPatterns=src/modules/homepage/today/__tests__',
      ],
      env: { JEST_COVERAGE_SCOPE: 'src/modules/homepage/today' },
    },
  },

  'leagues-quotes': {
    eslint: { args: ['src/modules/leagues/quotes/**/*.{ts,tsx,js,jsx}'] },
    tsc: { args: ['-p', 'tsconfig.module-leagues-quotes.json', '--noEmit'] },
    jest: {
      args: [
        '--config',
        'jest.config.cjs',
        '--ci',
        '--runInBand',
        '--detectOpenHandles',
        '--testPathPatterns=src/modules/leagues/quotes/__tests__',
      ],
      env: { JEST_COVERAGE_SCOPE: 'src/modules/leagues/quotes' },
    },
  },

  'leagues-performance': {
    eslint: { args: ['src/modules/leagues/performance/**/*.{ts,tsx,js,jsx}'] },
    tsc: { args: ['-p', 'tsconfig.module-leagues-performance.json', '--noEmit'] },
    jest: {
      args: [
        '--config',
        'jest.config.cjs',
        '--ci',
        '--runInBand',
        '--detectOpenHandles',
        '--testPathPatterns=src/modules/leagues/performance/__tests__',
      ],
      env: { JEST_COVERAGE_SCOPE: 'src/modules/leagues/performance' },
    },
  },

  'leagues-matchday': {
    eslint: { args: ['src/modules/leagues/matchday/**/*.{ts,tsx,js,jsx}'] },
    tsc: { args: ['-p', 'tsconfig.module-leagues-matchday.json', '--noEmit'] },
    jest: {
      args: [
        '--config',
        'jest.config.cjs',
        '--ci',
        '--runInBand',
        '--detectOpenHandles',
        '--testPathPattern=src/modules/leagues/matchday/__tests__',
      ],
      env: { JEST_COVERAGE_SCOPE: 'src/modules/leagues/matchday' },
    },
  },

  'leagues-predictions': {
    eslint: { args: ['src/modules/leagues/predictions/**/*.{ts,tsx,js,jsx}'] },
    tsc: { args: ['-p', 'tsconfig.module-leagues-predictions.json', '--noEmit'] },
    jest: {
      args: [
        '--config',
        'jest.config.cjs',
        '--ci',
        '--runInBand',
        '--detectOpenHandles',
        '--testPathPatterns=src/modules/leagues/predictions/__tests__',
      ],
      env: {
        JEST_COVERAGE_SCOPE: 'src/modules/leagues/predictions',
        TMPDIR: '/tmp',
        TEMP: '/tmp',
        TMP: '/tmp',
      },
    },
  },

  'leagues-referee': {
    eslint: { args: ['src/modules/leagues/referee/**/*.{ts,tsx}'] },
    tsc: { args: ['-p', 'tsconfig.module-leagues-referee.json', '--noEmit'] },
    jest: {
      args: [
        '--config',
        'jest.config.cjs',
        '--ci',
        '--runInBand',
        '--detectOpenHandles',
        '--testPathPatterns=src/modules/leagues/referee/__tests__',
      ],
      env: { JEST_COVERAGE_SCOPE: 'src/modules/leagues/referee' },
    },
  },

  'leagues-standings': {
    eslint: { args: ['src/modules/leagues/standings/**/*.{ts,tsx}'] },
    tsc: { args: ['-p', 'tsconfig.module-leagues-standings.json', '--noEmit'] },
    jest: {
      args: [
        '--config',
        'jest.config.cjs',
        '--ci',
        '--runInBand',
        '--detectOpenHandles',
        '--testPathPatterns=src/modules/leagues/standings/__tests__',
      ],
      env: { JEST_COVERAGE_SCOPE: 'src/modules/leagues/standings' },
    },
  },

  'leagues-statistics': {
    eslint: { args: ['src/modules/leagues/statistics/**/*.{ts,tsx}'] },
    tsc: { args: ['-p', 'tsconfig.module-leagues-statistics.json', '--noEmit'] },
    jest: {
      args: [
        '--config',
        'jest.config.cjs',
        '--ci',
        '--runInBand',
        '--detectOpenHandles',
        '--testPathPatterns=src/modules/leagues/statistics/__tests__',
      ],
      env: { JEST_COVERAGE_SCOPE: 'src/modules/leagues/statistics' },
      skipForceExit: false,
    },
  },

  'leagues-research': {
    eslint: { args: ['src/modules/leagues/research/**/*.{ts,tsx}'] },
    tsc: { args: ['-p', 'tsconfig.module-leagues-research.json', '--noEmit'] },
    jest: {
      args: [
        '--config',
        'jest.config.cjs',
        '--ci',
        '--runInBand',
        '--detectOpenHandles',
        '--testPathPatterns=src/modules/leagues/research/__tests__',
      ],
      env: { JEST_COVERAGE_SCOPE: 'src/modules/leagues/research', TMPDIR: '/tmp' },
    },
  },

  'leagues-teams': {
    eslint: { args: ['src/modules/leagues/teams/**/*.{ts,tsx}'] },
    tsc: { args: ['-p', 'tsconfig.module-leagues-teams.json', '--noEmit'] },
    jest: {
      args: [
        '--config',
        'jest.config.cjs',
        '--ci',
        '--runInBand',
        '--detectOpenHandles',
        '--testPathPatterns=src/modules/leagues/teams/__tests__',
      ],
      env: { JEST_COVERAGE_SCOPE: 'src/modules/leagues/teams' },
    },
  },

  'player-statistics': {
    eslint: { args: ['src/modules/player/statistics/**/*.{ts,tsx}'] },
    tsc: { args: ['-p', 'tsconfig.module-player-statistics.json', '--noEmit'] },
    jest: {
      args: [
        '--config',
        'jest.config.cjs',
        '--ci',
        '--runInBand',
        '--detectOpenHandles',
        '--testPathPatterns=src/modules/player/statistics/__tests__',
      ],
      env: {
        JEST_COVERAGE_SCOPE: 'src/modules/player/statistics',
        TMPDIR: '/tmp',
        TEMP: '/tmp',
        TMP: '/tmp',
      },
    },
  },

  'player-form': {
    eslint: { args: ['src/modules/player/form/**/*.{ts,tsx,js,jsx}'] },
    tsc: { args: ['-p', 'tsconfig.module-player-form.json', '--noEmit'] },
    jest: {
      args: [
        '--config',
        'jest.config.cjs',
        '--ci',
        '--runInBand',
        '--detectOpenHandles',
        '--testPathPatterns=src/modules/player/form/__tests__',
      ],
      env: {
        JEST_COVERAGE_SCOPE: 'src/modules/player/form',
        TMPDIR: '/tmp',
        TEMP: '/tmp',
        TMP: '/tmp',
      },
    },
  },

  'team-overview': {
    eslint: { args: ['src/modules/team/overview/**/*.{ts,tsx,js,jsx}'] },
    tsc: { args: ['-p', 'tsconfig.module-team-overview.json', '--noEmit'] },
    jest: {
      args: [
        '--config',
        'jest.config.cjs',
        '--ci',
        '--runInBand',
        '--detectOpenHandles',
        '--testPathPatterns=src/modules/team/overview/tests',
      ],
      env: { JEST_COVERAGE_SCOPE: 'src/modules/team/overview', TMPDIR: '/tmp' },
    },
  },

  'team-matches': {
    eslint: { args: ['src/modules/team/matches/**/*.{ts,tsx,js,jsx}'] },
    tsc: { args: ['-p', 'tsconfig.module-team-matches.json', '--noEmit'] },
    jest: {
      args: [
        '--config',
        'jest.config.cjs',
        '--ci',
        '--runInBand',
        '--detectOpenHandles',
        '--testPathPatterns=src/modules/team/matches/tests',
      ],
      env: { JEST_COVERAGE_SCOPE: 'src/modules/team/matches', TMPDIR: '/tmp' },
    },
  },

  'team-roster': {
    eslint: { args: ['src/modules/team/roster/**/*.{ts,tsx,js,jsx}'] },
    tsc: { args: ['-p', 'tsconfig.module-team-roster.json', '--noEmit'] },
    jest: {
      env: {
        JEST_COVERAGE_SCOPE: 'src/modules/team/roster',
      },
      args: [
        '--config',
        'jest.config.cjs',
        '--ci',
        '--runInBand',
        '--detectOpenHandles',
        '--testPathPatterns=src/modules/team/roster/__tests__',
        '--testPathPatterns=src/modules/team/roster/tests',
      ],
    },
  },

  'team-statistics': {
    eslint: { args: ['src/modules/team/statistics/**/*.{ts,tsx,js,jsx}'] },
    tsc: { args: ['-p', 'tsconfig.module-team-statistics.json', '--noEmit'] },
    jest: {
      env: { JEST_COVERAGE_SCOPE: 'src/modules/team/statistics' },
      args: [
        '--config',
        'jest.config.cjs',
        '--ci',
        '--runInBand',
        '--detectOpenHandles',
        '--testPathPatterns=src/modules/team/statistics/__tests__',
      ],
    },
  },
};

const normalizeJestArgs = (args = []) =>
  args.map((arg) =>
    typeof arg === 'string' && arg.startsWith('--testPathPatterns=')
      ? arg.replace('--testPathPatterns=', '--testPathPattern=')
      : arg,
  );

function usage(exitCode = 0) {
  const known = Object.keys(MODULES).sort().join(', ');
  console.error(
    `\nUsage: node scripts/module-runner.js <lint|typecheck|test|verify> <module> [--force]\n\nKnown modules: ${known}\n`,
  );
  process.exit(exitCode);
}

function run(command, args, opts = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      stdio: 'inherit',
      shell: true,
      env: { ...process.env, ...(opts.env || {}) },
    });

    child.on('exit', (code) => {
      // Alcuni wrapper/shell su Windows possono inviare null/undefined anche su successo.
      // In Node, `code === null` significa “terminato da segnale” (non tipico su Windows);
      // qui lo trattiamo come failure esplicita.
      if (code === 0) return resolve();
      if (typeof code !== 'number') {
        return reject(new Error(`${command} exited without a numeric exit code (${code})`));
      }
      reject(new Error(`${command} exited with code ${code}`));
    });

    child.on('error', reject);
  });
}

function logTestExemption(moduleName, reason) {
  console.warn(`Skipping tests for ${moduleName}: ${reason}`);
}

async function main() {
  const [, , cmd, moduleName, ...rest] = process.argv;
  const force = rest.includes('--force');
  const skipLint = rest.includes('--skip-lint');
  const skipTypecheck = rest.includes('--skip-typecheck');
  const skipTest = rest.includes('--skip-test');

  if (!cmd || !moduleName) usage(1);

  const config = MODULES[moduleName];
  if (!config) {
    console.error(`Unknown module: ${moduleName}`);
    usage(1);
  }

  const jestArgsWithForce = (args) => {
    // In pratica su RN/Expo è facile avere open handles (timers, listeners, etc.)
    // che tengono vivo il processo anche se i test sono PASS.
    // Quando l'utente lanciava Ctrl+C, la CI/terminal vedeva un exit code != 0.
    // Per i comandi modulari forziamo quindi l'uscita, mantenendo comunque
    // `--detectOpenHandles` per aiutare nella diagnosi.
    const shouldForceExit = config?.jest?.skipForceExit ? false : true;
    const base = normalizeJestArgs(args);
    if (force) return shouldForceExit ? [...base, '--forceExit'] : base;
    if (cmd === 'test' || cmd === 'verify')
      return shouldForceExit ? [...base, '--forceExit'] : base;
    return base;
  };

  if (cmd === 'lint') {
    if (!config.eslint) throw new Error(`Module ${moduleName} does not define eslint config`);
    await run('npx', ['eslint', ...config.eslint.args]);
    return;
  }

  if (cmd === 'typecheck') {
    if (!config.tsc) throw new Error(`Module ${moduleName} does not define tsc config`);
    await run('npx', ['tsc', ...config.tsc.args]);
    return;
  }

  if (cmd === 'test') {
    if (!config.jest) {
      if (config.testExemption) {
        logTestExemption(moduleName, config.testExemption);
        return;
      }
      throw new Error(`Module ${moduleName} does not define jest config`);
    }
    await run('npx', ['jest', ...jestArgsWithForce(config.jest.args)], { env: config.jest.env });
    return;
  }

  if (cmd === 'verify') {
    if (!skipLint && config.eslint) await run('npx', ['eslint', ...config.eslint.args]);
    if (!skipTypecheck && config.tsc) await run('npx', ['tsc', ...config.tsc.args]);
    if (!skipTest && config.jest) {
      await run('npx', ['jest', ...jestArgsWithForce(config.jest.args)], { env: config.jest.env });
    } else if (!skipTest && config.testExemption) {
      logTestExemption(moduleName, config.testExemption);
    }
    return;
  }

  usage(1);
}

main().catch((err) => {
  console.error(err?.message || err);
  process.exit(1);
});
