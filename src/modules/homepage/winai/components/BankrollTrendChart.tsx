/* eslint-disable react-native/no-unused-styles */
import React, { useMemo, useState } from 'react';
import { LayoutChangeEvent, StyleSheet, View } from 'react-native';
import { Defs, Line, LinearGradient, Path, Stop, Svg, Text as SvgText } from 'react-native-svg';

import { Text as AppText, useAppTheme } from '@/core/theme';

import { hw } from '../i18n/register';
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

const CHART_HEIGHT = 250;
const Y_AXIS_WIDTH = 58;
const CHART_TOP = 16;
const CHART_RIGHT = 8;
const CHART_BOTTOM = 30;
const TICK_COUNT = 5;

function toLinePath(points: ChartPoint[]): string {
  if (points.length === 0) return '';
  if (points.length === 1) {
    const point = points[0];
    return `M ${point.x} ${point.y} L ${point.x + 0.01} ${point.y}`;
  }

  return points.map((point, index) => `${index === 0 ? 'M' : 'L'} ${point.x} ${point.y}`).join(' ');
}

function toAreaPath(points: ChartPoint[], bottomY: number): string {
  if (points.length === 0) return '';
  const linePath = toLinePath(points);
  const last = points[points.length - 1];
  return `${linePath} L ${last?.x ?? Y_AXIS_WIDTH} ${bottomY} L ${points[0]?.x ?? Y_AXIS_WIDTH} ${bottomY} Z`;
}

function niceStep(range: number): number {
  if (!Number.isFinite(range) || range <= 0) return 1;

  const roughStep = range / Math.max(1, TICK_COUNT - 1);
  const power = 10 ** Math.floor(Math.log10(roughStep));
  const normalized = roughStep / power;

  if (normalized <= 1) return power;
  if (normalized <= 2) return 2 * power;
  if (normalized <= 5) return 5 * power;
  return 10 * power;
}

function buildAxis(values: number[]): { max: number; min: number; ticks: number[] } {
  const rawMin = values.length > 0 ? Math.min(...values) : 0;
  const rawMax = values.length > 0 ? Math.max(...values) : 100;
  const paddedMin = rawMin === rawMax ? rawMin - 5 : rawMin;
  const paddedMax = rawMin === rawMax ? rawMax + 5 : rawMax;
  const rangePadding = Math.max(2, (paddedMax - paddedMin) * 0.08);
  const step = niceStep(paddedMax - paddedMin + rangePadding * 2);
  const min = Math.floor((paddedMin - rangePadding) / step) * step;
  const max = Math.ceil((paddedMax + rangePadding) / step) * step;
  const ticks: number[] = [];

  for (let value = min; value <= max + step * 0.5; value += step) {
    ticks.push(Number(value.toFixed(6)));
  }

  return {
    max,
    min,
    ticks: ticks.length > 1 ? ticks : [min, max],
  };
}

function buildStepTicks(maxStep: number): number[] {
  if (!Number.isFinite(maxStep) || maxStep <= 0) return [0];

  const step = niceStep(maxStep);
  const ticks: number[] = [];
  for (let value = 0; value < maxStep; value += step) {
    ticks.push(value);
  }

  if (ticks[ticks.length - 1] !== maxStep) ticks.push(maxStep);
  return ticks.length <= 2 && maxStep > 2 ? [0, Math.round(maxStep / 2), maxStep] : ticks;
}

function formatAxisValue(value: number): string {
  return `${formatWinAiCompact(value, Math.abs(value) < 10 ? 1 : 0)}u`;
}

