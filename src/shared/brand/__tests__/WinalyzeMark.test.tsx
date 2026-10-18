import { render } from '@testing-library/react-native';
import React from 'react';
import { Polyline } from 'react-native-svg';

import { BRAND_COLORS, W_STROKE_LENGTH } from '../markGeometry';
import { WinalyzeMark } from '../WinalyzeMark';

describe('WinalyzeMark', () => {
  it('hides the W stroke when draw is 0 and reveals it when draw is 1', () => {
    // react-native-svg's Shape.render() extracts stroke/strokeDashoffset into native-ready
    // values once rendering reaches the host node (an exact-0 strokeDashoffset becomes
    // null there, per extractStroke's `strokeDasharray && strokeDashoffset` check treating
    // 0 as falsy). getByTestId resolves to that host node, so read the authored `Polyline`
    // composite directly to see the real value this component computed.
    const hidden = render(<WinalyzeMark testID="m" draw={0} />);
    const hiddenW = hidden
      .UNSAFE_getAllByType(Polyline)
      .find((node) => node.props.testID === 'm-w');
    expect(hiddenW?.props.strokeDashoffset).toBe(W_STROKE_LENGTH);

    const shown = render(<WinalyzeMark testID="m" draw={1} />);
    const shownW = shown.UNSAFE_getAllByType(Polyline).find((node) => node.props.testID === 'm-w');
    expect(shownW?.props.strokeDashoffset).toBe(0);
  });

  it('fades the arrowhead with the arrow progress', () => {
    const { getByTestId } = render(<WinalyzeMark testID="m" arrow={0} />);
    expect(getByTestId('m-arrow').props.opacity).toBe(0);
  });

  it('uses a single colour and drops the area fill in monochrome', () => {
    // Same host-extraction caveat as above: `stroke` becomes a processColor payload object
    // at the host node, so compare the colour on the authored `Polyline` composite.
    const { UNSAFE_getAllByType, queryByTestId } = render(<WinalyzeMark testID="m" monochrome />);
    const wPolyline = UNSAFE_getAllByType(Polyline).find((node) => node.props.testID === 'm-w');
    expect(wPolyline?.props.stroke).toBe(BRAND_COLORS.chalk);
    expect(queryByTestId('m-area')).toBeNull();
  });
});
