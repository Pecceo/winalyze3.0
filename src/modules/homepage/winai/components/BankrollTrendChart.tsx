/* eslint-disable react-native/no-raw-text, react-native/no-unused-styles */
import React, { useMemo, useState } from 'react';
import { LayoutChangeEvent, StyleSheet, View } from 'react-native';
import { Defs, LinearGradient, Path, Stop, Svg } from 'react-native-svg';

import { Text as AppText, useAppTheme } from '@/core/theme';

import { formatWinAiCompact } from '../services/display';
import type { WinAiBankrollPoint } from '../services/schemas';

type BankrollTrendChartProps = {
  accentColor: string;
  series: WinAiBankrollPoint[];
};

type ChartPoint = {
  x: number;
  y: number;
};

const CHART_HEIGHT = 220;
const CHART_PADDING = 18;

function toLinePath(points: ChartPoint[]): string {
  if (points.length === 0) return '';
  if (points.length === 1) {
    const point = points[0];
    return `M ${point.x} ${point.y} L ${point.x + 0.01} ${point.y}`;
  }

  return points.map((point, index) => `${index === 0 ? 'M' : 'L'} ${point.x} ${point.y}`).join(' ');
}

function toAreaPath(points: ChartPoint[], width: number): string {
  if (points.length === 0) return '';
  const linePath = toLinePath(points);
  const last = points[points.length - 1];
  return `${linePath} L ${last?.x ?? width - CHART_PADDING} ${CHART_HEIGHT - CHART_PADDING} L ${points[0]?.x ?? CHART_PADDING} ${CHART_HEIGHT - CHART_PADDING} Z`;
}

export function BankrollTrendChart({
  accentColor,
  series,
}: BankrollTrendChartProps): React.ReactElement {
  const theme = useAppTheme();
  const [width, setWidth] = useState(0);

  const mapped = useMemo(() => {
    if (width <= 0 || series.length === 0) {
      return {
        baselineY: CHART_HEIGHT / 2,
        linePath: '',
        areaPath: '',
        max: 100,
        min: 100,
      };
    }

    const values = series.map((point) => point.bankroll);
    const rawMin = Math.min(...values);
    const rawMax = Math.max(...values);
    const min = rawMin === rawMax ? rawMin - 4 : rawMin;
    const max = rawMin === rawMax ? rawMax + 4 : rawMax;
    const maxStep = Math.max(1, ...series.map((point) => point.step));
    const usableWidth = Math.max(1, width - CHART_PADDING * 2);
    const usableHeight = CHART_HEIGHT - CHART_PADDING * 2;
    const range = Math.max(1, max - min);

    const points: ChartPoint[] = series.map((point) => ({
      x: CHART_PADDING + (point.step / maxStep) * usableWidth,
      y: CHART_PADDING + ((max - point.bankroll) / range) * usableHeight,
    }));

    const baselineY = CHART_PADDING + ((max - 100) / range) * usableHeight;

    return {
      baselineY,
      linePath: toLinePath(points),
      areaPath: toAreaPath(points, width),
      max,
      min,
    };
  }, [series, width]);

  const styles = useMemo(
    () =>
      StyleSheet.create({
        footer: {
          alignItems: 'center',
          flexDirection: 'row',
          justifyContent: 'space-between',
          marginTop: theme.spacing.md,
        },
        shell: {
          backgroundColor: theme.colors.surface,
          borderColor: theme.colors.border,
          borderRadius: theme.borderRadii.xl,
          borderWidth: 1,
          overflow: 'hidden',
          padding: theme.spacing.lg,
        },
      }),
    [theme],
  );

  const handleLayout = (event: LayoutChangeEvent) => {
    setWidth(Math.max(0, Math.round(event.nativeEvent.layout.width) - theme.spacing.lg * 2));
  };

  return (
    <View onLayout={handleLayout} style={styles.shell}>
      <Svg height={CHART_HEIGHT} width="100%">
        <Defs>
          <LinearGradient id="winaiTrendFill" x1="0%" x2="0%" y1="0%" y2="100%">
            <Stop offset="0%" stopColor={accentColor} stopOpacity="0.3" />
            <Stop offset="100%" stopColor={accentColor} stopOpacity="0.02" />
          </LinearGradient>
        </Defs>

        <Path
          d={`M ${CHART_PADDING} ${mapped.baselineY} L ${Math.max(CHART_PADDING, width - CHART_PADDING)} ${mapped.baselineY}`}
          stroke={theme.colors.divider}
          strokeDasharray="4 6"
          strokeWidth={1}
        />

        {mapped.areaPath ? (
          <Path d={mapped.areaPath} fill="url(#winaiTrendFill)" stroke="none" />
        ) : null}
        {mapped.linePath ? (
          <Path d={mapped.linePath} fill="none" stroke={accentColor} strokeWidth={4} />
        ) : null}
      </Svg>

      <View style={styles.footer}>
        <AppText variant="caption">{formatWinAiCompact(mapped.min)}u</AppText>
        <AppText variant="caption">100u</AppText>
        <AppText variant="caption">{formatWinAiCompact(mapped.max)}u</AppText>
      </View>
    </View>
  );
}
