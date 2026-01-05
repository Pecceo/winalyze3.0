import { formatPrice, withAlpha } from '../../utils';

describe('homepage/price utils', () => {
  it('withAlpha converts hex to rgba', () => {
    expect(withAlpha('#ffffff', 0.5)).toBe('rgba(255, 255, 255, 0.5)');
  });

  it('withAlpha returns original value for invalid hex', () => {
    expect(withAlpha('not-a-color', 0.2)).toBe('not-a-color');
  });

  it('formatPrice uses Intl when cents + currency provided', () => {
    const expected = new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      maximumFractionDigits: 2,
    }).format(10);
    const result = formatPrice({
      amountCents: 1000,
      currency: 'USD',
      interval: 'year',
      locale: 'en-US',
    });

    expect(result).toEqual({ priceText: expected, periodText: '/anno' });
  });

  it('formatPrice falls back when data missing', () => {
    const result = formatPrice({
      fallbackPrice: '€1',
      fallbackPeriod: '/mese',
    });
    expect(result).toEqual({ priceText: '€1', periodText: '/mese' });
  });
});
