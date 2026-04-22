const FINAL_STATUSES = new Set(['FT', 'AET', 'PEN', 'FTP']);

export function normalizeMatchStatus(status: unknown): string {
  return String(status ?? '')
    .trim()
    .toUpperCase();
}

export function isFinalStatus(status: unknown): boolean {
  const normalized = normalizeMatchStatus(status);
  return Boolean(normalized && (FINAL_STATUSES.has(normalized) || normalized.startsWith('FT')));
}
