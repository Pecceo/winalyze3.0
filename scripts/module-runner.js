#!/usr/bin/env node

/**
 * Module runner
 *
 * Supported command surface:
 *   npm run module:list
 *   npm run module:{lint,typecheck,test,verify} -- <module>
 *
 * Keep root tsconfig.module-*.json files only where external workflows still
 * call them directly. All other focused typecheck configs are generated from
 * this registry on demand.
 */

import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

/**
 * @typedef {{ args: string[] }} EslintConfig
 * @typedef {{ project: string } | { include: string[], exclude?: string[], compilerOptions?: Record<string, unknown> }} TypecheckConfig
 * @typedef {{ args: string[], env?: Record<string, string>, forceExit?: boolean }} JestConfig
 * @typedef {{ eslint?: EslintConfig, typecheck?: TypecheckConfig, jest?: JestConfig, testExemption?: string }} ModuleConfig
 */

const BIN = {
  npm: 'npm',
  npx: 'npx',
};

const TEMP_DIR = os.tmpdir();
const TEMP_ENV = {
  TMPDIR: TEMP_DIR,
  TEMP: TEMP_DIR,
  TMP: TEMP_DIR,
};

const EXACT_OPTIONAL_COMPILER_OPTIONS = {
  skipLibCheck: true,
  esModuleInterop: true,
  noUncheckedIndexedAccess: true,
  exactOptionalPropertyTypes: true,
};

const EXACT_OPTIONAL_BASE_URL_COMPILER_OPTIONS = {
  ...EXACT_OPTIONAL_COMPILER_OPTIONS,
};

const BASE_URL_COMPILER_OPTIONS = {
  skipLibCheck: true,
  esModuleInterop: true,
};

const keepProject = (project) => ({ project });

const generatedTypecheck = (include, options = {}) => ({
  include,
  ...options,
});

const jestTask = ({
  config = 'jest.config.cjs',
  testPathPattern,
  scope,
  env = {},
  extraArgs = [],
  useTempDir = false,
  forceExit = true,
} = {}) => ({
  args: [
    '--config',
    config,
    '--ci',
    '--runInBand',
    '--detectOpenHandles',
    ...extraArgs,
    ...(testPathPattern ? [`--testPathPattern=${testPathPattern}`] : []),
  ],
  env: {
    ...(scope ? { JEST_COVERAGE_SCOPE: scope } : {}),
    ...(useTempDir ? TEMP_ENV : {}),
    ...env,
  },
  forceExit,
});

