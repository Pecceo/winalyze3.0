// File: src/modules/auth/services/authCallback.ts
// Descrizione: Scambio PKCE per callback Auth verificate.

import { exchangeAuthCallbackSession, type AuthCallbackFlow } from '@/core/auth/authCallback';

export type { AuthCallbackFlow } from '@/core/auth/authCallback';

export async function exchangeAuthCallbackCode(code: string, expectedFlow: AuthCallbackFlow) {
  await exchangeAuthCallbackSession(code, expectedFlow);
}
