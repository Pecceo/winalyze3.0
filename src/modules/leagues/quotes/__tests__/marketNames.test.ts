import { localizeAndSortMarkets, localizeMarketName } from '../constants/marketNames';

describe('quotes/constants/marketNames', () => {
  it('uses italian label by market id when locale is it', () => {
    expect(localizeMarketName({ id: '2', name: '1X2' }, 'it')).toBe('Doppia Chance');
  });

  it('keeps db label when locale is not it', () => {
    expect(localizeMarketName({ id: '2', name: '1X2' }, 'en')).toBe('1X2');
  });

  it('sorts markets alphabetically by localized label', () => {
    const sorted = localizeAndSortMarkets(
      [
        { id: '1', name: 'Final Result' },
        { id: '3', name: 'Draw and Goals' },
        { id: '2', name: 'Double Chance' },
      ],
      'it',
    );

    expect(sorted.map((market) => market.name)).toEqual([
      'Doppia Chance',
      'Pareggio e Gol',
      'Risultato Finale',
    ]);
  });
});
