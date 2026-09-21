import i18next from 'i18next';

import { registerOfficialsI18n } from '../i18n/register';

describe('registerOfficialsI18n', () => {
  it('registers all six supported locale bundles', () => {
    const addResourceBundleSpy = jest
      .spyOn(i18next, 'addResourceBundle')
      .mockImplementation(() => i18next);

    registerOfficialsI18n();

    expect(addResourceBundleSpy).toHaveBeenCalledWith(
      'it',
      'match.prematch.officials',
      expect.any(Object),
      true,
      true,
    );
    expect(addResourceBundleSpy).toHaveBeenCalledWith(
      'en',
      'match.prematch.officials',
      expect.any(Object),
      true,
      true,
    );
    expect(addResourceBundleSpy).toHaveBeenCalledWith(
      'de',
      'match.prematch.officials',
      expect.any(Object),
      true,
      true,
    );
    expect(addResourceBundleSpy).toHaveBeenCalledWith(
      'fr',
      'match.prematch.officials',
      expect.any(Object),
      true,
      true,
    );
    expect(addResourceBundleSpy).toHaveBeenCalledWith(
      'es',
      'match.prematch.officials',
      expect.any(Object),
      true,
      true,
    );
    expect(addResourceBundleSpy).toHaveBeenCalledWith(
      'pt',
      'match.prematch.officials',
      expect.any(Object),
      true,
      true,
    );
    expect(addResourceBundleSpy).toHaveBeenCalledTimes(6);

    addResourceBundleSpy.mockRestore();
  });
});