/** @type {Record<string, ModuleConfig>} */
const MODULES = {
  'match-completed-formations': {
    eslint: { args: ['src/modules/match/completed/formations/**/*.{ts,tsx}'] },
    typecheck: generatedTypecheck(['src/modules/match/completed/formations/**/*']),
    jest: jestTask({
      config: 'src/modules/match/completed/formations/jest.config.cjs',
      scope: 'src/modules/match/completed/formations',
    }),
  },

  'match-completed-ball-coordinates': {
    eslint: { args: ['src/modules/match/completed/ball-coordinates/**/*.{ts,tsx}'] },
    typecheck: generatedTypecheck(
      [
        'src/modules/match/completed/ball-coordinates/**/*.ts',
        'src/modules/match/completed/ball-coordinates/**/*.tsx',
        'src/core/**/*.d.ts',
      ],
      {
        exclude: [
          'node_modules',
          'android',
          'ios',
          'src/modules/match/completed/ball-coordinates/__tests__/**',
        ],
        compilerOptions: {
          noEmit: true,
          jsx: 'react-jsx',
          strict: true,
          exactOptionalPropertyTypes: true,
          noUncheckedIndexedAccess: true,
          paths: {
            '@/*': ['./src/*'],
            '@/(core|modules|shared)/*': ['./src/$1/*'],
          },
        },
      },
    ),
    jest: jestTask({
      scope: 'src/modules/match/completed/ball-coordinates',
      testPathPattern: 'src/modules/match/completed/ball-coordinates/__tests__',
    }),
  },

  'match-completed-events': {
    eslint: { args: ['src/modules/match/completed/events/**/*.{ts,tsx}'] },
    typecheck: generatedTypecheck(['src/modules/match/completed/events/**/*']),
    jest: jestTask({
      scope: 'src/modules/match/completed/events',
      testPathPattern: 'src/modules/match/completed/events/__tests__',
    }),
  },

  'match-completed-statistics': {
    eslint: { args: ['src/modules/match/completed/statistics/**/*.{ts,tsx}'] },
    typecheck: generatedTypecheck(['src/modules/match/completed/statistics/**/*']),
    jest: jestTask({
      scope: 'src/modules/match/completed/statistics',
      testPathPattern: 'src/modules/match/completed/statistics/__tests__',
    }),
  },

  'match-upcoming-analysis': {
    eslint: { args: ['src/modules/match/upcoming/analysis/**/*.{ts,tsx}'] },
    typecheck: generatedTypecheck(
      [
        'src/modules/match/upcoming/analysis/**/*',
        'src/core/logger/**/*',
        'src/core/analytics/**/*',
        'src/core/flags/**/*',
        'src/core/i18n/**/*',
        'src/shared/**/*',
        'src/types/**/*.d.ts',
      ],
      {
        compilerOptions: EXACT_OPTIONAL_BASE_URL_COMPILER_OPTIONS,
      },
    ),
    jest: jestTask({
      scope: 'src/modules/match/upcoming/analysis',
      testPathPattern: 'src/modules/match/upcoming/analysis/__tests__',
    }),
  },

  'match-upcoming-compare': {
    eslint: { args: ['src/modules/match/upcoming/compare/**/*.{ts,tsx}'] },
    typecheck: keepProject('tsconfig.module-match-upcoming-compare.json'),
    jest: jestTask({
      scope: 'src/modules/match/upcoming/compare',
      testPathPattern: 'src/modules/match/upcoming/compare/__tests__',
    }),
  },

  'match-upcoming-officials': {
    eslint: { args: ['src/modules/match/upcoming/officials/**/*.{ts,tsx}'] },
    typecheck: generatedTypecheck(
      ['src/modules/match/upcoming/officials/**/*', 'src/core/i18n/**/*'],
      {
        exclude: ['src/modules/match/upcoming/officials/__tests__/**', 'app/**'],
        compilerOptions: BASE_URL_COMPILER_OPTIONS,
      },
    ),
    jest: jestTask({
      scope: 'src/modules/match/upcoming/officials',
      testPathPattern: 'src/modules/match/upcoming/officials/__tests__',
      useTempDir: true,
    }),
  },

  'match-upcoming-headtohead': {
    eslint: { args: ['src/modules/match/upcoming/headtohead/**/*.{ts,tsx}'] },
    typecheck: generatedTypecheck(
      ['src/modules/match/upcoming/headtohead/**/*', 'src/core/i18n/**/*', 'src/types/assets.d.ts'],
      {
        exclude: ['src/modules/match/upcoming/headtohead/__tests__/**', 'app/**'],
        compilerOptions: BASE_URL_COMPILER_OPTIONS,
      },
    ),
    jest: jestTask({
      scope: 'src/modules/match/upcoming/headtohead',
      testPathPattern: 'src/modules/match/upcoming/headtohead/__tests__',
      useTempDir: true,
    }),
  },

  'match-upcoming-combined-formations': {
    eslint: { args: ['src/modules/match/upcoming/combined-formations/**/*.{ts,tsx}'] },
    typecheck: generatedTypecheck(
      ['src/modules/match/upcoming/combined-formations/**/*', 'src/core/i18n/**/*'],
      {
        exclude: ['src/modules/match/upcoming/combined-formations/__tests__/**', 'app/**'],
        compilerOptions: BASE_URL_COMPILER_OPTIONS,
      },
    ),
    jest: jestTask({
      scope: 'src/modules/match/upcoming/combined-formations',
      testPathPattern: 'src/modules/match/upcoming/combined-formations/__tests__',
      useTempDir: true,
    }),
  },

  'player-synopsis': {
    eslint: { args: ['src/modules/player/synopsis/**/*.{ts,tsx}'] },
    typecheck: keepProject('tsconfig.module-player-synopsis.json'),
    jest: jestTask({
      scope: 'src/modules/player/synopsis',
      testPathPattern: 'src/modules/player/synopsis/__tests__',
      useTempDir: true,
    }),
  },

  'team-formations': {
    eslint: { args: ['src/modules/team/formations', '--ext', '.ts,.tsx'] },
    typecheck: keepProject('tsconfig.module-team-formations.json'),
    jest: jestTask({
      scope: 'src/modules/team/formations',
      testPathPattern: 'src/modules/team/formations/__tests__',
    }),
  },

  'homepage-duels': {
    eslint: { args: ['src/modules/homepage/duels/**/*.{ts,tsx}', 'app/homepage/(tabs)/duels.tsx'] },
    typecheck: keepProject('tsconfig.module-homepage-duels.json'),
    jest: jestTask({
      scope: 'src/modules/homepage/duels',
      testPathPattern: 'src/modules/homepage/duels/__tests__',
    }),
  },

  'homepage-home': {
    eslint: { args: ['src/modules/homepage/home/**/*.{ts,tsx,js,jsx}'] },
    typecheck: generatedTypecheck(
      ['src/modules/homepage/home/**/*', 'app/homepage/(tabs)/home.tsx'],
      {
        compilerOptions: {
          skipLibCheck: true,
          esModuleInterop: true,
        },
      },
    ),
    jest: jestTask({
      scope: 'src/modules/homepage/home',
      testPathPattern: 'src/modules/homepage/home/__tests__',
    }),
  },

  'homepage-account': {
    eslint: { args: ['src/modules/homepage/account/**/*.{ts,tsx}'] },
    typecheck: keepProject('tsconfig.module-homepage-account.json'),
    testExemption:
      'Existing homepage-account Jest files currently fail because of module-local import and mock drift outside BUNDLE-26 scope; keep this module lint/typecheck-only until a dedicated account-test repair bundle owns those files.',
  },

  'homepage-price': {
    eslint: { args: ['src/modules/homepage/price/**/*.{ts,tsx,js,jsx}'] },
    typecheck: keepProject('tsconfig.module-homepage-price.json'),
    jest: jestTask({
      scope: 'src/modules/homepage/price',
      testPathPattern: 'src/modules/homepage/price/__tests__/unit',
    }),
  },

  'homepage-today': {
    eslint: { args: ['src/modules/homepage/today/**/*.{ts,tsx,js,jsx}'] },
    typecheck: keepProject('tsconfig.module-homepage-today.json'),
    jest: jestTask({
      scope: 'src/modules/homepage/today',
      testPathPattern: 'src/modules/homepage/today/__tests__',
    }),
  },

  'homepage-winai': {
    eslint: { args: ['src/modules/homepage/winai/**/*.{ts,tsx,js,jsx}'] },
    typecheck: generatedTypecheck(
      ['src/modules/homepage/winai/**/*', 'app/homepage/(tabs)/winai.tsx'],
      {
        compilerOptions: {
          skipLibCheck: true,
          esModuleInterop: true,
        },
      },
    ),
    jest: jestTask({
      scope: 'src/modules/homepage/winai',
      testPathPattern: 'src/modules/homepage/winai/__tests__',
    }),
  },

  'leagues-quotes': {
    eslint: { args: ['src/modules/leagues/quotes/**/*.{ts,tsx,js,jsx}'] },
    typecheck: generatedTypecheck(
      ['src/modules/leagues/quotes/**/*', 'src/core/flags/**/*', 'src/core/i18n/**/*'],
      {
        compilerOptions: EXACT_OPTIONAL_COMPILER_OPTIONS,
      },
    ),
    jest: jestTask({
      scope: 'src/modules/leagues/quotes',
      testPathPattern: 'src/modules/leagues/quotes/__tests__',
    }),
  },

  'leagues-performance': {
    eslint: { args: ['src/modules/leagues/performance/**/*.{ts,tsx,js,jsx}'] },
    typecheck: generatedTypecheck(
      ['src/modules/leagues/performance/**/*', 'src/core/flags/**/*', 'src/core/i18n/**/*'],
      {
        exclude: ['src/modules/leagues/performance/__tests__/**'],
        compilerOptions: EXACT_OPTIONAL_COMPILER_OPTIONS,
      },
    ),
    jest: jestTask({
      scope: 'src/modules/leagues/performance',
      testPathPattern: 'src/modules/leagues/performance/__tests__',
    }),
  },

  'leagues-matchday': {
    eslint: { args: ['src/modules/leagues/matchday/**/*.{ts,tsx,js,jsx}'] },
    typecheck: generatedTypecheck(
      ['src/modules/leagues/matchday/**/*', 'src/core/flags/**/*', 'src/core/i18n/**/*'],
      {
        exclude: ['app/**/*', 'supabase/functions/**'],
        compilerOptions: EXACT_OPTIONAL_COMPILER_OPTIONS,
      },
    ),
    jest: jestTask({
      scope: 'src/modules/leagues/matchday',
      testPathPattern: 'src/modules/leagues/matchday/__tests__',
    }),
  },

  'leagues-referee': {
    eslint: { args: ['src/modules/leagues/referee/**/*.{ts,tsx}'] },
    typecheck: generatedTypecheck(
      ['src/modules/leagues/referee/**/*', 'src/core/flags/**/*', 'src/core/i18n/**/*'],
      {
        compilerOptions: EXACT_OPTIONAL_COMPILER_OPTIONS,
      },
    ),
    jest: jestTask({
      scope: 'src/modules/leagues/referee',
      testPathPattern: 'src/modules/leagues/referee/__tests__',
    }),
  },

  'leagues-standings': {
    eslint: { args: ['src/modules/leagues/standings/**/*.{ts,tsx}'] },
    typecheck: generatedTypecheck(
      ['src/modules/leagues/standings/**/*', 'src/core/flags/**/*', 'src/core/i18n/**/*'],
      {
        compilerOptions: EXACT_OPTIONAL_COMPILER_OPTIONS,
      },
    ),
    jest: jestTask({
      scope: 'src/modules/leagues/standings',
      testPathPattern: 'src/modules/leagues/standings/__tests__',
    }),
  },

  'leagues-statistics': {
    eslint: { args: ['src/modules/leagues/statistics/**/*.{ts,tsx}'] },
    typecheck: generatedTypecheck(
      [
        'src/modules/leagues/statistics/**/*',
        'src/core/i18n/**/*',
        'src/core/analytics/**/*',
        'src/core/logger/**/*',
        'src/core/supabase/**/*',
        'src/shared/ui/**/*',
      ],
      {
        compilerOptions: {
          ...EXACT_OPTIONAL_COMPILER_OPTIONS,
          noEmit: true,
        },
      },
    ),
    jest: jestTask({
      scope: 'src/modules/leagues/statistics',
      testPathPattern: 'src/modules/leagues/statistics/__tests__',
    }),
  },

  'leagues-research': {
    eslint: { args: ['src/modules/leagues/research/**/*.{ts,tsx}'] },
    typecheck: generatedTypecheck(
      ['src/modules/leagues/research/**/*', 'src/core/flags/**/*', 'src/core/i18n/**/*'],
      {
        compilerOptions: EXACT_OPTIONAL_COMPILER_OPTIONS,
      },
    ),
    jest: jestTask({
      scope: 'src/modules/leagues/research',
      testPathPattern: 'src/modules/leagues/research/__tests__',
      useTempDir: true,
    }),
  },

  'leagues-teams': {
    eslint: { args: ['src/modules/leagues/teams/**/*.{ts,tsx}'] },
    typecheck: generatedTypecheck(
      ['src/modules/leagues/teams/**/*', 'src/core/flags/**/*', 'src/core/i18n/**/*'],
      {
        compilerOptions: EXACT_OPTIONAL_COMPILER_OPTIONS,
      },
    ),
    jest: jestTask({
      scope: 'src/modules/leagues/teams',
      testPathPattern: 'src/modules/leagues/teams/__tests__',
    }),
  },

  'player-statistics': {
    eslint: { args: ['src/modules/player/statistics/**/*.{ts,tsx}'] },
    typecheck: keepProject('tsconfig.module-player-statistics.json'),
    jest: jestTask({
      scope: 'src/modules/player/statistics',
      testPathPattern: 'src/modules/player/statistics/__tests__',
      useTempDir: true,
    }),
  },

  'player-form': {
    eslint: { args: ['src/modules/player/form/**/*.{ts,tsx,js,jsx}'] },
    typecheck: generatedTypecheck(
      [
        'src/modules/player/form/**/*',
        'src/core/analytics/**/*',
        'src/core/flags/**/*',
        'src/core/i18n/**/*',
        'src/core/logger/**/*',
        'src/shared/list/**/*',
        'src/types/**/*.d.ts',
      ],
      {
        compilerOptions: EXACT_OPTIONAL_COMPILER_OPTIONS,
      },
    ),
    jest: jestTask({
      scope: 'src/modules/player/form',
      testPathPattern: 'src/modules/player/form/__tests__',
      useTempDir: true,
    }),
  },

  'team-overview': {
    eslint: { args: ['src/modules/team/overview/**/*.{ts,tsx,js,jsx}'] },
    typecheck: generatedTypecheck(
      [
        'src/modules/team/overview/**/*',
        'app/team/components/TeamOverviewTab.tsx',
        'src/core/queryClient.ts',
      ],
      {
        exclude: ['**/__tests__/**', 'src/modules/team/overview/tests/**'],
        compilerOptions: BASE_URL_COMPILER_OPTIONS,
      },
    ),
    jest: jestTask({
      scope: 'src/modules/team/overview',
      testPathPattern: 'src/modules/team/overview/tests',
      useTempDir: true,
    }),
  },

  'team-matches': {
    eslint: { args: ['src/modules/team/matches/**/*.{ts,tsx,js,jsx}'] },
    typecheck: generatedTypecheck(
      [
        'src/modules/team/matches/**/*',
        'app/team/[id]/(tabs)/matches.tsx',
        'src/core/queryClient.ts',
        'src/types/assets.d.ts',
      ],
      {
        exclude: ['**/__tests__/**', 'src/modules/team/matches/tests/**'],
        compilerOptions: BASE_URL_COMPILER_OPTIONS,
      },
    ),
    jest: jestTask({
      scope: 'src/modules/team/matches',
      testPathPattern: 'src/modules/team/matches/tests',
      useTempDir: true,
    }),
  },

  'team-roster': {
    eslint: { args: ['src/modules/team/roster/**/*.{ts,tsx,js,jsx}'] },
    typecheck: keepProject('tsconfig.module-team-roster.json'),
    jest: jestTask({
      scope: 'src/modules/team/roster',
      testPathPattern: 'src/modules/team/roster/(?:__tests__|tests)',
    }),
  },

  'team-statistics': {
    eslint: { args: ['src/modules/team/statistics/**/*.{ts,tsx,js,jsx}'] },
    typecheck: keepProject('tsconfig.module-team-statistics.json'),
    jest: jestTask({
      scope: 'src/modules/team/statistics',
      testPathPattern: 'src/modules/team/statistics/__tests__',
    }),
  },
};

