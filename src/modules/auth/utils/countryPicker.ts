import type { Country } from '../services/countries';

type SortCountriesOptions = {
  preferredCountryCode?: string | null;
  selectedId?: number | null;
  query?: string;
};

export function extractCountryCodeFromLocale(locale: string | null | undefined): string | null {
  if (!locale) return null;

  const normalized = locale.replace(/_/g, '-').trim();
  if (!normalized) return null;

  const parts = normalized.split('-').filter(Boolean);
  if (parts.length < 2) return null;

  for (let index = parts.length - 1; index >= 0; index -= 1) {
    const candidate = parts[index];
    if (/^[A-Za-z]{2}$/.test(candidate)) {
      return candidate.toUpperCase();
    }
  }

  return null;
}

export function getDeviceCountryCode(): string | null {
  try {
    const locale = Intl.DateTimeFormat().resolvedOptions().locale;
    return extractCountryCodeFromLocale(typeof locale === 'string' ? locale : null);
  } catch {
    return null;
  }
}

function normalizeQuery(query: string | undefined): string {
  return query?.trim().toLowerCase() ?? '';
}

function matchesCountry(country: Country, query: string): boolean {
  if (!query) return true;

  const code = country.code?.toLowerCase() ?? '';
  return country.name.toLowerCase().includes(query) || code.startsWith(query);
}

function getCountryRank(
  country: Country,
  {
    preferredCountryCode,
    selectedId,
    query,
  }: Required<Pick<SortCountriesOptions, 'preferredCountryCode' | 'selectedId' | 'query'>>,
): number {
  if (selectedId !== null && country.id === selectedId) return 0;
  if (!query && preferredCountryCode && country.code?.toUpperCase() === preferredCountryCode) {
    return 1;
  }
  return 2;
}

export function sortCountriesForPicker(
  countries: Country[],
  options: SortCountriesOptions = {},
): Country[] {
  const preferredCountryCode = options.preferredCountryCode?.toUpperCase() ?? null;
  const selectedId = options.selectedId ?? null;
  const query = normalizeQuery(options.query);

  return countries
    .filter((country) => matchesCountry(country, query))
    .sort((left, right) => {
      const leftRank = getCountryRank(left, { preferredCountryCode, selectedId, query });
      const rightRank = getCountryRank(right, { preferredCountryCode, selectedId, query });
      if (leftRank !== rightRank) return leftRank - rightRank;

      return left.name.localeCompare(right.name, 'it', { sensitivity: 'base' });
    });
}
