// File: src/modules/homepage/price/__tests__/e2e/price.e2e.test.js
// NOTE: E2E Detox per il flusso Price (navigazione, selezione piano, CTA)
// Richiede build nativa (expo prebuild) e JAVA_HOME configurato.

// eslint-disable-next-line @typescript-eslint/no-var-requires
const { by, device, element, expect } = require('detox');

/* global describe, it, beforeAll */
describe('Price screen basic flow', () => {
  beforeAll(async () => {
    await device.launchApp({ newInstance: true });
  });

  it('naviga alla schermata Price e seleziona piano Gold', async () => {
    try {
      await element(by.id('nav-price')).tap();
    } catch (e) {
      // Già nella schermata: ignora
    }

    await expect(element(by.text('Piani di Abbonamento'))).toBeVisible();

    const goldCard = element(by.id('plan-card-gold'));
    await expect(goldCard).toBeVisible();
    await goldCard.tap();

    const goldCta = element(by.id('plan-cta-gold'));
    await expect(goldCta).toBeVisible();
    await goldCta.tap();
  });
});
