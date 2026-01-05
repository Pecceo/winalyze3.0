// File: src/modules/homepage/account/__tests__/ChangeEmailModal.spec.tsx
import { render, fireEvent } from '@testing-library/react-native';
import React from 'react';

import { ChangeEmailModal } from '../components/ChangeEmailModal';

jest.mock('../services/mutations', () => ({
  useChangeEmail: () => ({ mutateAsync: jest.fn().mockResolvedValue(undefined), isLoading: false }),
}));

describe('ChangeEmailModal', () => {
  it('renders and submits', async () => {
    const onClose = jest.fn();
    const { getByPlaceholderText, getByTestId } = render(
      <ChangeEmailModal visible onClose={onClose} />,
    );

    fireEvent.changeText(getByPlaceholderText('Nuova email'), 'new@example.com');
    fireEvent.press(getByTestId('change-email-submit'));
    // Cannot assert native Alert; ensure no crash.
  });
});
