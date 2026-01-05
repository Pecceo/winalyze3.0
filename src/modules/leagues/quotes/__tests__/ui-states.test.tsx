// File: src/modules/leagues/quotes/__tests__/ui-states.test.tsx
// Descrizione: Test componenti UI di stato (Loading/Empty/Error).
// Note: Verifica testID, callback azione, retry.
import { fireEvent, render } from '@testing-library/react-native';
import React from 'react';

import { AppEmptyState, AppErrorState } from '@/shared/ui/states';

import { LoadingState } from '../components/LoadingState';

describe('UI States', () => {
  it('renders LoadingState with default testID', () => {
    const { getByTestId } = render(<LoadingState />);
    expect(getByTestId('loading-state')).toBeTruthy();
  });

  it('renders EmptyState and triggers action', () => {
    const onAction = jest.fn();
    const { getByRole } = render(
      <AppEmptyState title="Title" actionLabel="Retry" onAction={onAction} />,
    );
    fireEvent.press(getByRole('button'));
    expect(onAction).toHaveBeenCalled();
  });

  it('renders ErrorView and triggers retry', () => {
    const onRetry = jest.fn();
    const { getByText } = render(
      <AppErrorState title="Boom" onRetry={onRetry} retryLabel="Riprova" />,
    );
    fireEvent.press(getByText('Riprova'));
    expect(onRetry).toHaveBeenCalled();
  });
});
