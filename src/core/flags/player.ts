// File: src/core/flags/player.ts
import { getFlag } from './index';

export function isPlayerStatisticsEnabled(): boolean {
  const globalKill = Boolean(getFlag<boolean>('feature:kill_switch:global', false as boolean));
  if (globalKill) return false;
  const perFeatureKill = Boolean(
    getFlag<boolean>('feature:player_statistics:kill_switch', false as boolean),
  );
  if (perFeatureKill) return false;
  const enabled = Boolean(getFlag<boolean>('feature:player_statistics:enabled', true as boolean));
  return enabled;
}
