import {
  advanceLeagueCollapse,
  canRevealLeagueHeader,
  shouldSyncCollapsedState,
} from '@/shared/hooks/leagueScrollPolicy';
import {
  applyLeagueScrollEvent,
  type LeagueScrollEvent,
  type LeagueScrollWorkletState,
} from '@/shared/hooks/useLeagueTabScroll';

function state(progress = 0) {
  const value = <T,>(current: T) => ({ value: current });
  return {
    progress: value(progress),
    reduceMotion: value(false),
    settling: value(false),
    settleTarget: value<number | null>(null),
    settleGeneration: value(0),
    focused: value(true),
    offset: value(0),
    previousOffset: value(0),
    maxOffset: value(0),
    suppressExpansion: value(false),
    allowTopReveal: value<boolean | null>(null),
    interacting: value(false),
    contentHeight: value<number | null>(null),
    viewportHeight: value<number | null>(null),
  } as unknown as LeagueScrollWorkletState;
}

function event(y: number, contentHeight = 1000, viewportHeight = 500): LeagueScrollEvent {
  return {
    contentOffset: { y },
    contentSize: { height: contentHeight },
    layoutMeasurement: { height: viewportHeight },
  };
}

describe('APP-08 Reanimated scroll contract', () => {
  it('preserves down-collapse and scroll-linked reverse progress in the final 96dp', () => {
    const current = state();
    const context = { interacting: true, bottomBounce: false };
    applyLeagueScrollEvent(current, event(150), context);
    expect(current.progress.value).toBe(1);
    applyLeagueScrollEvent(current, event(80), context);
    expect(current.progress.value).toBeCloseTo(80 / 96);
    applyLeagueScrollEvent(current, event(50), context);
    expect(current.progress.value).toBeCloseTo(50 / 96);
    applyLeagueScrollEvent(current, event(0), context);
    expect(current.progress.value).toBe(0);
  });

  it('keeps the short-surface reveal disabled and opens only at the top', () => {
    const current = state(1);
    const context = { interacting: true, bottomBounce: false };
    current.reduceMotion.value = true;
    applyLeagueScrollEvent(current, event(50, 700, 500), context);
    expect(current.allowTopReveal.value).toBe(false);
    expect(current.progress.value).toBe(1);
    applyLeagueScrollEvent(current, event(0, 700, 500), context);
    expect(current.progress.value).toBe(0);
  });

  it('keeps bottom-bounce suppression sticky until a fresh drag', () => {
    const current = state(1);
    const context = { interacting: true, bottomBounce: false };
    applyLeagueScrollEvent(current, event(510), context);
    expect(current.suppressExpansion.value).toBe(true);
    applyLeagueScrollEvent(current, event(80), context);
    expect(current.progress.value).toBe(1);
    context.bottomBounce = false;
    current.suppressExpansion.value = false;
    current.previousOffset.value = 150;
    applyLeagueScrollEvent(current, event(80), context);
    expect(current.progress.value).toBeCloseTo(80 / 96);
  });

  it('does not invalidate a nonexistent settle on every scroll event', () => {
    const current = state();
    current.settleGeneration.value = 4;
    applyLeagueScrollEvent(current, event(120), { interacting: true, bottomBounce: false });
    expect(current.settleGeneration.value).toBe(4);

    current.settling.value = true;
    current.settleTarget.value = 1;
    applyLeagueScrollEvent(current, event(140), { interacting: true, bottomBounce: false });
    expect(current.settleGeneration.value).toBe(5);
    expect(current.settling.value).toBe(false);
    expect(current.settleTarget.value).toBeNull();
  });

  it('ignores a late scroll event from the previous tab after focus moves', () => {
    const sharedProgress = { value: 1 };
    const previousTab = state(1);
    const activeTab = state(1);
    previousTab.progress = sharedProgress as typeof previousTab.progress;
    activeTab.progress = sharedProgress as typeof activeTab.progress;
    previousTab.offset.value = 150;
    previousTab.focused.value = false;
    activeTab.focused.value = true;

    applyLeagueScrollEvent(previousTab, event(0), { interacting: true, bottomBounce: false });

    expect(previousTab.offset.value).toBe(150);
    expect(sharedProgress.value).toBe(1);
    expect(activeTab.focused.value).toBe(true);
  });

  it('invalidates reveal eligibility on real content changes but not header viewport changes', () => {
    const current = state();
    const context = { interacting: true, bottomBounce: false };
    applyLeagueScrollEvent(current, event(150, 1004, 700), context); // compact maxOffset 304
    expect(current.allowTopReveal.value).toBe(true);
    applyLeagueScrollEvent(current, event(80, 1004, 800), context); // header-only viewport delta
    expect(current.allowTopReveal.value).toBe(true);
    applyLeagueScrollEvent(current, event(80, 700, 800), context); // real content reduction
    expect(current.allowTopReveal.value).toBe(false);
  });

  it('keeps eligibility bands separated by the 112dp header geometry change', () => {
    for (const maxOffset of [95, 96, 97, 105, 191, 192, 287, 303]) {
      expect(canRevealLeagueHeader(maxOffset)).toBe(false);
    }
    expect(canRevealLeagueHeader(304)).toBe(true);
  });

  it('retains the established directional collapse thresholds', () => {
    expect(advanceLeagueCollapse(100, 148, 0)).toBe(0.5);
    expect(advanceLeagueCollapse(148, 196, 0.5)).toBe(1);
    expect(advanceLeagueCollapse(196, 148, 1)).toBe(1);
    expect(advanceLeagueCollapse(40, 35, 0.4)).toBe(0.4);
    expect(advanceLeagueCollapse(148, 0, 0.5)).toBe(0);
    expect(advanceLeagueCollapse(148, 2, 1)).toBe(0);
  });

  it('syncs the initial collapsed state when progress already starts above the threshold', () => {
    const initiallyCollapsed = 1 >= 0.65;
    expect(shouldSyncCollapsedState(initiallyCollapsed, null)).toBe(true);
  });

  it('schedules collapsed synchronization only on initial state and threshold crossings', () => {
    const scheduleSync = jest.fn();
    let previous: boolean | null = null;
    for (const progress of [0.7, 0.8, 0.9, 1]) {
      const next = progress >= 0.65;
      if (shouldSyncCollapsedState(next, previous)) scheduleSync(next);
      previous = next;
    }

    expect(scheduleSync).toHaveBeenCalledTimes(1);
    expect(scheduleSync).toHaveBeenCalledWith(true);
    expect(shouldSyncCollapsedState(false, true)).toBe(true);
    expect(shouldSyncCollapsedState(false, false)).toBe(false);
  });

  it('reverses only for eligible long surfaces and ignores small bottom rebounds', () => {
    expect(advanceLeagueCollapse(150, 96, 1, true)).toBe(1);
    expect(advanceLeagueCollapse(96, 50, 1, true)).toBe(50 / 96);
    expect(advanceLeagueCollapse(50, 25, 50 / 96, true)).toBe(25 / 96);
    expect(advanceLeagueCollapse(60, 40, 1, false)).toBe(1);
    expect(advanceLeagueCollapse(304, 286, 1, true)).toBe(1);
    expect(advanceLeagueCollapse(286, 260, 1, true)).toBe(1);
  });
});
