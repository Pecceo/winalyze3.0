// File: src/modules/leagues/matchday/utils/format.ts
// Descrizione: Helper condivisi per la formattazione di giorno/orario delle partite.
// Responsabilità: Evitare hardcode della locale ed esporre fallback sicuri in caso di date invalide.

import { getLocale } from '@/core/i18n';

// Semplice cache bounded per evitare ricalcoli ripetitivi (limite ~500 voci)
const MAX_CACHE = 500;
const headerCache = new Map<string, string>();
const timeCache = new Map<string, string>();
const dateTimeCache = new Map<string, string>();
const dayMonthCache = new Map<string, string>();
const dateRangeCache = new Map<string, string>();
const dateRangeFormatterCache = new Map<string, Intl.DateTimeFormat>();

function setWithBound(cache: Map<string, string>, key: string, value: string) {
  if (cache.size > MAX_CACHE) {
    // Evict la prima chiave inserita (FIFO semplice)
    const first = cache.keys().next().value;
    if (first !== undefined) cache.delete(first);
  }
  cache.set(key, value);
}

function normalizeDateLocale(locale?: string): string {
  const lang = (locale ?? getLocale()).slice(0, 2).toLowerCase();
  if (
    lang === 'it' ||
    lang === 'en' ||
    lang === 'de' ||
    lang === 'fr' ||
    lang === 'es' ||
    lang === 'pt'
  ) {
    return lang;
  }
  return 'en';
}

