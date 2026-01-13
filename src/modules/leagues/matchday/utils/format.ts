// File: src/modules/leagues/matchday/utils/format.ts
// Descrizione: Helper condivisi per la formattazione di giorno/orario delle partite.
// Responsabilità: Evitare hardcode della locale ed esporre fallback sicuri in caso di date invalide.

// Semplice cache bounded per evitare ricalcoli ripetitivi (limite ~500 voci)
const MAX_CACHE = 500;
const headerCache = new Map<string, string>();
const timeCache = new Map<string, string>();

function setWithBound(cache: Map<string, string>, key: string, value: string) {
  if (cache.size > MAX_CACHE) {
    // Evict la prima chiave inserita (FIFO semplice)
    const first = cache.keys().next().value;
    if (first !== undefined) cache.delete(first);
  }
  cache.set(key, value);
}

export function formatMatchdayHeader(dateISO: string, locale = 'it-IT'): string {
  const key = `${locale}|${dateISO}`;
  const cached = headerCache.get(key);
  if (cached) return cached;

  const d = new Date(dateISO);
  if (Number.isNaN(d.getTime())) return 'Data non disponibile';
  const formatted = d.toLocaleDateString(locale, {
    day: '2-digit',
    month: '2-digit',
    weekday: 'long',
  });
  const normalized = formatted ? formatted.charAt(0).toUpperCase() + formatted.slice(1) : formatted;
  setWithBound(headerCache, key, normalized);
  return normalized;
}

export function formatKickoffTime(dateISO: string, locale = 'it-IT'): string {
  const key = `${locale}|${dateISO}`;
  const cached = timeCache.get(key);
  if (cached) return cached;

  const d = new Date(dateISO);
  if (Number.isNaN(d.getTime())) return '--:--';
  const formatted = d.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' });
  setWithBound(timeCache, key, formatted);
  return formatted;
}
