import { fireEvent, render } from '@testing-library/react-native';
import React from 'react';

import { AppEmptyState } from '../EmptyState';

describe('AppEmptyState', () => {
  it('renders title and subtitle', () => {
    const { getByText } = render(
      <AppEmptyState title="No content" subtitle="Try again later" />,
    );

    expect(getByText('No content')).toBeTruthy();
    expect(getByText('Try again later')).toBeTruthy();
  });

  it('fires primary and secondary actions', () => {
    const onAction = jest.fn();
    const onSecondaryAction = jest.fn();
    const { getByText } = render(
      <AppEmptyState
        title="Empty"
        actionLabel="Retry"
        onAction={onAction}
        secondaryActionLabel="Go back"
        onSecondaryAction={onSecondaryAction}
      />,
    );

    fireEvent.press(getByText('Retry'));
    fireEvent.press(getByText('Go back'));

    expect(onAction).toHaveBeenCalledTimes(1);
    expect(onSecondaryAction).toHaveBeenCalledTimes(1);
  });
});
