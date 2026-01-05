// File: src/modules/auth/services/redirects.ts
// Descrizione: Helpers per redirect deep link (Expo Go / app build).

import { makeRedirectUri } from 'expo-auth-session';

export function getAuthRedirectUrl(path: string): string {
  const normalized = path.replace(/^\//, '');
  return makeRedirectUri({ path: normalized });
}
