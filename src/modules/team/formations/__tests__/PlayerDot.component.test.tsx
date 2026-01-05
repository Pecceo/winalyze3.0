import { render, fireEvent } from '@testing-library/react-native';
import { router } from 'expo-router';
import React from 'react';

import { PlayerDot } from '../components/PlayerDot';

jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));

describe('PlayerDot', () => {
  test('navigates to player on press', () => {
    const { getByRole } = render(<PlayerDot id={10} name="Test Player" number={9} />);
    const btn = getByRole('button');
    fireEvent.press(btn);
    expect(router.push).toHaveBeenCalledWith('/player/10');
  });
});
