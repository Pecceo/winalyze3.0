import { normalizeMatchStatus } from '@/shared/utils/matchStatus';

// Stati considerati "in corso" (il feed usa quasi solo NS/FT, ma gestiamo il live).
const LIVE_STATUSES = new Set(['LIVE', 'INPLAY', '1H', '2H', 'HT', 'ET', 'BT', 'PEN_LIVE']);

export function isLiveStatus(status: unknown): boolean {
  return LIVE_STATUSES.has(normalizeMatchStatus(status));
}
