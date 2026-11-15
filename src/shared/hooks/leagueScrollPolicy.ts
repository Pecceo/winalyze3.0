export const COLLAPSE_DISTANCE = 96;
export const TOP_REVEAL_OFFSET = 2;
export const MAX_HEADER_VIEWPORT_DELTA = 112;
export const MIN_REVEAL_SCROLL_RANGE =
  COLLAPSE_DISTANCE + MAX_HEADER_VIEWPORT_DELTA + COLLAPSE_DISTANCE;

export function shouldSyncCollapsedState(next: boolean, previous: boolean | null) {
  'worklet';
  return previous === null || next !== previous;
}

export function canRevealLeagueHeader(maxOffset: number) {
  'worklet';
  return maxOffset >= MIN_REVEAL_SCROLL_RANGE;
}

export function advanceLeagueCollapse(
  previous: number,
  offset: number,
  collapse: number,
  revealEnabled = false,
) {
  'worklet';
  if (offset <= TOP_REVEAL_OFFSET) return 0;
  const delta = offset - previous;
  if (revealEnabled && offset <= COLLAPSE_DISTANCE) {
    return Math.max(0, Math.min(1, offset / COLLAPSE_DISTANCE));
  }
  if (delta < 2) return collapse;
  return Math.max(0, Math.min(1, collapse + delta / COLLAPSE_DISTANCE));
}
