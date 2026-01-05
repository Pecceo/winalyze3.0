// File: src/core/auth/biometrics.ts
// Descrizione: Helper per gestione biometria e preferenze locali.

import * as LocalAuthentication from 'expo-local-authentication';
import { Platform } from 'react-native';

import { SecureAuthStorage } from './storage';

const ENABLED_KEY = 'biometric:enabled';
const PROMPTED_KEY = 'biometric:prompted';

type BiometricPreferences = {
  enabled: boolean;
  prompted: boolean;
};

type AuthenticateOptions = {
  promptMessage: string;
  cancelLabel?: string;
  fallbackLabel?: string;
};

export async function getBiometricPreferences(): Promise<BiometricPreferences> {
  const [enabledRaw, promptedRaw] = await Promise.all([
    SecureAuthStorage.getItem(ENABLED_KEY),
    SecureAuthStorage.getItem(PROMPTED_KEY),
  ]);
  return {
    enabled: enabledRaw === '1',
    prompted: promptedRaw === '1',
  };
}

export async function setBiometricEnabled(enabled: boolean): Promise<void> {
  if (enabled) {
    await SecureAuthStorage.setItem(ENABLED_KEY, '1');
  } else {
    await SecureAuthStorage.removeItem(ENABLED_KEY);
  }
}

export async function setBiometricPrompted(prompted: boolean): Promise<void> {
  if (prompted) {
    await SecureAuthStorage.setItem(PROMPTED_KEY, '1');
  } else {
    await SecureAuthStorage.removeItem(PROMPTED_KEY);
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
