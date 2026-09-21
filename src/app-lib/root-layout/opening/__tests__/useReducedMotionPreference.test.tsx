import { render } from '@testing-library/react-native';
import React from 'react';
import { AccessibilityInfo, Text } from 'react-native';

import { useReducedMotionPreference } from '../useReducedMotionPreference';

function Probe() {
  const reduced = useReducedMotionPreference();
  return <Text testID="val">{String(reduced)}</Text>;
}

describe('useReducedMotionPreference', () => {
  it('reflects the OS reduce-motion setting', async () => {
    jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(true);
    jest
      .spyOn(AccessibilityInfo, 'addEventListener')
      .mockReturnValue({ remove: () => undefined } as never);

    const { findByText } = render(<Probe />);
    expect(await findByText('true')).toBeTruthy();
  });
});
