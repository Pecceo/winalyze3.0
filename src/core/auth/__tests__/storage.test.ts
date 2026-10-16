const mockGetItemAsync = jest.fn();
const mockSetItemAsync = jest.fn();
const mockDeleteItemAsync = jest.fn();

jest.mock('expo-secure-store', () => ({
  AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY: 'AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY',
  deleteItemAsync: (...args: unknown[]) => mockDeleteItemAsync(...args),
  getItemAsync: (...args: unknown[]) => mockGetItemAsync(...args),
  setItemAsync: (...args: unknown[]) => mockSetItemAsync(...args),
}));

jest.mock('@/core/logger/logger', () => ({
  logger: {
    error: jest.fn(),
    info: jest.fn(),
    warn: jest.fn(),
  },
}));

import { purgeAuthStorageKeys, SecureAuthStorage } from '../storage';

describe('SecureAuthStorage', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockGetItemAsync.mockResolvedValue(null);
    mockSetItemAsync.mockResolvedValue(undefined);
    mockDeleteItemAsync.mockResolvedValue(undefined);
  });

  it('uses SecureStore-compatible keys for Supabase auth tokens', async () => {
    await SecureAuthStorage.getItem('sb-qxzlnjjzvljtdyewyjhb-auth-token');

    expect(mockGetItemAsync).toHaveBeenCalledWith(
      'winalyze.auth.sb-qxzlnjjzvljtdyewyjhb-auth-token',
    );
  });

  it('sanitizes unsupported key characters before reaching SecureStore', async () => {
    await SecureAuthStorage.removeItem('bad:key/with spaces');

    expect(mockDeleteItemAsync).toHaveBeenCalledWith('winalyze.auth.bad_key_with_spaces');
  });

  it('keeps SecureStore accessibility options when writing', async () => {
    await SecureAuthStorage.setItem('session', 'value');

    expect(mockSetItemAsync).toHaveBeenCalledWith('winalyze.auth.session', 'value', {
      keychainAccessible: 'AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY',
    });
  });

  it('chunks large values before writing them to SecureStore', async () => {
    const largeValue = 'x'.repeat(4000);

    await SecureAuthStorage.setItem('session', largeValue);

    const valueWrites = mockSetItemAsync.mock.calls.filter(
      ([key]) => typeof key === 'string' && key.includes('.chunk.'),
    );
    expect(valueWrites.length).toBeGreaterThan(1);
    expect(valueWrites.every(([, value]) => String(value).length <= 1800)).toBe(true);
    expect(mockSetItemAsync).toHaveBeenCalledWith(
      'winalyze.auth.session.chunks',
      JSON.stringify({ version: 1, count: valueWrites.length }),
      { keychainAccessible: 'AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY' },
    );
    expect(mockSetItemAsync).not.toHaveBeenCalledWith(
      'winalyze.auth.session',
      largeValue,
      expect.anything(),
    );
  });

  it('reassembles chunked values when reading', async () => {
    mockGetItemAsync.mockImplementation(async (key: string) => {
      if (key === 'winalyze.auth.session.chunks') return JSON.stringify({ version: 1, count: 3 });
      if (key === 'winalyze.auth.session.chunk.0') return 'aa';
      if (key === 'winalyze.auth.session.chunk.1') return 'bb';
      if (key === 'winalyze.auth.session.chunk.2') return 'cc';
      return null;
    });

    await expect(SecureAuthStorage.getItem('session')).resolves.toBe('aabbcc');
  });

  it('surfaces SecureStore deletion failures to the caller', async () => {
    mockDeleteItemAsync.mockRejectedValueOnce(new Error('secure-store-delete-failed'));

    await expect(SecureAuthStorage.removeItem('session')).rejects.toThrow(
      'secure-store-delete-failed',
    );
  });

  it('exhaustively purges and verifies configured auth storage keys', async () => {
    await expect(purgeAuthStorageKeys(['sb-project-auth-token'])).resolves.toBeUndefined();

    expect(mockDeleteItemAsync).toHaveBeenCalledWith('winalyze.auth.sb-project-auth-token');
    expect(mockDeleteItemAsync).toHaveBeenCalledWith('winalyze.auth.sb-project-auth-token.chunks');
    expect(mockDeleteItemAsync).toHaveBeenCalledWith('winalyze.auth.sb-project-auth-token.chunk.0');
  });

  it('fails purge verification while any reusable value remains', async () => {
    mockGetItemAsync.mockImplementation(async (key: string) =>
      key === 'winalyze.auth.sb-project-auth-token' ? 'persisted-session' : null,
    );

    await expect(purgeAuthStorageKeys(['sb-project-auth-token'])).rejects.toThrow(
      'auth:local_session_purge_failed',
    );
  });

  it('attempts every configured purge before reporting a verification failure', async () => {
    mockGetItemAsync.mockImplementation(async (key: string) => {
      if (key === 'winalyze.auth.sb-first-auth-token') {
        throw new Error('secure-store-read-failed');
      }
      return null;
    });

    await expect(
      purgeAuthStorageKeys(['sb-first-auth-token', 'sb-second-auth-token']),
    ).rejects.toThrow('auth:local_session_purge_failed');

    expect(mockDeleteItemAsync).toHaveBeenCalledWith('winalyze.auth.sb-second-auth-token');
    expect(mockGetItemAsync).toHaveBeenCalledWith('winalyze.auth.sb-second-auth-token');
  });
});
