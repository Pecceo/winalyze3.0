// File: src/modules/match/upcoming/analysis/components/ColumnSummary.tsx
// Descrizione: Ring riassuntivo per percentuali/contatori (home/away) con sweep animato.
// Responsabilità: Visualizzare frazione + percentuale, label contestuale e (opzionale) confidenza.
// Utilizzo: Sezione centrale con rings sotto la linea.

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { View } from 'react-native';
import SvgBase, { Circle } from 'react-native-svg';

import { Text, useAppTheme } from '@/core/theme';

const DEFAULT_SIZE = 110;
const DEFAULT_STROKE = 8;
const SWEEP_DURATION = 650;
const ROTATE_NEGATIVE_NINETY = { transform: [{ rotate: '-90deg' }] } as const;

const easeOutCubic = (x: number) => 1 - Math.pow(1 - x, 3);

export function ColumnSummary({
  fraction,
  percentage,
  label,
  color,
  caption,
  animated = true,
}: {
  fraction: string;
  percentage: number;
  label: string;
  color?: string;
  caption?: string;
  animated?: boolean;
}) {
  const theme = useAppTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const size = DEFAULT_SIZE;
  const strokeWidth = DEFAULT_STROKE;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const safePercentage = Number.isFinite(percentage) ? Math.max(0, Math.min(percentage, 100)) : 0;
  const progress = safePercentage / 100;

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
  }, [animated, progress]);

  const strokeDashoffset = circumference * (1 - progress * sweep);

  return (
    <View style={styles.root} accessibilityRole="text" accessibilityLabel={`${label}: ${fraction}`}>
      <View style={styles.ringWrap}>
        <SvgBase width={size} height={size} style={ROTATE_NEGATIVE_NINETY}>
          <Circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke={theme.colors.surfaceAlt}
            strokeWidth={strokeWidth}
            fill="none"
          />
          <Circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke={color ?? theme.colors.success}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={`${circumference} ${circumference}`}
            strokeDashoffset={strokeDashoffset}
            fill="none"
          />
        </SvgBase>
        <View style={styles.valueWrap}>
          <Text style={styles.fraction}>{fraction}</Text>
          <Text style={styles.percent}>{safePercentage}%</Text>
        </View>
      </View>
      <Text style={styles.label} numberOfLines={1}>
        {label}
      </Text>
      {caption ? (
        <Text style={styles.caption} numberOfLines={1}>
          {caption}
        </Text>
      ) : null}
    </View>
  );
}

const createStyles = (theme: ReturnType<typeof useAppTheme>) =>
  ({
    caption: {
      color: theme.colors.textMuted,
      fontFamily: theme.fonts.medium,
      fontSize: theme.fontSizes.xs,
      marginTop: 2,
      textAlign: 'center',
    },
    fraction: {
      color: theme.colors.textPrimary,
      fontFamily: theme.fonts.bold,
      fontSize: theme.fontSizes.xl,
    },
    label: {
      color: theme.colors.textSecondary,
      fontFamily: theme.fonts.semibold,
      fontSize: theme.fontSizes.sm,
      marginTop: theme.spacing.xs,
      textAlign: 'center',
    },
    percent: {
      color: theme.colors.textMuted,
      fontFamily: theme.fonts.medium,
      fontSize: theme.fontSizes.sm,
      marginTop: -1,
    },
    ringWrap: {
      alignItems: 'center',
      height: DEFAULT_SIZE,
      justifyContent: 'center',
      width: DEFAULT_SIZE,
    },
    root: { alignItems: 'center' },
    valueWrap: {
      alignItems: 'center',
      height: '100%',
      justifyContent: 'center',
      position: 'absolute',
      width: '100%',
    },
  }) as const;
