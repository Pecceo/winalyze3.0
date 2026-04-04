import { COPY } from '../constants';

export function mapErrorToUserMessage(raw?: string): string {
  const m = (raw ?? '').toLowerCase();
  if (!m) return COPY.errorSubtitle;
  if (m.includes('elimina') || m.includes('confirm')) {
    return COPY.deleteAccountConfirmationError;
  }
  if (m.includes('network') || m.includes('failed to fetch') || m.includes('timeout')) {
    return COPY.errorNetwork;
  }
  if (
    m.includes('unauthorized') ||
    m.includes('forbidden') ||
    m.includes('jwt') ||
    m.includes('token')
  ) {
    return COPY.errorSession;
  }
  if (m.includes('rate') || m.includes('too many requests') || m.includes('limit')) {
    return COPY.errorRateLimit;
  }
  return COPY.errorSubtitle;
}
