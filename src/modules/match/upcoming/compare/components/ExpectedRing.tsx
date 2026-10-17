// File: src/modules/match/upcoming/compare/components/ExpectedRing.tsx
// Descrizione: Ring chart per visualizzare i valori attesi.
// Responsabilità: Donut con valore centrale, label descrittiva, segmenti opzionali e
//   sweep animato dell'arco all'ingresso / al cambio valore.
// Utilizzo: Sezione valori attesi nel compare pre-match.

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import SvgBase, { Circle } from 'react-native-svg';

import { Text, useAppTheme } from '@/core/theme';

const DEFAULT_SIZE = 110;
const DEFAULT_STROKE = 8;
const SEGMENT_GAP = 2; // spazio (unità svg) tra segmenti per separarli visivamente
const SWEEP_DURATION = 650;
const ROTATE_NEGATIVE_NINETY = { transform: [{ rotate: '-90deg' }] } as const;

const easeOutCubic = (x: number) => 1 - Math.pow(1 - x, 3);

type Props = {
  value: number;
  maxValue: number;
  label: string;
  color: string;
  trackColor: string;
  size?: number;
  strokeWidth?: number;
  valueFormatter?: (value: number) => string;
  segments?: { key?: string; value: number; color: string }[];
  showLabel?: boolean;
  labelPosition?: 'top' | 'bottom';
  showValue?: boolean;
  caption?: string;
  animated?: boolean;
};

export function ExpectedRing({
  value,
  maxValue,
  label,
  color,
  trackColor,
  size = DEFAULT_SIZE,
  strokeWidth = DEFAULT_STROKE,
  valueFormatter,
  segments,
  showLabel = true,
  labelPosition = 'bottom',
  showValue = true,
  caption,
  animated = true,
}: Props) {
  const theme = useAppTheme();
  const valueFontSize = Math.min(
    theme.fontSizes.xl,
    Math.max(theme.fontSizes.md, Math.round(size * 0.18)),
  );
  const styles = StyleSheet.create({
    caption: {
      color: theme.colors.textMuted,
      fontFamily: theme.fonts.medium,
      fontSize: theme.fontSizes.xs,
      marginTop: 1,
    },
    label: {
      color: theme.colors.textSecondary,
      fontFamily: theme.fonts.medium,
      fontSize: theme.fontSizes.xs,
      marginTop: theme.spacing.xs,
      textAlign: 'center',
    },
    labelTop: {
      color: theme.colors.textSecondary,
      fontFamily: theme.fonts.medium,
      fontSize: theme.fontSizes.xs,
      marginBottom: theme.spacing.xs,
      textAlign: 'center',
    },
    root: { alignItems: 'center' },
    valueText: {
      color: theme.colors.textPrimary,
      fontFamily: theme.fonts.bold,
      fontSize: valueFontSize,
    },
    valueWrap: {
      alignItems: 'center',
      height: '100%',
      justifyContent: 'center',
      position: 'absolute',
      width: '100%',
    },
  });
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const safeMax = Number.isFinite(maxValue) && maxValue > 0 ? maxValue : 1;
  const safeValue = Number.isFinite(value) ? value : 0;
  const progress = Math.max(0, Math.min(safeValue / safeMax, 1));
  const displayValue = valueFormatter ? valueFormatter(safeValue) : safeValue.toFixed(1);
  const ringWrapStyle = { height: size, width: size } as const;

  // Sweep animato (0 -> 1) all'ingresso e a ogni cambio di valore/segmenti.
  const segmentKey = segments?.map((s) => `${s.value}:${s.color}`).join('|') ?? '';
  const [sweep, setSweep] = useState(animated ? 0 : 1);
  const rafRef = useRef<number | null>(null);
  useEffect(() => {
    if (!animated || typeof requestAnimationFrame !== 'function') {
      setSweep(1);
      return;
    }
    let start: number | null = null;
    setSweep(0);
    const step = (timestamp: number) => {
      if (start === null) start = timestamp;
      const linear = Math.min(1, (timestamp - start) / SWEEP_DURATION);
      setSweep(easeOutCubic(linear));
      if (linear < 1) rafRef.current = requestAnimationFrame(step);
    };
    rafRef.current = requestAnimationFrame(step);
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, [animated, progress, segmentKey]);

  const strokeDashoffset = circumference * (1 - progress * sweep);
  const safeSegments = useMemo(() => {
    if (!segments?.length) return null;
    const total = segments.reduce((acc, segment) => acc + Math.max(0, segment.value), 0);
    if (total <= 0) return null;
    const scaledCircumference = circumference * progress * sweep;
    let offset = 0;
    return segments.map((segment) => {
      const segValue = Math.max(0, segment.value);
      const rawLength = (segValue / total) * scaledCircumference;
      const length = Math.max(0, rawLength - SEGMENT_GAP);
      const dashOffset = -offset;
      offset += rawLength;
      return {
        key: segment.key ?? `${segment.color}:${segment.value}`,
        color: segment.color,
        length,
        dashOffset,
      };
    });
  }, [circumference, progress, segments, sweep]);

  return (
    <View
      style={[styles.root, { width: size }]}
      accessibilityRole="text"
      accessibilityLabel={`${label}: ${displayValue}`}
    >
      {showLabel && labelPosition === 'top' ? (
        <Text style={styles.labelTop} numberOfLines={2}>
          {label}
        </Text>
      ) : null}
      <View style={ringWrapStyle}>
        <SvgBase width={size} height={size} style={ROTATE_NEGATIVE_NINETY}>
          <Circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke={trackColor}
            strokeWidth={strokeWidth}
            fill="none"
          />
          {safeSegments ? (
            safeSegments.map((segment) => (
              <Circle
                key={segment.key}
                cx={size / 2}
                cy={size / 2}
                r={radius}
                stroke={segment.color}
                strokeWidth={strokeWidth}
                strokeLinecap="round"
                strokeDasharray={`${segment.length} ${circumference - segment.length}`}
                strokeDashoffset={segment.dashOffset}
                fill="none"
              />
            ))
          ) : (
            <Circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              stroke={color}
              strokeWidth={strokeWidth}
              strokeLinecap="round"
              strokeDasharray={`${circumference} ${circumference}`}
              strokeDashoffset={strokeDashoffset}
              fill="none"
            />
          )}
        </SvgBase>
        {showValue ? (
          <View style={styles.valueWrap}>
            <Text style={styles.valueText}>{displayValue}</Text>
            {caption ? <Text style={styles.caption}>{caption}</Text> : null}
          </View>
        ) : null}
      </View>
      {showLabel && labelPosition === 'bottom' ? (
        <Text style={styles.label} numberOfLines={2}>
          {label}
        </Text>
      ) : null}
    </View>
  );
}
