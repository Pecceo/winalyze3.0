import { fireEvent, render } from '@testing-library/react-native';
import React from 'react';

import { SECURITY_COPY } from '@/modules/homepage/account/constants/hardeningCopy';

import { AuthLegalDocumentScreen } from '../components/AuthLegalDocumentScreen';

const mockBack = jest.fn();
const mockCanGoBack = jest.fn();
const mockReplace = jest.fn();

jest.mock('expo-router', () => ({
  useRouter: () => ({
    back: mockBack,
    canGoBack: mockCanGoBack,
    replace: mockReplace,
  }),
}));

jest.mock('react-native-webview', () => ({
  WebView: jest.requireActual<typeof import('react-native')>('react-native').View,
}));

jest.mock('../services/publishedLegalDocument', () => ({
  readPublishedLegalDocument: jest.fn().mockResolvedValue(null),
  synchronizePublishedLegalDocument: jest.fn().mockResolvedValue(null),
}));

describe('AuthLegalDocumentScreen navigation', () => {
  beforeEach(() => {
    mockBack.mockReset();
    mockCanGoBack.mockReset();
    mockReplace.mockReset();
  });

  it('labels the bundled copy as unverified after the official page fails to load', () => {
    const { getByTestId, getByText, queryByTestId } = render(
      <AuthLegalDocumentScreen documentKey="privacy" fallbackHref="/auth/register" />,
    );

    fireEvent(getByTestId('auth.legal.web'), 'error');

    expect(queryByTestId('auth.legal.web')).toBeNull();
    expect(getByText(SECURITY_COPY.legalUnverified)).toBeTruthy();
  });

  it('uses the actual navigation history when available', () => {
    mockCanGoBack.mockReturnValue(true);
    const { getByTestId } = render(
      <AuthLegalDocumentScreen documentKey="privacy" fallbackHref="/auth/register" />,
    );

    fireEvent.press(getByTestId('auth.legal.back'));

    expect(mockBack).toHaveBeenCalledTimes(1);
    expect(mockReplace).not.toHaveBeenCalled();
  });

  it.each(['/auth/register', '/homepage/account', '/homepage/home'] as const)(
    'uses %s as deterministic deep-link fallback without history',
    (fallbackHref) => {
      mockCanGoBack.mockReturnValue(false);
      const { getByTestId, unmount } = render(
        <AuthLegalDocumentScreen documentKey="privacy" fallbackHref={fallbackHref} />,
      );

      fireEvent.press(getByTestId('auth.legal.back'));

      expect(mockBack).not.toHaveBeenCalled();
      expect(mockReplace).toHaveBeenCalledWith(fallbackHref);
      unmount();
      mockReplace.mockClear();
    },
  );
});
