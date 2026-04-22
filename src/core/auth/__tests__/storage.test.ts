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

import { SecureAuthStorage } from '../storage';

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
});
