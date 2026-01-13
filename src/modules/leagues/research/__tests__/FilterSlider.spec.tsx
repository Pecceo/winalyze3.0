import { act, render } from '@testing-library/react-native';

import { FilterSlider } from '../components/FilterSlider';

const mockSliderProps: Array<Record<string, unknown>> = [];

jest.mock('@react-native-community/slider', () => {
  return function MockSlider(props: Record<string, unknown>) {
    mockSliderProps.push(props);
    return null;
  };
});

describe('FilterSlider', () => {
  beforeEach(() => {
    mockSliderProps.length = 0;
  });

  it('snaps and clamps values on drag', () => {
    const onChange = jest.fn();
    const onLiveValueChange = jest.fn();
    const onDragStateChange = jest.fn();

    render(
      <FilterSlider
        min={1}
        max={10}
        value={3}
        onChange={onChange}
        onLiveValueChange={onLiveValueChange}
        onDragStateChange={onDragStateChange}
        colors={{ accent: '#0f0', border: '#333' }}
      />,
    );

    const props = mockSliderProps[0] as {
      onSlidingStart?: () => void;
      onValueChange?: (value: number) => void;
      onSlidingComplete?: (value: number) => void;
    };

    act(() => {
      props.onSlidingStart?.();
      props.onValueChange?.(4.6);
      props.onSlidingComplete?.(9.2);
    });

    expect(onDragStateChange).toHaveBeenCalledWith(true);
    expect(onLiveValueChange).toHaveBeenCalledWith(5);
    expect(onChange).toHaveBeenCalledWith(9);
    expect(onDragStateChange).toHaveBeenLastCalledWith(false);
  });

  it('clamps values below minimum', () => {
    const onChange = jest.fn();
    const onLiveValueChange = jest.fn();

    render(
      <FilterSlider
        min={2}
        max={5}
        value={4}
        onChange={onChange}
        onLiveValueChange={onLiveValueChange}
        colors={{ accent: '#0f0', border: '#333' }}
      />,
    );

    const props = mockSliderProps[0] as {
      onSlidingComplete?: (value: number) => void;
    };

    act(() => {
      props.onSlidingComplete?.(-2);
    });

    expect(onChange).toHaveBeenCalledWith(2);
    expect(onLiveValueChange).toHaveBeenCalledWith(2);
  });
});
