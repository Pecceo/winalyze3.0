// File: src/modules/homepage/account/services/flags.ts
// Descrizione: Kill-switch e flags per modulo Account.
// Responsabilità: Esporre funzione isAccountEnabled con fallback env.

import { getFlag } from '@/src/core/flags';

export function isAccountEnabled(): boolean {
  const globalKill = Boolean(getFlag<boolean>('feature:kill_switch:global', false as boolean));
  if (globalKill) return false;
  const perFeatureKill = Boolean(getFlag<boolean>('feature:account:kill_switch', false as boolean));
  if (perFeatureKill) return false;
  const enabled = Boolean(getFlag<boolean>('feature:account:enabled', true as boolean));
  return enabled;
}
