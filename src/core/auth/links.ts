export const AUTH_CALLBACK_ORIGIN = 'https://winalyze.it' as const;

export type AuthCallbackPath = 'auth/confirm' | 'auth/reset-password';

export function getAuthRedirectUrl(path: AuthCallbackPath): string {
  return `${AUTH_CALLBACK_ORIGIN}/${path}`;
}
