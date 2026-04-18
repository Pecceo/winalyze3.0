import { setLocale } from '@/core/i18n';

import { registerHomepageWinAiI18n } from '../i18n/register';
import {
  resolveWinAiMarketLabel,
  resolveWinAiSelectionBaseLabel,
  resolveWinAiSelectionLabel,
} from '../services/display';

describe('winai display helpers', () => {
  beforeAll(() => {
    registerHomepageWinAiI18n();
  });

  afterEach(() => {
    setLocale('it');
  });

  it('localizes market names using the quotes market registry', () => {
    setLocale('it');
    expect(
      resolveWinAiMarketLabel({
        marketId: 2,
        marketKey: 'double_chance',
        marketLabel: 'Double Chance',
      }),
    ).toBe('Doppia Chance');

    setLocale('en');
    expect(
      resolveWinAiMarketLabel({
        marketId: 2,
        marketKey: 'double_chance',
        marketLabel: 'Double Chance',
      }),
    ).toBe('Double Chance');
  });

  it('keeps over and under literal, translates yes/no and appends the total when present', () => {
    setLocale('it');
    expect(resolveWinAiSelectionLabel({ selectionKey: 'over', total: 2.5 })).toMatch(
      /^Over 2[.,]5$/,
    );
    expect(resolveWinAiSelectionBaseLabel('yes')).toBe('Sì');

    setLocale('en');
    expect(resolveWinAiSelectionBaseLabel('no')).toBe('No');
    expect(resolveWinAiSelectionLabel({ selectionKey: 'home', total: null })).toBe('1');
  });
});
