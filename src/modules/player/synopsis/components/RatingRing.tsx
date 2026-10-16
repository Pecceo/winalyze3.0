// File: src/modules/player/synopsis/components/RatingRing.tsx
// Descrizione: Anello del voto medio (gauge) con valore centrale, colorato in base alla fascia.
// Responsabilità: Render dell'arco proporzionale al voto su scala 0-10, con valore formattato it-IT.
// Utilizzo: Hero della SeasonSummaryCard.

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import SvgBase, { Circle, G } from 'react-native-svg';

import { useAppTheme } from '@/core/theme';

type Props = {
  rating: number | null | undefined;
  color: string;
  size?: number;
  strokeWidth?: number;
  trackColor?: string;
  valueColor?: string;
  isLoading?: boolean;
};

const RATING_MAX = 10;
const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
let RATING_FORMATTER: Intl.NumberFormat | null = null;
try {
  RATING_FORMATTER = new Intl.NumberFormat('it-IT', {
    maximumFractionDigits: 1,
    minimumFractionDigits: 1,
  });
} catch {
  RATING_FORMATTER = null;
}

function formatRating(value: number) {
  return RATING_FORMATTER?.format(value) ?? value.toFixed(1);
}

export function RatingRing({
  rating,
  color,
  size = 92,
  strokeWidth = 9,
  trackColor,
  valueColor,
  isLoading = false,
}: Props) {
  const theme = useAppTheme();
  const hasValue =
    !isLoading && rating !== null && rating !== undefined && Number.isFinite(rating) && rating > 0;
  const pct = hasValue ? clamp((rating as number) / RATING_MAX, 0, 1) : 0;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - pct);

  const styles = StyleSheet.create({
    overlay: {
      ...StyleSheet.absoluteFill,
      alignItems: 'center',
      justifyContent: 'center',
    },
    root: { alignItems: 'center', height: size, justifyContent: 'center', width: size },
    scale: {
      color: theme.colors.textMuted,
      fontFamily: theme.fonts.semibold,
      fontSize: theme.fontSizes.xs,
      marginTop: -2,
    },
    value: {
      color: valueColor ?? theme.colors.textPrimary,
      fontFamily: theme.fonts.bold,
      fontSize: theme.fontSizes['2xl'],
      lineHeight: theme.fontSizes['2xl'] + 2,
    },
  });

  return (
    <View style={styles.root}>
      <SvgBase width={size} height={size}>
        <G rotation={-90} originX={size / 2} originY={size / 2}>
          <Circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke={trackColor ?? theme.colors.glassBorder}
            strokeWidth={strokeWidth}
            fill="none"
          />
          {pct > 0 ? (
            <Circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              stroke={color}
              strokeWidth={strokeWidth}
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
              fill="none"
            />
          ) : null}
        </G>
      </SvgBase>
      <View style={styles.overlay} pointerEvents="none">
        <Text style={styles.value} numberOfLines={1} adjustsFontSizeToFit>
          {isLoading ? '–' : hasValue ? formatRating(rating as number) : 'N/D'}
        </Text>
        {hasValue ? <Text style={styles.scale}>/10</Text> : null}
      </View>
    </View>
  );
}
