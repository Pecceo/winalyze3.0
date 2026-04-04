// File: src/modules/auth/utils/mapAuthErrorMessage.ts
// Descrizione: Mappa errori auth a messaggi utente.

import { mapAuthError } from '@/core/auth/errors';

import { COPY } from '../constants/copy';

export function mapAuthErrorMessage(err: unknown): string {
  const mapped = mapAuthError(err);
  switch (mapped.code) {
    case 'INVALID_CREDENTIALS':
      return COPY.errorInvalidCredentials;
    case 'EMAIL_NOT_CONFIRMED':
      return COPY.errorEmailNotConfirmed;
    case 'WEAK_PASSWORD':
      return COPY.errorWeakPassword;
    case 'EMAIL_ALREADY_IN_USE':
      return COPY.errorEmailInUse;
    case 'USERNAME_TAKEN':
      return COPY.errorUsernameTaken;
    case 'EMAIL_DELIVERY_FAILED':
      return COPY.errorEmailDelivery;
    case 'INVALID_COUNTRY':
      return COPY.errorInvalidCountrySelection;
    case 'RATE_LIMIT':
      return COPY.errorRateLimit;
    case 'NETWORK_ERROR':
      return COPY.errorNetwork;
    default:
      return COPY.errorUnknown;
  }
}
