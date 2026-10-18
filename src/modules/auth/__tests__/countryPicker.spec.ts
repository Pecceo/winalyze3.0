import type { Country } from '../services/countries';
import { extractCountryCodeFromLocale, sortCountriesForPicker } from '../utils/countryPicker';

const COUNTRIES: Country[] = [
  { id: 1, name: 'France', code: 'FR', flagImage: null },
  { id: 2, name: 'Germany', code: 'DE', flagImage: null },
  { id: 3, name: 'Italy', code: 'IT', flagImage: null },
];

describe('countryPicker helpers', () => {
  it('extracts region codes from locale tags', () => {
    expect(extractCountryCodeFromLocale('it-IT')).toBe('IT');
    expect(extractCountryCodeFromLocale('en_US')).toBe('US');
    expect(extractCountryCodeFromLocale('en')).toBeNull();
  });

  it('prioritizes the preferred device country when query is empty', () => {
    expect(
      sortCountriesForPicker(COUNTRIES, {
        preferredCountryCode: 'IT',
      }).map((country) => country.name),
    ).toEqual(['Italy', 'France', 'Germany']);
  });

  it('keeps the selected country pinned on top', () => {
    expect(
      sortCountriesForPicker(COUNTRIES, {
        preferredCountryCode: 'IT',
        selectedId: 2,
      }).map((country) => country.name),
    ).toEqual(['Germany', 'Italy', 'France']);
  });

  it('filters by name or code without breaking sort stability', () => {
    expect(
      sortCountriesForPicker(COUNTRIES, {
        preferredCountryCode: 'IT',
        query: 'fr',
      }).map((country) => country.name),
    ).toEqual(['France']);
  });

  it('finds Italy from the tester query "ita"', () => {
    expect(
      sortCountriesForPicker(COUNTRIES, {
        query: 'ita',
      }).map((country) => country.name),
    ).toEqual(['Italy']);
  });
});
