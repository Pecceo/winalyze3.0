import { QUOTE_I18N_KEYS, QUOTE_I18N_SUFFIX_KEYS, tq } from '../i18n/keys';

describe('i18n/keys', () => {
  it('exposes suffix keys as a readonly list with unique values', () => {
    const unique = new Set(QUOTE_I18N_SUFFIX_KEYS);
    expect(unique.size).toBe(QUOTE_I18N_SUFFIX_KEYS.length);
  });

  it('tq proxies to translation function', () => {
    const spy = jest.fn((key: string, fallback?: string) => `${key}:${fallback ?? 'none'}`);
    const key = QUOTE_I18N_KEYS.at(0);
    expect(key).toBeDefined();

    const result = tq(spy, key!, 'fb');
    expect(result).toBe(`${key}:fb`);
    expect(spy).toHaveBeenCalledWith(key, 'fb');
  });
});
