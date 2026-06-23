// File: src/modules/player/synopsis/components/PositionRatingsField.tsx
// Descrizione: Campo verticale con i marker delle posizioni giocate (voto medio + gare), legenda colore→qualità e posizione più giocata.
// Responsabilità: Render del campo, mapping row/col su coordinate verticali, legenda e highlight.
// Utilizzo: Componente della screen PlayerSynopsisTabScreen.

import { LinearGradient } from 'expo-linear-gradient';
import { Target } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { t } from '@/core/i18n';
import { useAppTheme } from '@/core/theme';

import type { PositionMatchSummary } from '../hooks/usePositionRatings';
import { psy } from '../i18n/register';
import { withAlpha } from '../utils/color';
import { getRatingColor, type RatingPalette } from '../utils/field';

import { PositionRoleMatchesModal } from './PositionRoleMatchesModal';
import { SynopsisCard } from './SynopsisCard';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export type PositionAverages = Record<
  string,
  {
    avg: number;
    count: number;
    row: number;
    col: number;
    colCount: number;
    rowCount?: number;
    displayY?: number;
    matches?: PositionMatchSummary[];
  }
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
  rowCount: number;
  matches: PositionMatchSummary[];
};

export function PositionRatingsField({
  positions,
  error,
  onRetry,
}: {
  positions: PositionAverages;
  error?: boolean;
  onRetry?: () => void;
}) {
  const theme = useAppTheme();
  const [selectedMarkerKey, setSelectedMarkerKey] = useState<string | null>(null);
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
  const selectedPosition = selectedMarkerKey ? (positions[selectedMarkerKey] ?? null) : null;
  const positionsCount = Object.keys(positions).length;
  const mostPlayedKey = useMemo(() => {
    if (markers.length < 2) return null;
    return markers.reduce<Marker | null>(
      (best, marker) => (best === null || marker.count > best.count ? marker : best),
      null,
    )?.key ?? null;
  }, [markers]);
  const markerSize = Math.round(theme.spacing['3xl'] * 1.4);
  const legendStops = [
    theme.colors.danger,
    theme.colors.tierBronze,
    theme.colors.info,
    theme.colors.warning,
    theme.colors.success,
  ];
  const lineOpacity = 0.32;
  const styles = StyleSheet.create({
    attackLabel: {
      color: theme.colors.textSecondary,
      fontFamily: theme.fonts.semibold,
      fontSize: theme.fontSizes.xs,
      letterSpacing: 1.4,
      marginBottom: theme.spacing.sm,
      textAlign: 'center',
    },
    centerCircle: {
      borderColor: theme.colors.white,
      borderRadius: 40,
      borderWidth: 2,
      height: 64,
      left: '50%',
      marginLeft: -32,
      marginTop: -32,
      opacity: lineOpacity,
      position: 'absolute',
      top: '50%',
      width: 64,
    },
    defenseLabel: {
      color: theme.colors.textSecondary,
      fontFamily: theme.fonts.semibold,
      fontSize: theme.fontSizes.xs,
      letterSpacing: 1.4,
      marginTop: theme.spacing.sm,
      textAlign: 'center',
    },
    field: {
      alignSelf: 'center',
      aspectRatio: 2 / 3,
      backgroundColor: theme.colors.surfaceAlt,
      borderColor: withAlpha(theme.colors.success, 0.25),
      borderRadius: theme.radius.md,
      borderWidth: StyleSheet.hairlineWidth,
      maxWidth: 340,
      minHeight: 260,
      overflow: 'hidden',
      position: 'relative',
      width: '100%',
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
    goalAreaBottom: {
      alignSelf: 'center',
      borderColor: theme.colors.white,
      borderLeftWidth: 2,
      borderRightWidth: 2,
      borderTopWidth: 2,
      bottom: 0,
      height: '10%',
      opacity: lineOpacity,
      position: 'absolute',
      width: '40%',
    },
    goalAreaTop: {
      alignSelf: 'center',
      borderBottomWidth: 2,
      borderColor: theme.colors.white,
      borderLeftWidth: 2,
      borderRightWidth: 2,
      height: '10%',
      opacity: lineOpacity,
      position: 'absolute',
      top: 0,
      width: '40%',
    },
    legendBar: {
      borderRadius: theme.radius.pill,
      flexDirection: 'row',
      flex: 1,
      gap: 3,
    },
    legendCaption: {
      color: theme.colors.textMuted,
      fontSize: theme.fontSizes.xs,
      marginTop: theme.spacing.xs,
      textAlign: 'center',
    },
    legendLabel: {
      color: theme.colors.textMuted,
      fontSize: theme.fontSizes.xs,
    },
    legendRow: {
      alignItems: 'center',
      flexDirection: 'row',
      gap: theme.spacing.sm,
      marginTop: theme.spacing.md,
    },
    legendSwatch: {
      borderRadius: 3,
      flex: 1,
      height: 8,
    },
    marker: {
      alignItems: 'center',
      borderRadius: markerSize / 2,
      height: markerSize,
      justifyContent: 'center',
      position: 'absolute',
      width: markerSize,
    },
    markerCount: {
      color: withAlpha(theme.colors.white, 0.85),
      fontSize: Math.max(9, theme.fontSizes.xs - 3),
      marginTop: -1,
    },
    markerPrimary: {
      borderColor: theme.colors.white,
      borderWidth: 2,
    },
    markerText: {
      color: theme.colors.white,
      fontFamily: theme.fonts.bold,
      fontSize: theme.fontSizes.sm,
    },
    midLine: {
      backgroundColor: theme.colors.white,
      height: 2,
      left: 0,
      opacity: lineOpacity,
      position: 'absolute',
      right: 0,
      top: '50%',
    },
    penaltyBottom: {
      alignSelf: 'center',
      borderColor: theme.colors.white,
      borderLeftWidth: 2,
      borderRightWidth: 2,
      borderTopWidth: 2,
      bottom: 0,
      height: '22%',
      opacity: lineOpacity,
      position: 'absolute',
      width: '70%',
    },
    penaltyTop: {
      alignSelf: 'center',
      borderBottomWidth: 2,
      borderColor: theme.colors.white,
      borderLeftWidth: 2,
      borderRightWidth: 2,
      height: '22%',
      opacity: lineOpacity,
      position: 'absolute',
      top: 0,
      width: '70%',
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
    stripe: {
      height: `${100 / 6}%`,
      left: 0,
      position: 'absolute',
      right: 0,
    },
  });

  return (
    <SynopsisCard icon={Target} title={psy('positions.title', 'Rating per posizione')}>
      <Text style={styles.attackLabel}>{psy('positions.attack', 'ATTACCO')}</Text>
      <Animated.View testID="field-grid" style={styles.field} entering={FadeInDown.duration(220)}>
        {/* Turf tint + stripes */}
        <LinearGradient
          colors={[withAlpha(theme.colors.success, 0.16), withAlpha(theme.colors.success, 0.03)]}
          style={StyleSheet.absoluteFill}
          pointerEvents="none"
        />
        {[0, 2, 4].map((band) => (
          <View
            key={band}
            pointerEvents="none"
            style={[
              styles.stripe,
              { top: `${band * (100 / 6)}%`, backgroundColor: withAlpha(theme.colors.white, 0.025) },
            ]}
          />
        ))}
        {/* Pitch background */}
        <View style={styles.pitch}>
          <View style={styles.midLine} />
          <View style={styles.centerCircle} />
          <View style={styles.penaltyTop} />
          <View style={styles.goalAreaTop} />
          <View style={styles.penaltyBottom} />
          <View style={styles.goalAreaBottom} />
        </View>
        {/* Markers overlay */}
        {markers.map((marker) => (
          <AnimatedPressable
            key={marker.key}
            testID={`position-marker-${marker.key}`}
            accessibilityRole={marker.matches.length > 0 ? 'button' : undefined}
            accessibilityLabel={
              marker.matches.length > 0
                ? psy('positions.modal.open', 'Apri partite per questa posizione')
                : undefined
            }
            disabled={marker.matches.length === 0}
            onPress={() => setSelectedMarkerKey(marker.key)}
            style={[
              styles.marker,
              marker.key === mostPlayedKey ? styles.markerPrimary : null,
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
            {marker.count > 0 ? (
              <Text style={styles.markerCount}>
                {marker.count === 1
                  ? psy('positions.gamesOne', '{{count}} gara', { count: marker.count })
                  : psy('positions.games', '{{count}} gare', { count: marker.count })}
              </Text>
            ) : null}
          </AnimatedPressable>
        ))}
      </Animated.View>
      <Text style={styles.defenseLabel}>{psy('positions.defense', 'DIFESA')}</Text>

      {/* Legend color -> quality */}
      <View style={styles.legendRow}>
        <Text style={styles.legendLabel}>{psy('positions.legendLow', 'Scarso')}</Text>
        <View style={styles.legendBar}>
          {legendStops.map((color, index) => (
            <View key={index} style={[styles.legendSwatch, { backgroundColor: color }]} />
          ))}
        </View>
        <Text style={styles.legendLabel}>{psy('positions.legendHigh', 'Top')}</Text>
      </View>
      <Text style={styles.legendCaption}>
        {psy('positions.legend', 'Valutazione media (partite)')}
      </Text>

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
      <PositionRoleMatchesModal
        open={Boolean(selectedPosition)}
        position={selectedPosition}
        onClose={() => setSelectedMarkerKey(null)}
      />
    </SynopsisCard>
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

function buildMarkers(positions: PositionAverages, palette: RatingPalette): Marker[] {
  const sideMargin = 0.1;
  const fallbackRowCount = Math.max(
    5,
    ...Object.values(positions).map((value) => Math.max(1, Math.round(value.row ?? 1))),
  );

  return Object.entries(positions).map(([key, value]) => {
    const rowCount = Math.max(value.rowCount ?? fallbackRowCount, 1);
    const row = Math.min(Math.max(value.row, 1), rowCount);
    const colCount = Math.max(value.colCount || value.col, 1);
    const col = Math.min(Math.max(value.col, 1), colCount);
    const y = typeof value.displayY === 'number' ? value.displayY : getMarkerY(row, rowCount);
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
      rowCount,
      matches: value.matches ?? [],
    };
  });
}

function getMarkerY(row: number, rowCount: number) {
  const anchors = TACTICAL_ROW_ANCHORS[rowCount];
  const anchoredY = anchors?.[row - 1];
  if (anchoredY !== undefined) {
    return anchoredY;
  }

  const verticalPadding = 0.12;
  const availableHeight = 1 - verticalPadding * 2;
  const normalizedCenter = (row - 0.5) / rowCount;
  return verticalPadding + (1 - normalizedCenter) * availableHeight;
}

const TACTICAL_ROW_ANCHORS: Record<number, number[]> = {
  1: [0.84],
  2: [0.74, 0.26],
  3: [0.84, 0.54, 0.22],
  4: [0.84, 0.66, 0.46, 0.24],
  5: [0.85, 0.69, 0.54, 0.35, 0.18],
  6: [0.86, 0.72, 0.58, 0.43, 0.29, 0.16],
};
