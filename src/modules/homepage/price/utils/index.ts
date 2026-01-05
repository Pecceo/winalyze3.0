// File: src/modules/homepage/price/utils/index.ts
// Descrizione: Utility del modulo price.
// Responsabilità: Funzioni riutilizzabili per stili e formattazioni locali.

// Converte un colore HEX (#RRGGBB) in rgba con alpha 0..1
export function withAlpha(hex: string, alpha: number): string {
  const m = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  if (!m) return hex;
  const r = parseInt(m[1], 16);
  const g = parseInt(m[2], 16);
  const b = parseInt(m[3], 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

// Formattazione numerica prezzi con Intl.NumberFormat (EX-006)
// Se amount/currency non sono disponibili, usa fallback stringhe UI.
export function formatPrice(
  opts: {
    amountCents?: number;
    currency?: string; // es. 'EUR'
    interval?: 'month' | 'year';
    fallbackPrice?: string; // es. '€79.99'
    fallbackPeriod?: string; // es. '/mese'
    locale?: string; // opzionale, altrimenti usa default
  } = {},
): { priceText: string; periodText: string } {
  const {
    amountCents,
    currency,
    interval,
    fallbackPrice = '€0',
    fallbackPeriod = '/mese',
    locale,
  } = opts;

  if (typeof amountCents === 'number' && amountCents >= 0 && currency) {
    const formatter = new Intl.NumberFormat(locale, {
      style: 'currency',
      currency,
      maximumFractionDigits: 2,
    });
    const amount = amountCents / 100;
    const priceText = formatter.format(amount);
    const periodText = interval === 'year' ? '/anno' : '/mese';
    return { priceText, periodText };
  }
  return { priceText: fallbackPrice, periodText: fallbackPeriod };
}
