import { act, renderHook } from '@testing-library/react-native';
import * as Worklets from 'react-native-worklets';

const mockReactions: Array<{
  prepare: () => boolean;
  react: (next: boolean, previous: boolean | null) => void;
}> = [];

jest.mock('react-native-reanimated', () => {
  const actual = jest.requireActual('react-native-reanimated');
  return {
    ...actual,
    useAnimatedReaction: (prepare: () => boolean, react: (next: boolean, previous: boolean | null) => void) => {
      mockReactions.push({ prepare, react });
    },
  };
});

import { useLeagueHeaderScroll } from '../useLeagueHeaderScroll';

let scheduleSpy: jest.SpyInstance;

beforeEach(() => {
  mockReactions.length = 0;
  scheduleSpy = jest.spyOn(Worklets, 'scheduleOnRN');
});

afterEach(() => {
  scheduleSpy.mockRestore();
});

it('synchronizes the collapsed state on the initial reaction when progress is already 1', async () => {
  const { result } = renderHook(() => useLeagueHeaderScroll());
  expect(result.current.collapsed).toBe(false);

  await act(async () => {
    result.current.progress.value = 1;
    const reaction = mockReactions[0];
    reaction.react(reaction.prepare(), null);
    await Promise.resolve();
  });

  expect(result.current.collapsed).toBe(true);
  expect(scheduleSpy).toHaveBeenCalledTimes(1);
  expect(scheduleSpy).toHaveBeenCalledWith(expect.any(Function), true);
});

it('does not schedule React updates while progress moves within one threshold state', async () => {
  const { result } = renderHook(() => useLeagueHeaderScroll());

  await act(async () => {
    result.current.progress.value = 1;
    const reaction = mockReactions[0];
    let previous: boolean | null = null;
    let next = reaction.prepare();
    reaction.react(next, previous);
    previous = next;

    for (const progress of [0.8, 0.9, 1]) {
      result.current.progress.value = progress;
      next = reaction.prepare();
      reaction.react(next, previous);
      previous = next;
    }
    await Promise.resolve();
  });

  expect(result.current.collapsed).toBe(true);
  expect(scheduleSpy).toHaveBeenCalledTimes(1);
});
