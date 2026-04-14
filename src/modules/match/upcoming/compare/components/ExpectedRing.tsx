// File: src/modules/match/upcoming/compare/components/ExpectedRing.tsx
// Descrizione: Ring chart per visualizzare i valori attesi.
// Responsabilità: Renderizzare un donut con valore centrale e label descrittiva.
// Utilizzo: Sezione valori attesi nel compare pre-match.

import React, { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import SvgBase, { Circle } from 'react-native-svg';

import { Text, useAppTheme } from '@/core/theme';

const DEFAULT_SIZE = 110;
const DEFAULT_STROKE = 8;
const ROTATE_NEGATIVE_NINETY = { transform: [{ rotate: '-90deg' }] } as const;

type Props = {
  value: number;
  maxValue: number;
  label: string;
  color: string;
  trackColor: string;
  size?: number;
  strokeWidth?: number;
  valueFormatter?: (value: number) => string;
  segments?: { value: number; color: string }[];
  showLabel?: boolean;
  labelPosition?: 'top' | 'bottom';
  showValue?: boolean;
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
}: Props) {
  const theme = useAppTheme();
  const styles = StyleSheet.create({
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
      fontFamily: theme.fonts.semibold,
      fontSize: theme.fontSizes.lg,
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
  const strokeDashoffset = circumference * (1 - progress);
  const displayValue = valueFormatter ? valueFormatter(safeValue) : safeValue.toFixed(1);
  const ringWrapStyle = { height: size, width: size } as const;
  const safeSegments = useMemo(() => {
    if (!segments?.length) return null;
    const total = segments.reduce((acc, segment) => acc + Math.max(0, segment.value), 0);
    if (total <= 0) return null;
    const scaledCircumference = circumference * progress;
    let offset = 0;
    return segments.map((segment) => {
      const segValue = Math.max(0, segment.value);
      const length = (segValue / total) * scaledCircumference;
      const dashOffset = -offset;
      offset += length;
      return { color: segment.color, length, dashOffset };
    });
  }, [circumference, progress, segments]);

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
            safeSegments.map((segment, index) => (
              <Circle
                key={`seg-${index}`}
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

// styles created inside component to keep theme typing + lint compatibility
