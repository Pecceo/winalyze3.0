const mockStorage = new Map<string, string>();

jest.mock('../storage', () => ({
  SecureAuthStorage: {
    getItem: jest.fn(async (key: string) => mockStorage.get(key) ?? null),
    setItem: jest.fn(async (key: string, value: string) => {
      mockStorage.set(key, value);
    }),
    removeItem: jest.fn(async (key: string) => {
      mockStorage.delete(key);
    }),
  },
}));

jest.mock('expo-local-authentication', () => ({
  authenticateAsync: jest.fn(),
  hasHardwareAsync: jest.fn(),
  isEnrolledAsync: jest.fn(),
}));

import {
  getBiometricPreferences,
  migrateLegacyBiometricPreferences,
  setBiometricEnabled,
  setBiometricPrompted,
} from '../biometrics';

describe('biometric preferences', () => {
  beforeEach(() => {
    mockStorage.clear();
  });

  it('stores preferences per user', async () => {
    await setBiometricEnabled('user-a', true);
    await setBiometricPrompted('user-a', true);

    await expect(getBiometricPreferences('user-a')).resolves.toMatchObject({
      enabled: true,
      prompted: true,
      source: 'scoped',
    });
    await expect(getBiometricPreferences('user-b')).resolves.toMatchObject({
      enabled: false,
      prompted: false,
      source: 'none',
    });
  });

  it('migrates legacy stored preferences into scoped user keys', async () => {
    mockStorage.set('biometric:enabled', '1');
    mockStorage.set('biometric:prompted', '1');

    const legacyPrefs = await getBiometricPreferences('user-a');
    expect(legacyPrefs).toMatchObject({
      enabled: true,
      prompted: true,
      source: 'legacy',
    });

    await migrateLegacyBiometricPreferences('user-a', legacyPrefs);

    await expect(getBiometricPreferences('user-a')).resolves.toMatchObject({
      enabled: true,
      prompted: true,
      source: 'scoped',
    });
    expect(mockStorage.has('biometric:enabled')).toBe(false);
    expect(mockStorage.has('biometric:prompted')).toBe(false);
  });
});
