module.exports = {
  testTimeout: 120000,
  // Usa l'environment Detox per installare il worker nel contesto Jest
  testEnvironment: 'node',
  // Esegui i test in un singolo worker per evitare problemi di "secondary context"
  maxWorkers: 1,
  // Forza il runner moderno (circus)
  testRunner: 'jest-circus/runner',
  setupFilesAfterEnv: [
    // setup Detox init/cleanup + adapter hooks
    '<rootDir>/src/modules/homepage/price/__tests__/e2e/detox.setup.js',
  ],
  testMatch: ['**/*.e2e.test.js'],
};
