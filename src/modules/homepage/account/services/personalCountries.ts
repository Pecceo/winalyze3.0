import type { Locale } from '@/core/i18n';
import type { Country } from '@/modules/auth/services/countries';

import catalogue from './personalCountryCodes.json';
import snapshot from './personalCountrySnapshot.json';
import subdivisions from './personalSubdivisionNames.json';

const codes = new Set(catalogue.codes);
const expected: Record<string, readonly string[]> = snapshot.entries;
const subdivisionIds: Record<number, 'gbeng' | 'gbnir' | 'gbwls' | 'gbsct'> = {
  462: 'gbeng',
  491: 'gbnir',
  515: 'gbwls',
  1161: 'gbsct',
};
// Duplicate/mis-coded legacy entities remain readable, but cannot be newly selected.
const legacyOnly = new Set([15288356, 32533155, 37200394, 10203129, 1114524, 870106, 14566098]);
export function personalCountries(countries: readonly Country[], locale: Locale): Country[] {
  let names: Intl.DisplayNames | undefined;
  try {
    names = new Intl.DisplayNames([locale], { type: 'region', fallback: 'none' });
  } catch {
    /* Keep the verified source name. */
  }
  return countries
    .filter((country) => {
      const original = expected[String(country.id)];
      return (
        original &&
        original[0] === country.name &&
        original[1] === (country.code ?? '') &&
        !legacyOnly.has(country.id) &&
        (subdivisionIds[country.id] ||
          country.id === 1442002 ||
          codes.has(country.code?.trim().toUpperCase() ?? ''))
      );
    })
    .map((country) => {
      const subdivision = subdivisionIds[country.id];
      const code = country.id === 1442002 ? 'KP' : country.code?.trim().toUpperCase();
      // Tahiti is an island, not a synonym for the entire PF territory.
      const name = subdivision
        ? subdivisions.names[locale][subdivision]
        : country.id === 86958
          ? country.name
          : code
            ? (names?.of(code) ?? country.name)
            : country.name;
      return { ...country, name };
    });
}
