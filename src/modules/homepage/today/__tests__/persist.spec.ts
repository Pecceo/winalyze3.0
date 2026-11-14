import AsyncStorage from '@react-native-async-storage/async-storage';

import { beginPersistGeneration, persistGet, persistSet, writeGuarded } from '../utils/persist';

describe('persist helpers', () => {
  beforeEach(() => {
    (AsyncStorage as typeof AsyncStorage & { __reset?: () => void }).__reset?.();
  });

  test('stores and reads back values', async () => {
    await persistSet('k1', { a: 1 });

    const res = await persistGet<{ a: number }>('k1');
    expect(res?.v).toEqual({ a: 1 });
    expect(typeof res?.ts).toBe('number');
  });

  test('returns null on invalid json', async () => {
    await AsyncStorage.setItem('bad', '{');

    const res = await persistGet('bad');
    expect(res).toBeNull();
  });

  test.each(['abort', 'newer'])('restores the previous value when invalidated during an asynchronous write (%s)', async (reason) => {
    let raw: string | null = JSON.stringify({ v: 'previous', ts: 1 });
    let release!: () => void;
    let started!: () => void;
    const writing = new Promise<void>((resolve) => { started = resolve; });
    let first = true;
    const storage = {
      getItem: async () => raw,
      setItem: async (_key: string, value: string) => {
        if (first) { first = false; started(); await new Promise<void>((resolve) => { release = resolve; }); }
        raw = value;
      },
      removeItem: async () => { raw = null; },
    };
    const key = `race-${reason}`;
    const controller = new AbortController();
    const generation = beginPersistGeneration(key);
    const pending = writeGuarded(storage, key, 'old', { generation, signal: controller.signal });
    await writing;
    if (reason === 'abort') controller.abort();
    else beginPersistGeneration(key);
    release();
    await pending;
    expect(JSON.parse(raw!).v).toBe('previous');
  });

  test('ignores an older response completing after the newer one', async () => {
    let raw: string | null = null;
    const storage = { getItem: async () => raw, setItem: async (_key: string, value: string) => { raw = value; }, removeItem: async () => { raw = null; } };
    const oldGeneration = beginPersistGeneration('reverse');
    const newGeneration = beginPersistGeneration('reverse');
    await writeGuarded(storage, 'reverse', 'new', { generation: newGeneration });
    await writeGuarded(storage, 'reverse', 'old', { generation: oldGeneration });
    expect(JSON.parse(raw!).v).toBe('new');
  });
});
