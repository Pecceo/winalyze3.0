import { fireEvent, render, waitFor } from '@testing-library/react-native';
import React from 'react';

import { logger } from '@/core/logger/logger';

import { AppErrorState } from '../ErrorState';

jest.mock('@/core/logger/logger', () => ({
  logger: {
    debug: jest.fn(),
  },
}));

describe('AppErrorState', () => {
  it('renders default title and triggers retry', () => {
    const onRetry = jest.fn();
    const { getByText } = render(<AppErrorState onRetry={onRetry} />);

    expect(getByText('Qualcosa e andato storto')).toBeTruthy();
    fireEvent.press(getByText('Riprova'));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('renders secondary action and logs debug message', async () => {
    const onSecondaryAction = jest.fn();
    const { getByText } = render(
      <AppErrorState
        title="Error"
        secondaryActionLabel="Help"
        onSecondaryAction={onSecondaryAction}
        debugMessage="boom"
      />,
    );

    fireEvent.press(getByText('Help'));
    expect(onSecondaryAction).toHaveBeenCalledTimes(1);

    await waitFor(() => {
      expect(logger.debug).toHaveBeenCalledWith('ui.error', 'boom');
    });
  });
});
