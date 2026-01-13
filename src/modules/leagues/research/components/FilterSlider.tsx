import Slider from '@react-native-community/slider';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';

type FilterSliderProps = {
  min: number;
  max: number;
  value: number;
  onChange: (value: number) => void;
  onLiveValueChange?: (value: number) => void;
  onDragStateChange?: (dragging: boolean) => void;
  colors: { accent: string; border: string };
  style?: StyleProp<ViewStyle>;
};

export function FilterSlider({
  min,
  max,
  value,
  onChange,
  onLiveValueChange,
  onDragStateChange,
  colors,
  style,
}: FilterSliderProps) {
  const [internalValue, setInternalValue] = useState(value);
  const isDraggingRef = useRef(false);

  const clampValue = useCallback((next: number) => Math.min(max, Math.max(min, next)), [max, min]);

  useEffect(() => {
    if (isDraggingRef.current) return;
    setInternalValue(value);
  }, [value]);

  return (
    <Slider
      style={style}
      minimumValue={min}
      maximumValue={max}
      value={internalValue}
      minimumTrackTintColor={colors.accent}
      maximumTrackTintColor={colors.border}
      thumbTintColor={colors.accent}
      onSlidingStart={() => {
        isDraggingRef.current = true;
        onDragStateChange?.(true);
      }}
      onValueChange={(next) => {
        setInternalValue(next);
        onLiveValueChange?.(clampValue(Math.round(next)));
      }}
      onSlidingComplete={(next) => {
        const snapped = clampValue(Math.round(next));
        isDraggingRef.current = false;
        setInternalValue(snapped);
        onLiveValueChange?.(snapped);
        onDragStateChange?.(false);
        if (snapped !== value) onChange(snapped);
      }}
    />
  );
}
