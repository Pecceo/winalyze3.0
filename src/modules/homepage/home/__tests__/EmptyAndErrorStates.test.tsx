import { fireEvent, render } from '@testing-library/react-native';
import React from 'react';

import { AppEmptyState, AppErrorState } from '@/shared/ui/states';

describe('Home Empty and Error states', () => {
  it('renders EmptyState with defaults', () => {
    const { getByText } = render(
      <AppEmptyState title="Nessun campionato disponibile" />,
    );
    expect(getByText(/No leagues available|Nessun campionato disponibile/i)).toBeTruthy();
  });

  it('renders ErrorView and triggers retry', () => {
    const onRetry = jest.fn();
    const { getByText } = render(
      <AppErrorState title="Errore" onRetry={onRetry} retryLabel="Riprova" />,
    );
    fireEvent.press(getByText(/Retry|Riprova/i));
    expect(onRetry).toHaveBeenCalled();
  });
});
