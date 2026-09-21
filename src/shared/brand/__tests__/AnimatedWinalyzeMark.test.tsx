/* eslint-disable @typescript-eslint/no-require-imports */
import { render } from '@testing-library/react-native';
import React from 'react';
import { withDelay, withTiming } from 'react-native-reanimated';
import { Polyline } from 'react-native-svg';

jest.mock('react-native-reanimated', () => {
  const React2 = require('react');
  const passthrough = (Component: unknown) => Component;
  return {
    __esModule: true,
    default: {
      createAnimatedComponent: passthrough,
      View: (props: Record<string, unknown>) =>
        React2.createElement('View', props, (props as { children?: unknown }).children),
    },
    Easing: {
      bezier: () => (t: number) => t,
      out: (fn: unknown) => fn,
      quad: (t: number) => t,
    },
    cancelAnimation: () => undefined,
    useAnimatedProps: (fn: () => unknown) => fn(),
    useSharedValue: (v: number) => ({ value: v }),
    withDelay: jest.fn((_d: number, v: unknown) => v),
    withSequence: (...a: unknown[]) => a[a.length - 1],
    withTiming: jest.fn((v: unknown) => v),
  };
});

import { AnimatedWinalyzeMark } from '../AnimatedWinalyzeMark';

describe('AnimatedWinalyzeMark', () => {
  it('renders the animated svg when playing', () => {
    const { getByTestId } = render(<AnimatedWinalyzeMark play />);
    expect(getByTestId('winalyze-mark-animated')).toBeTruthy();
  });

  it('renders the static final mark under reduce motion', () => {
    // react-native-svg's Shape.render() extracts stroke/strokeDashoffset into native-ready
    // values once rendering reaches the host node (an exact-0 strokeDashoffset becomes
    // null there, per extractStroke's `strokeDasharray && strokeDashoffset` check treating
    // 0 as falsy). getByTestId resolves to that host node, so read the authored `Polyline`
    // composite directly to see the real value this component computed (same pattern as
    // WinalyzeMark.test.tsx).
    const { UNSAFE_getAllByType } = render(<AnimatedWinalyzeMark play reduceMotion />);
    const staticW = UNSAFE_getAllByType(Polyline).find(
      (node) => node.props.testID === 'winalyze-mark-static-w',
    );
    expect(staticW?.props.strokeDashoffset).toBe(0);
  });

  it('configures the draw/area/arrow timing choreography when playing', () => {
    render(<AnimatedWinalyzeMark play />);

    expect(withTiming).toHaveBeenCalledWith(1, expect.objectContaining({ duration: 440 }));
    expect(withDelay).toHaveBeenCalledWith(470, expect.anything());
  });
});
