import i18next from 'i18next';

import { PREDICTIONS_I18N_NAMESPACE, lp, registerPredictionsI18n } from '../i18n/register';

jest.mock('i18next', () => ({
  addResourceBundle: jest.fn(),
}));

jest.mock('@/core/i18n', () => ({
  t: (key: string, fallback?: string, _opts?: Record<string, unknown>) => fallback ?? key,
}));

describe('predictions i18n register', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('registers bundles once', () => {
    const addResourceBundle = i18next.addResourceBundle as jest.Mock;

    registerPredictionsI18n();
    registerPredictionsI18n();

    expect(addResourceBundle).toHaveBeenCalledWith(
      'it',
      PREDICTIONS_I18N_NAMESPACE,
      expect.any(Object),
      true,
      true,
    );
    expect(addResourceBundle).toHaveBeenCalledWith(
      'en',
      PREDICTIONS_I18N_NAMESPACE,
      expect.any(Object),
      true,
      true,
    );
    expect(addResourceBundle).toHaveBeenCalledWith(
      'de',
      PREDICTIONS_I18N_NAMESPACE,
      expect.any(Object),
      true,
      true,
    );
    expect(addResourceBundle).toHaveBeenCalledWith(
      'fr',
      PREDICTIONS_I18N_NAMESPACE,
      expect.any(Object),
      true,
      true,
    );
    expect(addResourceBundle).toHaveBeenCalledWith(
      'es',
      PREDICTIONS_I18N_NAMESPACE,
      expect.any(Object),
      true,
      true,
    );
    expect(addResourceBundle).toHaveBeenCalledWith(
      'pt',
      PREDICTIONS_I18N_NAMESPACE,
      expect.any(Object),
      true,
      true,
    );
    expect(addResourceBundle).toHaveBeenCalledTimes(6);
  });

  test('lp returns fallback translation value', () => {
    expect(lp('key.path', 'fallback')).toBe('fallback');
  });
});
