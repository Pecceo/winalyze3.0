jest.mock('@react-native-async-storage/async-storage', () => {
  const mem = new Map<string, string>();
  return {
    __esModule: true,
    default: {
      getItem: jest.fn(async (k: string) => mem.get(k) ?? null),
      setItem: jest.fn(async (k: string, v: string) => void mem.set(k, v)),
      removeItem: jest.fn(async (k: string) => void mem.delete(k)),
    },
  };
});

import { SEARCH } from '../constants';
import { addRecent, clearRecents, loadRecents } from '../lib/recents';

describe('home recents util', () => {
  beforeEach(async () => {
    await clearRecents();
  });

  it('stores only last RECENTS_MAX unique (case-insensitive)', async () => {
    const seeds = ['Milan', 'Inter', 'Juve', 'Roma', 'Napoli', 'Atalanta', 'Lazio', 'Torino', 'Genoa'];
    for (const seed of seeds) {
      await addRecent(seed);
    }
    await addRecent('MILAN'); // duplicate (case-insensitive), moves to top
    const arr = await loadRecents();
    expect(arr[0]).toBe('MILAN');
    expect(arr.length).toBe(SEARCH.RECENTS_MAX);
  });

  it('ignores queries shorter than MIN_CHARS', async () => {
    await addRecent('ab');
    const arr = await loadRecents();
    expect(arr).toEqual([]);
  });

  it('clears correctly', async () => {
    await addRecent('Roma');
    let arr = await loadRecents();
    expect(arr.length).toBe(1);
    await clearRecents();
    arr = await loadRecents();
    expect(arr).toEqual([]);
  });
});
