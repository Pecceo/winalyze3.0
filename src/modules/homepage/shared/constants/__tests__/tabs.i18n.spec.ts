// File: src/modules/homepage/shared/constants/__tests__/tabs.i18n.spec.ts
// Test rapido i18n per getHomepageTabs.

import { getHomepageTabs } from '../tabs';

describe('getHomepageTabs i18n', () => {
  it('ritorna label in inglese quando locale=en', () => {
    const tabsEn = getHomepageTabs('en');
    const leghe = tabsEn.find((t) => t.key === 'leghe');
    expect(leghe?.label).toBe('Leagues');
  });
  it('ritorna label in italiano di default', () => {
    const tabsIt = getHomepageTabs();
    const oggi = tabsIt.find((t) => t.key === 'oggi');
    expect(oggi?.label).toBe('Oggi');
  });
});
