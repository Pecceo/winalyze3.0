// File: src/modules/homepage/account/__tests__/ErrorView.spec.tsx
import { COPY } from '../constants';
import { mapErrorToUserMessage } from '../utils/mapErrorToUserMessage';

describe('mapErrorToUserMessage', () => {
  it('maps network errors to a friendly message', () => {
    expect(mapErrorToUserMessage('Network request failed')).toMatch(/Problema di connessione/i);
  });

  it('shows generic message when no specific mapping', () => {
    expect(mapErrorToUserMessage('Some unknown error')).toBe(COPY.errorSubtitle);
  });
});
