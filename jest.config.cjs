const fs = require('node:fs');
const path = require('node:path');

// Coverage profiles:
// - `JEST_COVERAGE_SCOPE=<module-path>` for module-runner scoped verification
// - `JEST_COVERAGE_PROFILE=full-ci` for repo-wide CI coverage across registered modules
// - plain local `npm test` skips coverage so it does not accidentally reuse one module scope

const coverageScope = process.env.JEST_COVERAGE_SCOPE?.trim();
const coverageProfile = process.env.JEST_COVERAGE_PROFILE?.trim();
const isScopedCoverageRun = Boolean(coverageScope);
const isFullCiCoverageRun = coverageProfile === 'full-ci';

const COVERAGE_EXCLUDES = [
  '!**/__tests__/**',
  '!**/*.stories.{ts,tsx}',
  '!**/queryKeys.ts',
  '!**/schemas.ts',
  '!**/statLabels.ts',
  '!**/usePositionRatings.ts',
  '!**/index.ts',
];

function createCollectCoverageFrom(scopes) {
  return scopes.flatMap((scope) => [`<rootDir>/${scope}/**/*.{ts,tsx}`]).concat(COVERAGE_EXCLUDES);
}

function getFullCiCoverageScopes() {
  const runnerPath = path.join(__dirname, 'scripts', 'module-runner.js');
  const runnerSource = fs.readFileSync(runnerPath, 'utf8');
  const scopes = new Set();

  for (const match of runnerSource.matchAll(/JEST_COVERAGE_SCOPE:\s*'([^']+)'/g)) {
    scopes.add(match[1]);
  }

  return Array.from(scopes).sort();
}

const collectCoverageFrom = isScopedCoverageRun
  ? createCollectCoverageFrom([coverageScope])
  : isFullCiCoverageRun
    ? createCollectCoverageFrom(getFullCiCoverageScopes())
    : undefined;

/** @type {import('jest').Config} */
module.exports = {
  preset: 'jest-expo',
  setupFilesAfterEnv: ['<rootDir>/jest.worklets-setup.cjs', '<rootDir>/jest.setup.ts'],
  globalTeardown: '<rootDir>/scripts/jest-global-teardown.cjs',
  reporters: ['default', '<rootDir>/scripts/jest-exit-reporter.cjs'],

  collectCoverage: Boolean(collectCoverageFrom),
  ...(collectCoverageFrom ? { collectCoverageFrom } : {}),

  // Le soglie globali valgono solo nel profilo CI completo.
  // I run modulari usano coverage scoped senza threshold globale.
  coverageThreshold: isFullCiCoverageRun
    ? {
        global: {
          branches: 50,
          functions: 48,
          lines: 50,
          statements: 50,
        },
      }
    : undefined,

  modulePathIgnorePatterns: [
    '<rootDir>/.tmp/',
    '<rootDir>/.worktrees/',
    '<rootDir>/src/modules/leagues/performance/__tests__/__mocks__',
  ],
  testPathIgnorePatterns: [
    '/node_modules/',
    '<rootDir>/.tmp/',
    '<rootDir>/.worktrees/',
    '<rootDir>/src/modules/leagues/performance/__tests__/__mocks__/',
    '<rootDir>/src/modules/homepage/price/__tests__/e2e/',
    '<rootDir>/src/modules/match/upcoming/headtohead/__tests__/styleTestUtils.ts', // shared helper, not a test suite
  ],

  moduleNameMapper: {
    '^@/(core|modules|shared)/(.*)$': '<rootDir>/src/$1/$2',
    '^@/(.*)$': '<rootDir>/$1',
    '^expo/src/winter$': '<rootDir>/jest.mocks/expo-winter.cjs',
  },
};
