import { fireEvent, render } from '@testing-library/react-native';
import React from 'react';

import { SuperpowersList } from '../components/SuperpowersList';

jest.mock('../i18n/register', () => ({ psy: (k: string, d?: string) => d ?? k }));

describe('SuperpowersList structure', () => {
  it('renders retry button when in error state and calls onRetry', () => {
    const onRetry = jest.fn();
    const { getByRole } = render(
      <SuperpowersList error onRetry={onRetry} items={[]} />,
    );
    const retryButton = getByRole('button');
    fireEvent.press(retryButton);
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('renders without error with empty items gracefully', () => {
    const { toJSON } = render(
      <SuperpowersList items={[]} />,
    );
    expect(toJSON()).toBeTruthy();
  });
});
