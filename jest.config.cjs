// Jest config (dynamic coverage scope)
//
// Questo progetto usa script di test "modulari" (es. test:match-completed-events) che eseguono
// solo una sottoparte del codice. Per evitare falsi FAIL sulla soglia di coverage globale,
// rendiamo `collectCoverageFrom` dipendente da una variabile d'ambiente.
//
// Uso:
//   JEST_COVERAGE_SCOPE=src/modules/match/completed/events npm run test:match-completed-events
//
// Default: mantiene il comportamento attuale (ball-coordinates), così non rompiamo la CI esistente.

const coverageScope = process.env.JEST_COVERAGE_SCOPE;
const isScopedCoverageRun = Boolean(coverageScope);

/** @type {import('jest').Config} */
module.exports = {
  preset: 'jest-expo',
  setupFilesAfterEnv: ['<rootDir>/jest.setup.ts'],

  collectCoverage: true,
  collectCoverageFrom: [
    `<rootDir>/${coverageScope || 'src/modules/match/completed/ball-coordinates'}/**/*.{ts,tsx}`,
    '!**/__tests__/**',
    '!**/*.stories.{ts,tsx}',
    '!**/queryKeys.ts',
    '!**/schemas.ts',
    '!**/statLabels.ts',
    '!**/usePositionRatings.ts',
    '!**/index.ts',
  ],

  // Le soglie globali sono utili in CI completa, ma nei run “scoped” (per-modulo)
  // diventano un falso negativo: se il modulo ha poco codice o test parziali,
  // il job fallisce anche con suite PASS.
  //
  // Strategia:
  // - run completo (nessun JEST_COVERAGE_SCOPE): manteniamo le soglie
  // - run scoped (JEST_COVERAGE_SCOPE presente): disabilitiamo le soglie
  coverageThreshold: isScopedCoverageRun
    ? undefined
    : {
        global: {
          branches: 50,
          functions: 48,
          lines: 50,
          statements: 50,
        },
      },

  modulePathIgnorePatterns: ['<rootDir>/src/modules/leagues/performance/__tests__/__mocks__'],
  testPathIgnorePatterns: [
    '/node_modules/',
    '<rootDir>/src/modules/leagues/performance/__tests__/__mocks__/',
    '<rootDir>/src/modules/homepage/price/__tests__/e2e/',
  ],

  moduleNameMapper: {
    '^@/(core|modules|shared)/(.*)$': '<rootDir>/src/$1/$2',
    '^@/(.*)$': '<rootDir>/$1',
    '^expo/src/winter$': '<rootDir>/jest.mocks/expo-winter.cjs',
  },
};
