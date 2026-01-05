// Detox 20+ setup per Jest: niente adapter legacy, serve installWorker()
/* eslint-disable @typescript-eslint/no-var-requires */
/* global beforeAll afterAll */
const detox = require('detox');

beforeAll(async () => {
  // Installa il worker (necessario per evitare DetoxSecondaryContext)
  await detox.installWorker();
  await detox.init();
});

afterAll(async () => {
  await detox.cleanup();
});
