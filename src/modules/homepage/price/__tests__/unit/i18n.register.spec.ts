import i18next from 'i18next';

import {
  HOMEPAGE_PRICE_I18N_NAMESPACE,
  hp,
  hpList,
  registerHomepagePriceI18n,
} from '../../i18n/register';

jest.mock('i18next', () => ({
  addResourceBundle: jest.fn(),
  t: jest.fn(),
}));

jest.mock('@/core/i18n', () => ({
  t: (key: string, fallback?: string) => fallback ?? key,
}));

describe('homepage/price i18n register', () => {
  it('registers bundles once', () => {
    const addResourceBundle = i18next.addResourceBundle as jest.Mock;

    registerHomepagePriceI18n();
    registerHomepagePriceI18n();

    expect(addResourceBundle).toHaveBeenCalledWith(
      'it',
      HOMEPAGE_PRICE_I18N_NAMESPACE,
      expect.any(Object),
      true,
      true,
    );
    expect(addResourceBundle).toHaveBeenCalledWith(
      'en',
      HOMEPAGE_PRICE_I18N_NAMESPACE,
      expect.any(Object),
      true,
      true,
    );
    expect(addResourceBundle).toHaveBeenCalledWith(
      'de',
      HOMEPAGE_PRICE_I18N_NAMESPACE,
      expect.any(Object),
      true,
      true,
    );
    expect(addResourceBundle).toHaveBeenCalledWith(
      'fr',
      HOMEPAGE_PRICE_I18N_NAMESPACE,
      expect.any(Object),
      true,
      true,
    );
    expect(addResourceBundle).toHaveBeenCalledWith(
      'es',
      HOMEPAGE_PRICE_I18N_NAMESPACE,
      expect.any(Object),
      true,
      true,
    );
    expect(addResourceBundle).toHaveBeenCalledWith(
      'pt',
      HOMEPAGE_PRICE_I18N_NAMESPACE,
      expect.any(Object),
      true,
      true,
    );
    expect(addResourceBundle).toHaveBeenCalledTimes(6);
  });

  it('hp uses fallback', () => {
    expect(hp('key', 'fallback')).toBe('fallback');
  });

  it('hpList returns list when i18next provides array', () => {
    const tMock = i18next.t as unknown as jest.Mock;
    tMock.mockReturnValueOnce(['A', 2]);
    expect(hpList('key', ['fallback'])).toEqual(['A', '2']);
  });

  it('hpList uses fallback when i18next returns non-array', () => {
    const tMock = i18next.t as unknown as jest.Mock;
    tMock.mockReturnValueOnce('nope');
    expect(hpList('key', ['fallback'])).toEqual(['fallback']);
  });
});
