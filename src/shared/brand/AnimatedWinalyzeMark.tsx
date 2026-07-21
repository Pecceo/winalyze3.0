// File: src/shared/brand/AnimatedWinalyzeMark.tsx
// Descrizione: Animatore Reanimated del marchio (Victory Draw): area+linea che si disegnano,
//   freccia con overshoot a molla, impulso di vittoria. Reduce-motion => marchio statico finale.

import React, { useEffect } from 'react';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedProps,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import Svg, { ClipPath, Defs, G, Path, Polyline, Rect } from 'react-native-svg';

import {
  ARROW_POINTS,
  ARROW_TIP,
  AREA_PATH,
  arrowScale,
  BRAND_COLORS,
  MARK_VIEWBOX,
  W_POINTS,
  W_STROKE_LENGTH,
} from './markGeometry';
import { WinalyzeMark } from './WinalyzeMark';

const AnimatedPolyline = Animated.createAnimatedComponent(Polyline);
const AnimatedRect = Animated.createAnimatedComponent(Rect);
const AnimatedG = Animated.createAnimatedComponent(G);

const AREA_CLIP_ID = 'winalyze-area-clip';

export type AnimatedWinalyzeMarkProps = {
  size?: number;
  play: boolean;
  reduceMotion?: boolean;
};

export function AnimatedWinalyzeMark({
  size = 104,
  play,
  reduceMotion = false,
}: AnimatedWinalyzeMarkProps) {
  const draw = useSharedValue(0);
  const area = useSharedValue(0);
  const arrow = useSharedValue(0);
  const arrowScaleV = useSharedValue(arrowScale(0));

  useEffect(() => {
    if (!play || reduceMotion) {
      return;
    }
    const drawEase = Easing.bezier(0.65, 0, 0.35, 1);
    draw.value = withTiming(1, { duration: 440, easing: drawEase });
    area.value = withTiming(1, { duration: 440, easing: drawEase });
    arrow.value = withDelay(470, withTiming(1, { duration: 120 }));
    arrowScaleV.value = withDelay(
      470,
      withTiming(1, { duration: 300, easing: Easing.bezier(0.34, 1.56, 0.64, 1) }),
    );
    return () => {
      cancelAnimation(draw);
      cancelAnimation(area);
      cancelAnimation(arrow);
      cancelAnimation(arrowScaleV);
    };
  }, [area, arrow, arrowScaleV, draw, play, reduceMotion]);

  const wProps = useAnimatedProps(() => ({
    strokeDashoffset: W_STROKE_LENGTH * (1 - draw.value),
  }));
  const areaProps = useAnimatedProps(() => ({ width: area.value * MARK_VIEWBOX }));
  const arrowProps = useAnimatedProps(() => {
    const s = arrowScaleV.value;
    return {
      opacity: arrow.value,
      matrix: [s, 0, 0, s, ARROW_TIP.x * (1 - s), ARROW_TIP.y * (1 - s)],
    };
  });

  if (reduceMotion) {
    return <WinalyzeMark size={size} testID="winalyze-mark-static" track />;
  }

  return (
    <Svg
      testID="winalyze-mark-animated"
      width={size}
      height={size}
      viewBox={`0 0 ${MARK_VIEWBOX} ${MARK_VIEWBOX}`}
    >
      <Defs>
        <ClipPath id={AREA_CLIP_ID}>
          <AnimatedRect x={0} y={0} height={MARK_VIEWBOX} animatedProps={areaProps} />
        </ClipPath>
      </Defs>
      <Polyline
        points={W_POINTS}
        fill="none"
        stroke={BRAND_COLORS.chalk}
        strokeOpacity={0.12}
        strokeWidth={13}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Path
        d={AREA_PATH}
        fill={BRAND_COLORS.green}
        fillOpacity={0.1}
        clipPath={`url(#${AREA_CLIP_ID})`}
      />
      <AnimatedPolyline
        points={W_POINTS}
        fill="none"
        stroke={BRAND_COLORS.green}
        strokeWidth={13}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeDasharray={W_STROKE_LENGTH}
        animatedProps={wProps}
      />
      <AnimatedG animatedProps={arrowProps}>
        <Polyline
          points={ARROW_POINTS}
          fill="none"
          stroke={BRAND_COLORS.mint}
          strokeWidth={12}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </AnimatedG>
    </Svg>
  );
}
