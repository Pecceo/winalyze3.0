// File: src/core/auth/biometrics.ts
// Descrizione: Helper per gestione biometria e preferenze locali.

import * as LocalAuthentication from 'expo-local-authentication';
import { Platform } from 'react-native';

import { SecureAuthStorage } from './storage';

const LEGACY_ENABLED_KEY = 'biometric:enabled';
const LEGACY_PROMPTED_KEY = 'biometric:prompted';

function enabledKey(userId: string) {
  return `biometric:${userId}:enabled`;
}

function promptedKey(userId: string) {
  return `biometric:${userId}:prompted`;
}

type BiometricPreferences = {
  enabled: boolean;
  prompted: boolean;
  source: 'scoped' | 'legacy' | 'none';
};

type AuthenticateOptions = {
  promptMessage: string;
  cancelLabel?: string;
  fallbackLabel?: string;
};

export async function getBiometricPreferences(
  userId?: string | null,
): Promise<BiometricPreferences> {
  if (!userId) {
    return {
      enabled: false,
      prompted: false,
      source: 'none',
    };
  }

  const [enabledRaw, promptedRaw] = await Promise.all([
    SecureAuthStorage.getItem(enabledKey(userId)),
    SecureAuthStorage.getItem(promptedKey(userId)),
  ]);

  if (enabledRaw !== null || promptedRaw !== null) {
    return {
      enabled: enabledRaw === '1',
      prompted: promptedRaw === '1',
      source: 'scoped',
    };
  }

  const [legacyEnabledRaw, legacyPromptedRaw] = await Promise.all([
    SecureAuthStorage.getItem(LEGACY_ENABLED_KEY),
    SecureAuthStorage.getItem(LEGACY_PROMPTED_KEY),
  ]);

  return {
    enabled: legacyEnabledRaw === '1',
    prompted: legacyPromptedRaw === '1',
    source: legacyEnabledRaw !== null || legacyPromptedRaw !== null ? 'legacy' : 'none',
  };
}

export async function migrateLegacyBiometricPreferences(
  userId: string,
  prefs: Pick<BiometricPreferences, 'enabled' | 'prompted' | 'source'>,
): Promise<void> {
  if (prefs.source !== 'legacy') return;

  if (prefs.enabled) {
    await SecureAuthStorage.setItem(enabledKey(userId), '1');
  }

  if (prefs.prompted) {
    await SecureAuthStorage.setItem(promptedKey(userId), '1');
  }

  await Promise.all([
    SecureAuthStorage.removeItem(LEGACY_ENABLED_KEY),
    SecureAuthStorage.removeItem(LEGACY_PROMPTED_KEY),
  ]);
}

export async function setBiometricEnabled(userId: string, enabled: boolean): Promise<void> {
  if (enabled) {
    await SecureAuthStorage.setItem(enabledKey(userId), '1');
  } else {
    await SecureAuthStorage.removeItem(enabledKey(userId));
  }
}

export async function setBiometricPrompted(userId: string, prompted: boolean): Promise<void> {
  if (prompted) {
    await SecureAuthStorage.setItem(promptedKey(userId), '1');
  } else {
    await SecureAuthStorage.removeItem(promptedKey(userId));
  }
}

export async function isBiometricAvailable(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  try {
    const hasHardware = await LocalAuthentication.hasHardwareAsync();
    if (!hasHardware) return false;
    const isEnrolled = await LocalAuthentication.isEnrolledAsync();
    return isEnrolled;
  } catch {
    return false;
  }
}

export async function authenticateBiometric(options: AuthenticateOptions) {
  if (Platform.OS === 'web') {
    return { success: false, error: 'not_available' } as const;
  }
  return LocalAuthentication.authenticateAsync({
    promptMessage: options.promptMessage,
    cancelLabel: options.cancelLabel,
    fallbackLabel: options.fallbackLabel,
  });
}
