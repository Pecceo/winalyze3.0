import AsyncStorage from '@react-native-async-storage/async-storage';

import { persistGet, persistSet } from '../utils/persist';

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
});
