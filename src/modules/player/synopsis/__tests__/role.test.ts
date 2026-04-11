import { normalizeSynopsisRole } from '../utils/role';

describe('normalizeSynopsisRole', () => {
  it('maps Attacker to FWD', () => {
    expect(normalizeSynopsisRole('Attacker')).toBe('FWD');
  });

  it('maps offensive synonyms to FWD without breaking defenders', () => {
    expect(normalizeSynopsisRole('Center-Forward')).toBe('FWD');
    expect(normalizeSynopsisRole('Winger')).toBe('FWD');
    expect(normalizeSynopsisRole('Wing-Back')).toBe('DEF');
  });
});