export function BankrollTrendChart({
  accentColor,
  series,
}: BankrollTrendChartProps): React.ReactElement {
  const theme = useAppTheme();
  const [width, setWidth] = useState(0);

  const mapped = useMemo(() => {
    const chartRightX = Math.max(Y_AXIS_WIDTH + 1, width - CHART_RIGHT);
    const chartWidth = Math.max(1, chartRightX - Y_AXIS_WIDTH);
    const chartHeight = CHART_HEIGHT - CHART_TOP - CHART_BOTTOM;
    const values = series.map((point) => point.bankroll);
    const axis = buildAxis(values);
    const range = Math.max(1, axis.max - axis.min);
    const maxStep = Math.max(1, ...series.map((point) => point.step));

    const yForValue = (value: number) => CHART_TOP + ((axis.max - value) / range) * chartHeight;

    const points: ChartPoint[] =
      width <= 0
        ? []
        : series.map((point) => ({
            x: Y_AXIS_WIDTH + (point.step / maxStep) * chartWidth,
            y: yForValue(point.bankroll),
          }));

    const zeroY = axis.min < 0 && axis.max > 0 ? yForValue(0) : null;
    const xTicks = buildStepTicks(maxStep).map((value) => ({
      label: String(value),
      value,
      x: Y_AXIS_WIDTH + (value / maxStep) * chartWidth,
    }));

    return {
      areaPath: toAreaPath(points, CHART_HEIGHT - CHART_BOTTOM),
      chartRightX,
      linePath: toLinePath(points),
      maxStep,
      ticks: axis.ticks.map((value) => ({
        label: formatAxisValue(value),
        value,
        y: yForValue(value),
      })),
      xTicks,
      zeroY,
    };
  }, [series, width]);

  const styles = useMemo(
    () =>
      StyleSheet.create({
        header: {
          flexDirection: 'row',
          justifyContent: 'space-between',
          marginBottom: theme.spacing.sm,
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
      <View style={styles.header}>
        <AppText variant="label">{hw('bankroll.chart.title', 'Progressione bankroll')}</AppText>
        <AppText variant="caption">{hw('bankroll.chart.yAxis', 'Unità')}</AppText>
      </View>

      <Svg height={CHART_HEIGHT} width="100%">
        <Defs>
          <LinearGradient id="winaiTrendFill" x1="0%" x2="0%" y1="0%" y2="100%">
            <Stop offset="0%" stopColor={accentColor} stopOpacity="0.28" />
            <Stop offset="100%" stopColor={accentColor} stopOpacity="0.02" />
          </LinearGradient>
        </Defs>

        {mapped.ticks.map((tick) => (
          <React.Fragment key={`${tick.value}`}>
            <SvgText fill={theme.colors.textMuted} fontSize={11} x={0} y={tick.y + 4}>
              {tick.label}
            </SvgText>
            <Line
              x1={Y_AXIS_WIDTH}
              x2={mapped.chartRightX}
              y1={tick.y}
              y2={tick.y}
              stroke={theme.colors.divider}
              strokeOpacity={0.7}
              strokeWidth={1}
            />
          </React.Fragment>
        ))}

        {mapped.zeroY !== null ? (
          <Line
            x1={Y_AXIS_WIDTH}
            x2={mapped.chartRightX}
            y1={mapped.zeroY}
            y2={mapped.zeroY}
            stroke={theme.colors.warning}
            strokeDasharray="5 6"
            strokeOpacity={0.8}
            strokeWidth={1}
          />
        ) : null}

        {mapped.areaPath ? <Path d={mapped.areaPath} fill="url(#winaiTrendFill)" /> : null}
        {mapped.linePath ? (
          <Path
            d={mapped.linePath}
            fill="none"
            stroke={accentColor}
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={3}
          />
        ) : null}

        {mapped.xTicks.map((tick) => (
          <React.Fragment key={`x-${tick.value}`}>
            <Line
              x1={tick.x}
              x2={tick.x}
              y1={CHART_TOP}
              y2={CHART_HEIGHT - CHART_BOTTOM}
              stroke={theme.colors.divider}
              strokeOpacity={0.28}
              strokeWidth={1}
            />
            <SvgText
              fill={theme.colors.textMuted}
              fontSize={11}
              textAnchor="middle"
              x={tick.x}
              y={CHART_HEIGHT - 9}
            >
              {tick.label}
            </SvgText>
          </React.Fragment>
        ))}
      </Svg>

      <AppText variant="caption" style={{ marginLeft: Y_AXIS_WIDTH, marginTop: theme.spacing.xs }}>
        {hw('bankroll.chart.xAxis', 'Scommesse')}
      </AppText>
    </View>
  );
}