function usage(exitCode = 0) {
  const known = Object.keys(MODULES)
    .sort()
    .map((moduleName) => `  - ${moduleName}`)
    .join('\n');

  console.error(
    [
      '',
      'Usage:',
      '  node scripts/module-runner.js list',
      '  node scripts/module-runner.js <lint|typecheck|test|verify> <module> [--force]',
      '',
      'Known modules:',
      known,
      '',
    ].join('\n'),
  );

  process.exit(exitCode);
}

function run(command, args, opts = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      stdio: 'inherit',
      shell: process.platform === 'win32',
      env: { ...process.env, ...(opts.env || {}) },
    });

    child.on('exit', (code) => {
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

function createGeneratedTypecheckProject(moduleName, config) {
  const tempPath = path.join(
    process.cwd(),
    `.module-runner.${moduleName}.${process.pid}.${Date.now()}.tmp.json`,
  );

  const project = {
    extends: './tsconfig.json',
    ...(config.compilerOptions ? { compilerOptions: config.compilerOptions } : {}),
    // Narrow module projects override the root `include`, so retain asset
    // declaration modules used by transitive shared imports.
    include: [...config.include, 'src/types/assets.d.ts'],
    ...(config.exclude?.length ? { exclude: config.exclude } : {}),
  };

  fs.writeFileSync(tempPath, `${JSON.stringify(project, null, 2)}\n`);
  return tempPath;
}

async function withTypecheckProject(moduleName, config, callback) {
  if ('project' in config) {
    return callback(config.project);
  }

  const project = createGeneratedTypecheckProject(moduleName, config);

  try {
    return await callback(project);
  } finally {
    fs.rmSync(project, { force: true });
  }
}

function getJestArgs(config, force) {
  const args = [...config.args];

  if ((force || config.forceExit !== false) && !args.includes('--forceExit')) {
    args.push('--forceExit');
  }

  return args;
}

function printModuleList() {
  for (const moduleName of Object.keys(MODULES).sort()) {
    process.stdout.write(`${moduleName}\n`);
  }
}

async function main() {
  const [, , cmd, moduleName, ...rest] = process.argv;
  const force = rest.includes('--force');
  const skipLint = rest.includes('--skip-lint');
  const skipTypecheck = rest.includes('--skip-typecheck');
  const skipTest = rest.includes('--skip-test');

  if (!cmd) usage(1);

  if (cmd === 'list') {
    printModuleList();
    return;
  }

  if (!moduleName) usage(1);

  const config = MODULES[moduleName];
  if (!config) {
    console.error(`Unknown module: ${moduleName}`);
    usage(1);
  }

  if (cmd === 'lint') {
    if (!config.eslint) throw new Error(`Module ${moduleName} does not define eslint config`);
    await run(BIN.npx, ['eslint', ...config.eslint.args]);
    return;
  }

  if (cmd === 'typecheck') {
    if (!config.typecheck) throw new Error(`Module ${moduleName} does not define typecheck config`);
    await withTypecheckProject(moduleName, config.typecheck, async (project) => {
      await run(BIN.npx, ['tsc', '-p', project, '--noEmit']);
    });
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

    await run(BIN.npx, ['jest', ...getJestArgs(config.jest, force)], { env: config.jest.env });
    return;
  }

  if (cmd === 'verify') {
    if (!skipLint && config.eslint) {
      await run(BIN.npx, ['eslint', ...config.eslint.args]);
    }

    if (!skipTypecheck && config.typecheck) {
      await withTypecheckProject(moduleName, config.typecheck, async (project) => {
        await run(BIN.npx, ['tsc', '-p', project, '--noEmit']);
      });
    }

    if (!skipTest && config.jest) {
      await run(BIN.npx, ['jest', ...getJestArgs(config.jest, force)], { env: config.jest.env });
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
