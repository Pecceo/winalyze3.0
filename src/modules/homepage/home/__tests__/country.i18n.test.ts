import deCountryTranslations from '@/src/shared/i18n/countries/de.json';
import esCountryTranslations from '@/src/shared/i18n/countries/es.json';
import frCountryTranslations from '@/src/shared/i18n/countries/fr.json';
import ptCountryTranslations from '@/src/shared/i18n/countries/pt.json';
import { countryTranslations, translateCountryNameByLocale } from '@/src/shared/i18n/country';

describe('country i18n helper', () => {
  it('covers all countries from translations.ts for every locale map', () => {
    const countryKeys = Object.keys(countryTranslations);
    const expectedCount = countryKeys.length;
    const deMap = deCountryTranslations as Record<string, string>;
    const frMap = frCountryTranslations as Record<string, string>;
    const esMap = esCountryTranslations as Record<string, string>;
    const ptMap = ptCountryTranslations as Record<string, string>;

    expect(Object.keys(deMap)).toHaveLength(expectedCount);
    expect(Object.keys(frMap)).toHaveLength(expectedCount);
    expect(Object.keys(esMap)).toHaveLength(expectedCount);
    expect(Object.keys(ptMap)).toHaveLength(expectedCount);

    countryKeys.forEach((country) => {
      expect(deMap[country]).toBeDefined();
      expect(frMap[country]).toBeDefined();
      expect(esMap[country]).toBeDefined();
      expect(ptMap[country]).toBeDefined();
    });
  });

  it('translates with locale map fallback', () => {
    expect(translateCountryNameByLocale('Italy', 'es')).toBe('Italia');
    expect(translateCountryNameByLocale('Germany', 'fr')).toBe('Allemagne');
  });

  it('prefers country code translation when available', () => {
    expect(translateCountryNameByLocale('Italy', 'de', 'IT')).toBe('Italien');
    expect(translateCountryNameByLocale('Spain', 'pt', 'ES')).toBe('Espanha');
  });

  it('falls back to original name if not mapped', () => {
    expect(translateCountryNameByLocale('Atlantis', 'fr')).toBe('Atlantis');
  });
});
