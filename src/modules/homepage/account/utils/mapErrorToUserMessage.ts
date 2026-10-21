import { ZodError } from 'zod';

import { COPY } from '../constants';

type ErrorLike = {
  code?: string;
  message?: string;
  name?: string;
  status?: number;
};

function getErrorMessageParts(raw?: unknown) {
  if (!raw) {
    return { code: '', message: '', name: '', status: undefined as number | undefined };
  }

  if (raw instanceof ZodError) {
    return {
      code: raw.issues[0]?.code?.toLowerCase?.() ?? '',
      message: raw.issues
        .map((issue) => issue.message)
        .join(' ')
        .toLowerCase(),
      name: raw.name.toLowerCase(),
      status: undefined,
    };
  }

  if (typeof raw === 'string') {
    return {
      code: '',
      message: raw.toLowerCase(),
      name: '',
      status: undefined as number | undefined,
    };
  }

  const error = raw as ErrorLike;
  return {
    code: (error.code ?? '').toLowerCase(),
    message: (error.message ?? '').toLowerCase(),
    name: (error.name ?? '').toLowerCase(),
    status: error.status,
  };
}

export function mapErrorToUserMessage(raw?: unknown): string {
  const { code, message, name } = getErrorMessageParts(raw);
  if (!message && !code && !name) return COPY.errorSubtitle;
  const m = [code, message, name].filter(Boolean).join(' ');
  if (code === 'delete_account_invalid_response') return COPY.deleteAccountInvalidResponseError;
  if (code === 'delete_account_local_cleanup_failed') return COPY.deleteAccountCleanupError;
  if (code === 'profile_update_zero_rows') return COPY.errorProfileNotUpdated;
  if (
    code === '23505' ||
    (m.includes('username') && (m.includes('duplicate') || m.includes('unique')))
  ) {
    return COPY.errorUsernameTaken;
  }
  if (code === '23503' || (m.includes('country') && m.includes('foreign key'))) {
    return COPY.errorCountryInvalid;
  }
  if (m.includes('elimina') || (m.includes('delete') && m.includes('confirm'))) {
    return COPY.deleteAccountConfirmationError;
  }
  if (
    m.includes('invalid email') ||
    m.includes('email non valida') ||
    m.includes('indirizzo email valido')
  ) {
    return COPY.errorInvalidEmail;
  }
  if (
    code === 'same_password' ||
    m.includes('different from the old password') ||
    m.includes('diversa da quella attuale')
  ) {
    return COPY.errorSamePassword;
  }
  if (
    code === 'weak_password' ||
    m.includes('at least 6 characters') ||
    m.includes('at least 8 characters') ||
    m.includes('too small') ||
    m.includes('password too short')
  ) {
    return COPY.errorInvalidPassword;
  }
  if (code === 'same_email' || m.includes('email unchanged') || m.includes('current email')) {
    return COPY.errorEmailUnchanged;
  }
  if (
    m.includes('error sending') ||
    m.includes('email delivery') ||
    m.includes('smtp') ||
    m.includes('confirmation email')
  ) {
    return COPY.errorEmailDelivery;
  }
  if (m.includes('network') || m.includes('failed to fetch') || m.includes('timeout')) {
    return COPY.errorNetwork;
  }
  if (
    m.includes('unauthorized') ||
    m.includes('forbidden') ||
    m.includes('jwt') ||
    m.includes('token') ||
    m.includes('session')
  ) {
    return COPY.errorSession;
  }
  if (m.includes('rate') || m.includes('too many requests') || m.includes('limit')) {
    return COPY.errorRateLimit;
  }
  return COPY.errorSubtitle;
}
