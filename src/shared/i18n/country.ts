// File: src/shared/i18n/country.ts
// Descrizione: Traduzioni nomi nazioni condivise.
// Responsabilità: Fornire traduzione nazioni con fallback per lingua.
// Utilizzo: import { translateCountryName, translateCountryNameByLocale } from '@/src/shared/i18n/country'

import { countryTranslations as legacyCountryTranslations } from '@/app-lib/translations';

import deCountryTranslations from './countries/de.json';
import esCountryTranslations from './countries/es.json';
import frCountryTranslations from './countries/fr.json';
import ptCountryTranslations from './countries/pt.json';

export const countryTranslations: Record<string, string> = legacyCountryTranslations;

type CountryLocale = 'it' | 'en' | 'de' | 'fr' | 'es' | 'pt';

const BASE_COUNTRY_KEYS = Object.keys(countryTranslations);

function buildCountryMap(overrides: Record<string, string>): Record<string, string> {
  const next: Record<string, string> = {};

  BASE_COUNTRY_KEYS.forEach((countryName) => {
    next[countryName] = overrides[countryName] || countryName;
  });

  return next;
}

const localizedCountryMaps: Record<Exclude<CountryLocale, 'en'>, Record<string, string>> = {
  it: buildCountryMap(countryTranslations),
  de: buildCountryMap(deCountryTranslations),
  fr: buildCountryMap(frCountryTranslations),
  es: buildCountryMap(esCountryTranslations),
  pt: buildCountryMap(ptCountryTranslations),
};

const displayNameFormatters: Partial<Record<CountryLocale, Intl.DisplayNames>> = {};

function normalizeLocale(locale: string | null | undefined): CountryLocale {
  if (!locale) return 'en';
  const short = locale.slice(0, 2).toLowerCase();
  if (
    short === 'it' ||
    short === 'en' ||
    short === 'de' ||
    short === 'fr' ||
    short === 'es' ||
    short === 'pt'
  ) {
    return short;
  }
  return 'en';
}

function translateCountryFromCode(
  countryCode: string | null | undefined,
  locale: CountryLocale,
): string | null {
  const normalizedCode = (countryCode ?? '').trim().toUpperCase();
  if (!/^[A-Z]{2}$/.test(normalizedCode)) return null;

  try {
    if (!displayNameFormatters[locale]) {
      displayNameFormatters[locale] = new Intl.DisplayNames([locale], { type: 'region' });
    }
    return displayNameFormatters[locale]?.of(normalizedCode) ?? null;
  } catch {
    return null;
  }
}

export function translateCountryName(countryName: string | null | undefined): string {
  if (!countryName) return 'Sconosciuto';
  return countryTranslations[countryName] || countryName;
}

export function translateCountryNameByLocale(
  countryName: string | null | undefined,
  locale: string | null | undefined,
  countryCode?: string | null,
): string {
  const lang = normalizeLocale(locale);
  const fallback = lang === 'it' ? 'Sconosciuto' : 'Unknown';

  const fromCode = translateCountryFromCode(countryCode, lang);
  if (fromCode) return fromCode;

  if (!countryName) return fallback;
  if (lang === 'en') return countryName;

  return localizedCountryMaps[lang][countryName] || countryName;
}
