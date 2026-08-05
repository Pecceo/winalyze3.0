// File: src/shared/theme/__tests__/color.test.ts
// Descrizione: Test dell'helper alpha canonico per colori.
// Responsabilità: Coprire hex 6-digit, hex 3-digit shorthand, rgb, rgba e input non riconosciuti.

import { withAlpha } from '../color';

describe('withAlpha', () => {
  it('converte un hex a sei cifre in rgba', () => {
    expect(withAlpha('#18C36B', 0.18)).toBe('rgba(24, 195, 107, 0.18)');
  });

  it('accetta un hex senza cancelletto', () => {
    expect(withAlpha('EF4444', 0.5)).toBe('rgba(239, 68, 68, 0.5)');
  });

  it('espande un hex a tre cifre in rgb completo', () => {
    expect(withAlpha('#ABC', 0.25)).toBe('rgba(170, 187, 204, 0.25)');
  });

  it('espande un hex a tre cifre minuscolo', () => {
    expect(withAlpha('#abc', 0.3)).toBe('rgba(170, 187, 204, 0.3)');
  });

  it('restituisce intatto un hex a tre cifre-like non riconosciuto', () => {
    expect(withAlpha('#12G', 0.2)).toBe('#12G');
  });

  // I token textMuted e textSecondary del tema sono stringhe rgba(), non hex:
  // se questo caso non funziona meta' delle tinte del modulo esce sbagliata.
  it('sostituisce l alpha di un rgba esistente', () => {
    expect(withAlpha('rgba(245, 247, 250, 0.5)', 0.18)).toBe('rgba(245, 247, 250, 0.18)');
  });

  it('accetta anche rgb senza alpha', () => {
    expect(withAlpha('rgb(11, 12, 16)', 0.4)).toBe('rgba(11, 12, 16, 0.4)');
  });

  it('restituisce il colore intatto quando non lo riconosce', () => {
    expect(withAlpha('papayawhip', 0.2)).toBe('papayawhip');
  });

  it('restituisce il colore intatto quando un rgba e malformato', () => {
    expect(withAlpha('rgba(1, 2)', 0.2)).toBe('rgba(1, 2)');
  });
});
