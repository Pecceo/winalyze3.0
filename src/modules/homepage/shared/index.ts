// File: src/modules/homepage/shared/index.ts
// Descrizione: Barrel file per i componenti e le costanti condivise della homepage.
// Responsabilità: Esporre API pubblica del sotto-modulo shared della homepage.
// Utilizzo: import { TabBar, HOMEPAGE_UI_TOKENS } from '@/modules/homepage/shared';

export { TabBar } from './components/TabBar';
export type { TabItem } from './components/TabBar';
export { HomeTabBar } from './components/HomeTabBar';
export { AppBackground } from './components/AppBackground';
export { HOMEPAGE_UI_TOKENS } from './constants/ui';
export { HOMEPAGE_TABS, getHomepageTabs } from './constants/tabs';
export type { HomepageTabKey } from './constants/tabs';
export { useTabNavigation } from './hooks/useTabNavigation';
export * from './queryContract';
