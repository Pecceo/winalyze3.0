// File: src/modules/player/synopsis/components/PositionRatingsField.tsx
// Descrizione: Card che rappresenta il campo da calcio con i marker per posizioni giocate, media voto e conteggio match.
// Responsabilità: Render del campo, calcolo highlight posizione più giocata, legenda.
// Utilizzo: Componente della screen PlayerSynopsisTabScreen.

import React, { useMemo } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';

import { t } from '@/core/i18n';
import { useAppTheme } from '@/core/theme';

import { psy } from '../i18n/register';
import { getRatingColor, type RatingPalette } from '../utils/field';

export type PositionAverages = Record<
  string,
  { avg: number; count: number; row: number; col: number; colCount: number }
>;

type Marker = {
  key: string;
  x: number;
  y: number;
  avg: number;
  count: number;
  bg: string;
  row: number;
  col: number;
  colCount: number;
};

export function PositionRatingsField({
  positions,
  error,
  onRetry,
}: {
  positions: Record<
    string,
    { avg: number; count: number; row: number; col: number; colCount: number }
  >;
  error?: boolean;
  onRetry?: () => void;
}) {
  const theme = useAppTheme();
  const ratingPalette = useMemo<RatingPalette>(
    () => ({
      muted: theme.colors.textMuted,
      success: theme.colors.success,
      warning: theme.colors.warning,
      info: theme.colors.info,
      orange: theme.colors.tierBronze,
      danger: theme.colors.danger,
    }),
    [theme],
  );
  const markers = useMemo(() => buildMarkers(positions, ratingPalette), [positions, ratingPalette]);
  const positionsCount = Object.keys(positions).length;
  const markerSize = Math.round(theme.spacing['3xl']);
  const borderWidth = StyleSheet.hairlineWidth;
  const lineOpacity = 0.35;
  const styles = StyleSheet.create({
    attackLabel: {
      color: theme.colors.textSecondary,
      fontSize: theme.fontSizes.xs,
      letterSpacing: 1.2,
      marginBottom: theme.spacing.sm,
      textAlign: 'center',
    },
    centerCircle: {
      borderColor: theme.colors.white,
      borderRadius: 40,
      borderWidth: 2,
      height: 80,
      left: '50%',
      marginLeft: -40,
      marginTop: -40,
      opacity: lineOpacity,
      position: 'absolute',
      top: '50%',
      width: 80,
    },
    defenseLabel: {
      color: theme.colors.textSecondary,
      fontSize: theme.fontSizes.xs,
      letterSpacing: 1.2,
      marginTop: theme.spacing.sm,
      textAlign: 'center',
    },
    field: {
      backgroundColor: theme.colors.surfaceAlt,
      borderRadius: theme.radius.md,
      height: Math.max(200, Math.round(theme.spacing['8xl'])),
      overflow: 'hidden',
      position: 'relative',
    },
    footer: {
      color: theme.colors.textSecondary,
      fontSize: theme.fontSizes.xs,
      marginTop: theme.spacing.sm,
      textAlign: 'center',
    },
    footerError: { color: theme.colors.danger, fontSize: theme.fontSizes.xs },
    footerRetry: {
      color: theme.colors.textPrimary,
      fontSize: theme.fontSizes.xs,
      fontWeight: '600',
      textDecorationLine: 'underline',
    },
    footerRow: {
      alignItems: 'center',
      flexDirection: 'row',
      gap: theme.spacing.sm,
      justifyContent: 'center',
      marginTop: theme.spacing.sm,
    },
    leftBox: {
      borderBottomLeftRadius: theme.radius.md,
      borderLeftWidth: 0,
      borderTopLeftRadius: theme.radius.md,
      left: 0,
    },
    marker: {
      alignItems: 'center',
      borderRadius: markerSize / 2,
      height: markerSize,
      justifyContent: 'center',
      position: 'absolute',
      width: markerSize,
    },
    markerText: { color: theme.colors.white, fontSize: theme.fontSizes.xs, fontWeight: '700' },
    midLine: {
      backgroundColor: theme.colors.white,
      bottom: 0,
      left: '50%',
      opacity: lineOpacity,
      position: 'absolute',
      top: 0,
      width: 2,
    },
    penaltyBox: {
      borderColor: theme.colors.white,
      borderWidth: 2,
      bottom: '25%',
      opacity: lineOpacity,
      position: 'absolute',
      top: '25%',
      width: 60,
    },
    pitch: {
      borderColor: theme.colors.white,
      borderRadius: theme.radius.md,
      borderWidth: 2,
      bottom: 0,
      left: 0,
      opacity: lineOpacity,
      position: 'absolute',
      right: 0,
      top: 0,
    },
    rightBox: {
      borderBottomRightRadius: theme.radius.md,
      borderRightWidth: 0,
      borderTopRightRadius: theme.radius.md,
      right: 0,
    },
    wrapper: {
      backgroundColor: theme.colors.transparent,
      borderColor: theme.colors.border,
      borderRadius: theme.radius.md,
      borderWidth,
      marginBottom: theme.spacing.xl,
      padding: theme.spacing.lg,
    },
  });

  return (
    <Animated.View style={styles.wrapper} entering={FadeIn.duration(180)}>
      <Text style={styles.attackLabel}>{psy('positions.attack', 'ATTACCO')}</Text>
      <Animated.View testID="field-grid" style={styles.field} entering={FadeInDown.duration(220)}>
        {/* Pitch background */}
        <View style={styles.pitch}>
          {/* Mid line */}
          <View style={styles.midLine} />
          {/* Center circle */}
          <View style={styles.centerCircle} />
          {/* Penalty boxes */}
          <View style={[styles.penaltyBox, styles.leftBox]} />
          <View style={[styles.penaltyBox, styles.rightBox]} />
        </View>
        {/* Markers overlay */}
        {markers.map((marker) => (
          <Animated.View
            key={marker.key}
            style={[
              styles.marker,
              {
                backgroundColor: marker.bg,
                left: `${marker.x * 100}%`,
                top: `${marker.y * 100}%`,
                marginLeft: -markerSize / 2,
                marginTop: -markerSize / 2,
              },
            ]}
            entering={FadeInDown.duration(220)}
          >
            <Text style={styles.markerText}>{formatNumber(marker.avg, 1)}</Text>
          </Animated.View>
        ))}
      </Animated.View>
      <Text style={styles.defenseLabel}>{psy('positions.defense', 'DIFESA')}</Text>
      {error ? (
        <View style={styles.footerRow}>
          <Text style={styles.footerError}>
            {psy('positions.error', 'Impossibile caricare rating')}
          </Text>
          {onRetry ? (
            <Text accessibilityRole="button" onPress={onRetry} style={styles.footerRetry}>
              {t('common.retry', 'Riprova')}
            </Text>
          ) : null}
        </View>
      ) : (
        <Text style={styles.footer}>
          {positionsCount === 1
            ? psy('positions.countOne', '{{count}} posizione giocata', { count: positionsCount })
            : psy('positions.countMany', '{{count}} posizioni giocate', { count: positionsCount })}
        </Text>
      )}
    </Animated.View>
  );
}
function formatNumber(num: number | null | undefined, fractionDigits = 2) {
  if (num === null || num === undefined) return t('common.nd', 'N/D');
  try {
    return new Intl.NumberFormat('it-IT', {
      minimumFractionDigits: fractionDigits,
      maximumFractionDigits: fractionDigits,
    }).format(num);
  } catch {
    return String(num.toFixed?.(fractionDigits) ?? num);
  }
}

function buildMarkers(
  positions: Record<
    string,
    { avg: number; count: number; row: number; col: number; colCount: number }
  >,
  palette: RatingPalette,
): Marker[] {
  const verticalPadding = 0.12;
  const sideMargin = 0.1;
  const totalRows = 5;
  const rowSpan = (1 - verticalPadding * 2) / totalRows;

  return Object.entries(positions).map(([key, value]) => {
    const row = Math.min(Math.max(value.row, 1), totalRows);
    const colCount = Math.max(value.colCount || value.col, 1);
    const col = Math.min(Math.max(value.col, 1), colCount);
    const y = verticalPadding + (totalRows - row + 0.5) * rowSpan;
    const x = sideMargin + (col / (colCount + 1)) * (1 - sideMargin * 2);
    return {
      key,
      x,
      y,
      avg: value.avg,
      count: value.count,
      bg: getRatingColor(value.avg, palette),
      row,
      col,
      colCount,
    };
  });
}
