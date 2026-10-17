import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { useAppTheme } from '@/core/theme';

import { ts } from '../i18n/register';
import type { ShotCoordinate, ShotHeatmapMode } from '../services/schemas';
import { withAlpha } from '../utils/color';

type Count = {
  center?: number;
  inside?: number;
  left?: number;
  outside?: number;
  right?: number;
  total: number;
};

function percentWidth(value: number): `${number}%` {
  return `${Math.max(0, Math.min(100, value))}%`;
}

function calculateOrigins(shots: ShotCoordinate[]): Count {
  return shots.reduce<Count>(
    (counts, shot) => {
      const lateral = Number(shot.playercoordinates_y);
      if (!Number.isFinite(lateral)) return counts;
      const normalized = Math.max(0, Math.min(100, lateral));
      if (normalized < 100 / 3) counts.left = (counts.left ?? 0) + 1;
      else if (normalized < 200 / 3) counts.center = (counts.center ?? 0) + 1;
      else counts.right = (counts.right ?? 0) + 1;
      counts.total += 1;
      return counts;
    },
    { left: 0, center: 0, right: 0, total: 0 },
  );
}

function calculateAreas(shots: ShotCoordinate[]): Count {
  return shots.reduce<Count>(
    (counts, shot) => {
      const x = Number(shot.playercoordinates_x);
      const y = Number(shot.playercoordinates_y);
      if (!Number.isFinite(x) || !Number.isFinite(y)) return counts;
      if (x <= 16.5 && y >= 30 && y <= 70) counts.inside = (counts.inside ?? 0) + 1;
      else counts.outside = (counts.outside ?? 0) + 1;
      counts.total += 1;
      return counts;
    },
    { inside: 0, outside: 0, total: 0 },
  );
}

export function ShotSummary({ mode, shots }: { mode: ShotHeatmapMode; shots: ShotCoordinate[] }) {
  const theme = useAppTheme();
  const origins = useMemo(() => calculateOrigins(shots), [shots]);
  const areas = useMemo(() => calculateAreas(shots), [shots]);
  const accent = mode === 'against' ? theme.colors.danger : theme.colors.accent;
  const secondaryFill = withAlpha(theme.colors.textPrimary, theme.mode === 'dark' ? 0.28 : 0.22);
  const originRows = [
    { key: 'left', label: ts('heatmap.origins.left', 'Sinistra'), count: origins.left ?? 0 },
    { key: 'center', label: ts('heatmap.origins.center', 'Centro'), count: origins.center ?? 0 },
    { key: 'right', label: ts('heatmap.origins.right', 'Destra'), count: origins.right ?? 0 },
  ].map((row) => ({
    ...row,
    percent: origins.total ? Math.round((row.count / origins.total) * 100) : 0,
  }));
  const insidePercent = areas.total ? Math.round(((areas.inside ?? 0) / areas.total) * 100) : 0;
  const outsidePercent = areas.total ? Math.round(((areas.outside ?? 0) / areas.total) * 100) : 0;
  const styles = StyleSheet.create({
    area: {
      borderTopColor: theme.colors.border,
      borderTopWidth: StyleSheet.hairlineWidth,
      paddingTop: theme.spacing.md,
    },
    areaLabels: {
      alignItems: 'flex-start',
      flexDirection: 'row',
      justifyContent: 'space-between',
      marginBottom: theme.spacing.sm,
    },
    areaLeft: { flex: 1, minWidth: 0 },
    areaRight: { alignItems: 'flex-end', flex: 1, minWidth: 0 },
    fill: { backgroundColor: accent, borderRadius: theme.borderRadii.pill, height: '100%' },
    grid: { flexDirection: 'row', gap: theme.spacing.sm },
    header: {
      alignItems: 'flex-end',
      flexDirection: 'row',
      gap: theme.spacing.xs,
      justifyContent: 'space-between',
    },
    item: { flex: 1, minWidth: 0 },
    label: {
      color: theme.colors.textSecondary,
      flexShrink: 1,
      fontFamily: theme.fonts.semibold,
      fontSize: theme.fontSizes.xs,
      letterSpacing: 0.4,
      textTransform: 'uppercase',
    },
    secondaryFill: {
      backgroundColor: secondaryFill,
      borderRadius: theme.borderRadii.pill,
      height: '100%',
    },
    split: {
      backgroundColor: theme.colors.border,
      borderRadius: theme.borderRadii.pill,
      flexDirection: 'row',
      height: 7,
      overflow: 'hidden',
    },
    track: {
      backgroundColor: withAlpha(accent, 0.18),
      borderRadius: theme.borderRadii.pill,
      height: 5,
      marginTop: theme.spacing.xs,
      overflow: 'hidden',
    },
    value: {
      color: theme.colors.textPrimary,
      fontFamily: theme.fonts.semibold,
      fontSize: theme.fontSizes.lg,
    },
    wrap: {
      alignSelf: 'stretch',
      borderBottomColor: theme.colors.border,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderTopColor: theme.colors.border,
      borderTopWidth: StyleSheet.hairlineWidth,
      gap: theme.spacing.md,
      marginTop: theme.spacing.lg,
      paddingVertical: theme.spacing.md,
    },
  });

  return (
    <View style={styles.wrap}>
      <View style={styles.grid}>
        {originRows.map((row) => (
          <View
            key={row.key}
            accessibilityLabel={`${row.label}: ${row.percent}%`}
            style={styles.item}
          >
            <View style={styles.header}>
              <Text numberOfLines={1} style={styles.label}>
                {row.label}
              </Text>
              <Text numberOfLines={1} style={styles.value}>{`${row.percent}%`}</Text>
            </View>
            <View style={styles.track}>
              <View style={[styles.fill, { width: percentWidth(row.percent) }]} />
            </View>
          </View>
        ))}
      </View>
      <View style={styles.area}>
        <View style={styles.areaLabels}>
          <AreaLabel
            align="left"
            label={ts('heatmap.area.inside', 'Dentro area')}
            percent={insidePercent}
            styles={styles}
          />
          <AreaLabel
            align="right"
            label={ts('heatmap.area.outside', 'Fuori area')}
            percent={outsidePercent}
            styles={styles}
          />
        </View>
        <View style={styles.split}>
          <View style={[styles.fill, { width: percentWidth(insidePercent) }]} />
          <View style={[styles.secondaryFill, { width: percentWidth(outsidePercent) }]} />
        </View>
      </View>
    </View>
  );
}

function AreaLabel({
  align,
  label,
  percent,
  styles,
}: {
  align: 'left' | 'right';
  label: string;
  percent: number;
  styles: ReturnType<typeof StyleSheet.create>;
}) {
  return (
    <View
      accessibilityLabel={`${label}: ${percent}%`}
      style={align === 'left' ? styles.areaLeft : styles.areaRight}
    >
      <Text numberOfLines={1} style={styles.label}>
        {label}
      </Text>
      <Text numberOfLines={1} style={styles.value}>{`${percent}%`}</Text>
    </View>
  );
}
