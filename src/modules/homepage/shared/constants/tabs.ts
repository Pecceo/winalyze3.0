// File: src/modules/homepage/shared/constants/tabs.ts
// Descrizione: Config centralizzata per le tab della homepage (label + icone).
// Responsabilità: Esporre chiavi tab e lista items per TabBar.
// Utilizzo: Importata dagli screen per passare items a TabBar.

import { t, type Locale } from '@/core/i18n';

import type { TabItem } from '../components/TabBar';
import { HOMEPAGE_I18N_NAMESPACE, registerHomepageI18n } from '../i18n/register';

import { HOMEPAGE_UI_TOKENS } from './ui';

export type HomepageTabKey = 'leghe' | 'oggi' | 'duello' | 'account';

/**
 * Costruisce dinamicamente la lista tab usando i18n.
 * Manteniamo anche una costante HOMEPAGE_TABS (locale default) per retrocompatibilità.
 */
export function getHomepageTabs(locale: Locale = 'it'): Array<TabItem<HomepageTabKey>> {
  registerHomepageI18n();
  return [
    {
      key: 'leghe',
      label: t('tabs.leghe', 'Leghe', { ns: HOMEPAGE_I18N_NAMESPACE, lng: locale }),
      activeIcon: HOMEPAGE_UI_TOKENS.icons.tabs.leghe.active,
      inactiveIcon: HOMEPAGE_UI_TOKENS.icons.tabs.leghe.inactive,
    },
    {
      key: 'oggi',
      label: t('tabs.oggi', 'Oggi', { ns: HOMEPAGE_I18N_NAMESPACE, lng: locale }),
      activeIcon: HOMEPAGE_UI_TOKENS.icons.tabs.oggi.active,
      inactiveIcon: HOMEPAGE_UI_TOKENS.icons.tabs.oggi.inactive,
    },
    {
      key: 'duello',
      label: t('tabs.duello', 'Duello', { ns: HOMEPAGE_I18N_NAMESPACE, lng: locale }),
      activeIcon: HOMEPAGE_UI_TOKENS.icons.tabs.duello.active,
      inactiveIcon: HOMEPAGE_UI_TOKENS.icons.tabs.duello.inactive,
    },
    {
      key: 'account',
      label: t('tabs.account', 'Account', { ns: HOMEPAGE_I18N_NAMESPACE, lng: locale }),
      activeIcon: HOMEPAGE_UI_TOKENS.icons.tabs.account.active,
      inactiveIcon: HOMEPAGE_UI_TOKENS.icons.tabs.account.inactive,
    },
  ];
}

// Default (locale IT) per utilizzi esistenti
export const HOMEPAGE_TABS: Array<TabItem<HomepageTabKey>> = getHomepageTabs();
