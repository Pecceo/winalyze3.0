export const AUTH_CALLBACK_ORIGIN = 'https://winalyze.it' as const;
export function getAuthCallbackOrigin(): string {
  return AUTH_CALLBACK_ORIGIN;
}
export function getAuthCallbackScheme(): string {
  return 'winalyze:';
}

export type AuthCallbackPath = 'auth/confirm' | 'auth/reset-password';

export function getAuthRedirectUrl(path: AuthCallbackPath): string {
  return `${getAuthCallbackOrigin()}/${path}`;
}

export function isOfficialWebsiteUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return (
      !url.username &&
      !url.password &&
      (url.origin === AUTH_CALLBACK_ORIGIN || url.origin === 'https://www.winalyze.it')
    );
  } catch {
    return false;
  }
}
