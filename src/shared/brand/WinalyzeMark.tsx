// File: src/shared/brand/WinalyzeMark.tsx
// Descrizione: Marchio WinAlyze statico e deterministico (SVG puro, senza Reanimated).
// Responsabilità: rendere il marchio a un dato progresso (draw/area/arrow/pulse) per icona,
//   stato reduce-motion e usi statici.

import React, { useId } from 'react';
import { Circle, ClipPath, Defs, G, Path, Polyline, Rect, Svg } from 'react-native-svg';

import {
  areaClipWidth,
  ARROW_POINTS,
  ARROW_TIP,
  arrowScale,
  AREA_PATH,
  BRAND_COLORS,
  MARK_VIEWBOX,
  pulseOpacity,
  pulseRadius,
  W_POINTS,
  W_STROKE_LENGTH,
  wDashoffset,
} from './markGeometry';

export type WinalyzeMarkProps = {
  size?: number;
  draw?: number;
  area?: number;
  arrow?: number;
  pulse?: number;
  track?: boolean;
  monochrome?: boolean;
  color?: string;
  testID?: string;
};

export function WinalyzeMark({
  size = 96,
  draw = 1,
  area = 1,
  arrow = 1,
  pulse = 0,
  track = false,
  monochrome = false,
  color,
  testID,
}: WinalyzeMarkProps) {
  const clipId = useId();
  const lineColor = color ?? (monochrome ? BRAND_COLORS.chalk : BRAND_COLORS.green);
  const arrowColor = color ?? (monochrome ? BRAND_COLORS.chalk : BRAND_COLORS.mint);
  const showArea = !monochrome && area > 0;
  const tid = (suffix: string) => (testID ? `${testID}-${suffix}` : undefined);
  const testIdProps = (suffix?: string) => {
    const value = suffix ? tid(suffix) : testID;
    return value ? { testID: value } : {};
  };

  return (
    <Svg width={size} height={size} viewBox={`0 0 ${MARK_VIEWBOX} ${MARK_VIEWBOX}`} {...testIdProps()}>
      {showArea ? (
        <Defs>
          <ClipPath id={clipId}>
            <Rect x={0} y={0} width={areaClipWidth(area)} height={MARK_VIEWBOX} />
          </ClipPath>
        </Defs>
      ) : null}
      {track ? (
        <Polyline
          points={W_POINTS}
          fill="none"
          stroke={BRAND_COLORS.chalk}
          strokeOpacity={0.12}
          strokeWidth={13}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ) : null}
      {showArea ? (
        <Path
          {...testIdProps('area')}
          d={AREA_PATH}
          fill={BRAND_COLORS.green}
          fillOpacity={0.1}
          clipPath={`url(#${clipId})`}
        />
      ) : null}
      <Polyline
        {...testIdProps('w')}
        points={W_POINTS}
        fill="none"
        stroke={lineColor}
        strokeWidth={13}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeDasharray={W_STROKE_LENGTH}
        strokeDashoffset={wDashoffset(draw)}
      />
      <G
        testID={tid('arrow') ?? ''}
        opacity={arrow}
        scale={arrowScale(arrow)}
        originX={ARROW_TIP.x}
        originY={ARROW_TIP.y}
      >
        <Polyline
          points={ARROW_POINTS}
          fill="none"
          stroke={arrowColor}
          strokeWidth={12}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </G>
      {pulse > 0 ? (
        <Circle
          {...testIdProps('pulse')}
          cx={ARROW_TIP.x}
          cy={ARROW_TIP.y}
          r={pulseRadius(pulse)}
          fill="none"
          stroke={BRAND_COLORS.mint}
          strokeWidth={4}
          opacity={pulseOpacity(pulse)}
        />
      ) : null}
    </Svg>
  );
}
