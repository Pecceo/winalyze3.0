// File: src/modules/leagues/research/utils/formatters.ts
// Descrizione: Formatter riutilizzabili per il modulo research.

// Da una data già formattata ("24-08-2026 - 18:45") estrae il compatto "24/08".
export const toShortDate = (formatted: string | null): string | null => {
  if (!formatted) return null;
  const match = /^(\d{2})-(\d{2})-\d{4}/.exec(formatted.trim());
  return match ? `${match[1]}/${match[2]}` : null;
};

export const formatMatchDate = (value: string | null): string | null => {
  if (!value) return null;
  const trimmed = value.trim();
  const slashDate = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(trimmed);
  if (slashDate) {
    const [, day, month, year] = slashDate;
    return `${day}-${month}-${year} - --:--`;
  }

  const timestamp =
    /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::\d{2}(?:\.\d+)?)?(?:\s?(?:Z|[+-]\d{2}(?::?\d{2})?))?)?$/.exec(
      trimmed,
    );
  if (timestamp) {
    const [, year, middle, end, hours = '00', minutes = '00'] = timestamp;
    if (year && middle && end) {
      const middleNumber = Number(middle);
      const endNumber = Number(end);
      const isDayMonthOrder = middleNumber > 12 && endNumber <= 12;
      const day = isDayMonthOrder ? middle : end;
      const month = isDayMonthOrder ? end : middle;
      return `${day}-${month}-${year} - ${hours}:${minutes}`;
    }
  }

  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) return value;
  const day = String(parsed.getDate()).padStart(2, '0');
  const month = String(parsed.getMonth() + 1).padStart(2, '0');
  const year = String(parsed.getFullYear());
  const hours = String(parsed.getHours()).padStart(2, '0');
  const minutes = String(parsed.getMinutes()).padStart(2, '0');
  return `${day}-${month}-${year} - ${hours}:${minutes}`;
};