/** Calendar day as displayed on the current device, independent of locale formatting. */
export function getLocalCalendarDateKey(dateISO: string | null | undefined): string | null {
  if (!dateISO) return null;
  const date = new Date(dateISO);
  if (Number.isNaN(date.getTime())) return null;
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

function getUnavailableDateLabel(locale: string): string {
  switch (locale) {
    case 'it':
      return 'Data non disponibile';
    case 'es':
      return 'Fecha no disponible';
    case 'fr':
      return 'Date non disponible';
    case 'de':
      return 'Datum nicht verfügbar';
    case 'pt':
      return 'Data indisponível';
    default:
      return 'Date unavailable';
  }
}

function getDateRangeFormatter(locale: string): Intl.DateTimeFormat {
  const cached = dateRangeFormatterCache.get(locale);
  if (cached) return cached;

  const formatter = new Intl.DateTimeFormat(locale, {
    day: 'numeric',
    month: 'long',
  });
  dateRangeFormatterCache.set(locale, formatter);
  return formatter;
}

export function formatMatchdayHeader(dateISO: string, locale?: string): string {
  const normalizedLocale = normalizeDateLocale(locale);
  const key = `${normalizedLocale}|${dateISO}`;
  const cached = headerCache.get(key);
  if (cached) return cached;

  const d = new Date(dateISO);
  if (Number.isNaN(d.getTime())) return getUnavailableDateLabel(normalizedLocale);
  const formatted = d.toLocaleDateString(normalizedLocale, {
    day: '2-digit',
    month: '2-digit',
    weekday: 'long',
  });
  const normalized = formatted ? formatted.charAt(0).toUpperCase() + formatted.slice(1) : formatted;
  setWithBound(headerCache, key, normalized);
  return normalized;
}

export function formatDayMonth(dateISO: string, locale?: string): string | null {
  const normalizedLocale = normalizeDateLocale(locale);
  const key = `${normalizedLocale}|${dateISO}`;
  const cached = dayMonthCache.get(key);
  if (cached) return cached;

  const date = new Date(dateISO);
  if (Number.isNaN(date.getTime())) return null;

  const day = date.toLocaleDateString(normalizedLocale, { day: '2-digit' });
  const month = date.toLocaleDateString(normalizedLocale, { month: 'short' });
  const formatted = `${day} ${month}`;
  setWithBound(dayMonthCache, key, formatted);
  return formatted;
}

export function formatDateRange(
  firstDateISO: string,
  lastDateISO: string,
  locale?: string,
): string | null {
  const normalizedLocale = normalizeDateLocale(locale);
  const key = `${normalizedLocale}|${firstDateISO}|${lastDateISO}`;
  const cached = dateRangeCache.get(key);
  if (cached) return cached;

  const first = new Date(firstDateISO);
  const last = new Date(lastDateISO);
  if (Number.isNaN(first.getTime()) || Number.isNaN(last.getTime())) return null;

  const formatter = getDateRangeFormatter(normalizedLocale);
  const sameDay =
    first.getFullYear() === last.getFullYear() &&
    first.getMonth() === last.getMonth() &&
    first.getDate() === last.getDate();
  const sameMonth =
    first.getFullYear() === last.getFullYear() && first.getMonth() === last.getMonth();
  const rangeFormatter = formatter as Intl.DateTimeFormat & {
    formatRange?: (startDate: Date, endDate: Date) => string;
    formatRangeToParts?: (startDate: Date, endDate: Date) => Intl.DateTimeFormatPart[];
  };
  const normalizeRange = (value: string) =>
    value
      .replace(/[\u00a0\u2009\u202f]/g, ' ')
      .replace(/\s*[\u2012\u2013\u2014-]\s*/g, ' – ')
      .replace(/ – 0(?=\d)/g, ' – ')
      .trim();

  let formatted = formatter.format(first);
  if (!sameDay && rangeFormatter.formatRangeToParts) {
    formatted = rangeFormatter
      .formatRangeToParts(first, last)
      .map((part) => (part.type === 'day' ? String(Number(part.value)) : part.value))
      .join('');
  } else if (!sameDay && rangeFormatter.formatRange) {
    formatted = rangeFormatter.formatRange(first, last);
  } else if (!sameDay) {
    const firstDay = first.toLocaleDateString(normalizedLocale, { day: 'numeric' });
    const lastDay = last.toLocaleDateString(normalizedLocale, { day: 'numeric' });
    const firstMonth = first.toLocaleDateString(normalizedLocale, { month: 'long' });
    if (!sameMonth) {
      formatted = `${formatter.format(first)} – ${formatter.format(last)}`;
    } else if (normalizedLocale === 'en') {
      formatted = `${firstMonth} ${firstDay} – ${lastDay}`;
    } else if (normalizedLocale === 'de') {
      formatted = `${firstDay}. – ${lastDay}. ${firstMonth}`;
    } else if (normalizedLocale === 'es' || normalizedLocale === 'pt') {
      formatted = `${firstDay} – ${lastDay} de ${firstMonth}`;
    } else {
      formatted = `${firstDay} – ${lastDay} ${firstMonth}`;
    }
  }

  const normalized = normalizeRange(formatted);
  setWithBound(dateRangeCache, key, normalized);
  return normalized;
}

export function formatKickoffTime(dateISO: string, locale?: string): string {
  const normalizedLocale = normalizeDateLocale(locale);
  const key = `${normalizedLocale}|${dateISO}`;
  const cached = timeCache.get(key);
  if (cached) return cached;

  const d = new Date(dateISO);
  if (Number.isNaN(d.getTime())) return '--:--';
  const formatted = d.toLocaleTimeString(normalizedLocale, { hour: '2-digit', minute: '2-digit' });
  setWithBound(timeCache, key, formatted);
  return formatted;
}

function pad2(value: number): string {
  return String(value).padStart(2, '0');
}

export function formatKickoffDateTimeCompact(dateISO: string, locale?: string): string {
  const normalizedLocale = normalizeDateLocale(locale);
  const key = `${normalizedLocale}|${dateISO}`;
  const cached = dateTimeCache.get(key);
  if (cached) return cached;

  const d = new Date(dateISO);
  if (Number.isNaN(d.getTime())) return '--:--';

  const formatted = `${pad2(d.getDate())}-${pad2(d.getMonth() + 1)} - ${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
  setWithBound(dateTimeCache, key, formatted);
  return formatted;
}
