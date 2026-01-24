import { psy, registerPlayerSynopsisI18n } from '../i18n/register';

jest.mock('i18next', () => ({
  addResourceBundle: jest.fn(),
}));
jest.mock('@/core/i18n', () => ({
  t: (_k: string, d?: string) => d ?? _k,
}));

describe('player/synopsis i18n register', () => {
  it('registers bundles and returns fallback', () => {
    registerPlayerSynopsisI18n();
    const text = psy('missing.key', 'Fallback');
    expect(text).toBe('Fallback');
  });
});
