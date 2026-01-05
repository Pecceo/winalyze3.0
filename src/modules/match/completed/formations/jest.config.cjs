// File: src/modules/match/completed/formations/jest.config.cjs
// Descrizione: Config Jest scoping per il modulo match/completed/formations.
// Responsabilità: Eseguire i test del modulo in isolamento senza fallire per soglie coverage globali.
// Utilizzo: Usata dallo script `test:match-completed-formations` in package.json.

const base = require('../../../../../jest.config.cjs');

// NOTA: quando si esegue Jest con --config puntando a questo file,
// Jest imposta automaticamente rootDir alla cartella del config.
// Qui forziamo rootDir al repository per risolvere correttamente setupFilesAfterEnv & path assoluti.
const repoRoot = '../../../../../';

module.exports = {
  ...base,
  rootDir: repoRoot,
  testMatch: ['<rootDir>/src/modules/match/completed/formations/__tests__/**/*.(test|spec).(ts|tsx)'],
  collectCoverage: false,
  collectCoverageFrom: [
    '<rootDir>/src/modules/match/completed/formations/**/*.{ts,tsx}',
    '!<rootDir>/src/modules/match/completed/formations/**/__tests__/**',
    '!<rootDir>/src/modules/match/completed/formations/index.ts',
    '!<rootDir>/src/modules/match/completed/formations/types/**',
  ],
  // In modalità "module scope" non imponiamo le soglie globali del monorepo.
  coverageThreshold: undefined,
};
