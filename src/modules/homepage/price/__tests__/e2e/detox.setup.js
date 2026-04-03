/* eslint-disable import/no-unresolved */
// Detox 20+ setup per Jest: niente adapter legacy, serve installWorker()
/* global beforeAll afterAll */
import detox from 'detox';

beforeAll(async () => {
  // Installa il worker (necessario per evitare DetoxSecondaryContext)
  await detox.installWorker();
  await detox.init();
});

afterAll(async () => {
  await detox.cleanup();
});
