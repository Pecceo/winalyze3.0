// File: src/modules/player/synopsis/components/PositionRatingsField.tsx
// Descrizione: Card che rappresenta il campo da calcio con i marker per posizioni giocate, media voto e conteggio match.
// Responsabilità: Render del campo, calcolo highlight posizione più giocata, legenda.
// Utilizzo: Componente della screen PlayerSynopsisTabScreen.

import React, { useMemo, useState } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';

import { t } from '@/core/i18n';

import { colors, spacing, shadows } from '../constants/ui';
import { psy } from '../i18n/register';
import { getRatingColor } from '../utils/field';

export type PositionAverages = Record<string, { avg: number; count: number }>;

type Cell = { key: string; text: string; bg: string; count: number };

export function PositionRatingsField({ positions, error, onRetry }: { positions: PositionAverages; error?: boolean; onRetry?: () => void }) {
  const [expandedKey, setExpandedKey] = useState<string | null>(null);
  const grid = useMemo(() => buildGrid(positions), [positions]);

  const mostPlayedKey = useMemo(() => {
    let maxKey = '';
    let max = -1;
    Object.entries(positions).forEach(([k, v]) => {
      if (v && v.count > max) {
        max = v.count;
        maxKey = k;
      }
    });
    return maxKey;
  }, [positions]);

  return (
      <Animated.View style={[styles.wrapper, shadows.base]} entering={FadeIn.duration(180)}>
      <Text style={styles.title}>
        {psy('positions.title', 'Campo posizioni e rating')}
      </Text>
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
        {/* Markers grid overlay */}
        {grid.map((row, rIdx) => (
          <Animated.View key={`r-${rIdx}`} style={styles.row} entering={FadeInDown.duration(220).delay(rIdx * 40)}>
            {row.map((cell, cIdx) => {
              const highlight = cell.key === mostPlayedKey && cell.count > 0;
              return (
                <View
                  key={`c-${cIdx}`}
                  style={[
                    styles.cell,
                    highlight && styles.cellHighlight,
                    { backgroundColor: cell.bg },
                  ]}
                >
                  <Text style={styles.cellText}>{cell.text}</Text>
                  {highlight && <Text style={styles.star}>★</Text>}
                  {/* Tooltip semplice al tap: mostra dettagli sotto la griglia */}
                    <Text
                    accessibilityRole="button"
                    style={styles.tap}
                    onPress={() => setExpandedKey(expandedKey === cell.key ? null : cell.key)}
                  >
                    {psy('positions.tap', 'info')}
                  </Text>
                </View>
              );
            })}
          </Animated.View>
        ))}
      </Animated.View>
      {expandedKey && positions[expandedKey] ? (
        <Text style={styles.tooltip}>
          {psy('positions.tooltip', 'Media')} {formatNumber(positions[expandedKey].avg, 2)}{' '}
          {psy('positions.tooltipMatches', 'su')} {positions[expandedKey].count}{' '}
          {psy('positions.tooltipUnit', 'partite')}
        </Text>
      ) : null}
      {error ? (
        <View style={styles.legendRow}>
          <Text style={styles.legendError}>
            {psy('positions.error', 'Impossibile caricare rating')}
          </Text>
          {onRetry ? (
            <Text accessibilityRole="button" onPress={onRetry} style={styles.legendRetry}>
              {t('common.retry', 'Riprova')}
            </Text>
          ) : null}
        </View>
      ) : (
        <Text style={styles.legend}>
          {psy('positions.legend', 'Valutazione media (partite)')}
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

function buildGrid(positions: PositionAverages) {
  // 4 rows x 5 cols grid (adjust to legacy mapping)
  const rows = 4;
  const cols = 5;
  const grid: Array<Array<Cell>> = [];

  for (let r = 0; r < rows; r += 1) {
    const row: Array<Cell> = [];
    for (let c = 0; c < cols; c += 1) {
      const key = `${r + 1}:${c + 1}`;
      const data = positions[key];
      const count = data ? data.count : 0;
      const avgLabel = data ? formatNumber(data.avg, 2) : '';
      const text = data ? `${avgLabel} (${data.count})` : '';
      const bg = data ? getRatingColor(data.avg) : 'transparent';
      row.push({ key, text, bg, count });
    }
    grid.push(row);
  }
  return grid;
}

const styles = StyleSheet.create({
  cell: {
    alignItems: 'center',
    borderRadius: 6,
    height: 36,
    justifyContent: 'center',
    margin: 2,
    minWidth: 44,
    paddingHorizontal: spacing.sm,
  },
  cellHighlight: { borderColor: colors.accent, borderWidth: 2 },
  cellText: { color: colors.text, fontSize: 13, fontWeight: '700' },
  centerCircle: {
    borderColor: colors.divider,
    borderRadius: 40,
    borderWidth: 2,
    height: 80,
    left: '50%',
    marginLeft: -40,
    marginTop: -40,
    position: 'absolute',
    top: '50%',
    width: 80,
  },
  field: {
    backgroundColor: colors.card,
    borderRadius: 12,
    overflow: 'hidden',
    padding: spacing.md,
  },
  leftBox: { borderBottomLeftRadius: 12, borderLeftWidth: 0, borderTopLeftRadius: 12, left: 0 },
  legend: { color: colors.muted, fontSize: 12, marginTop: spacing.sm, textAlign: 'center' },
  legendError: { color: colors.danger, fontSize: 12 },
  legendRetry: { color: colors.accent, fontSize: 12, fontWeight: '600', textDecorationLine: 'underline' },
  legendRow: { alignItems: 'center', flexDirection: 'row', gap: spacing.sm, justifyContent: 'center', marginTop: spacing.sm },
  midLine: {
    backgroundColor: colors.divider,
    bottom: 0,
    left: '50%',
    position: 'absolute',
    top: 0,
    width: 2,
  },
  penaltyBox: {
    borderColor: colors.divider,
    borderWidth: 2,
    bottom: '25%',
    position: 'absolute',
    top: '25%',
    width: 60,
  },
  pitch: {
    borderColor: colors.divider,
    borderRadius: 12,
    borderWidth: 2,
    bottom: 0,
    left: 0,
    position: 'absolute',
    right: 0,
    top: 0,
  },
  rightBox: {
    borderBottomRightRadius: 12,
    borderRightWidth: 0,
    borderTopRightRadius: 12,
    right: 0,
  },
  row: { flexDirection: 'row', justifyContent: 'space-between' },
  star: { color: colors.accent, fontSize: 12, fontWeight: '800', position: 'absolute', right: 6, top: 4 },
  tap: { bottom: 4, color: colors.muted, fontSize: 10, position: 'absolute', right: 6, textDecorationLine: 'underline' },
  title: {
    color: colors.accent,
    fontSize: 16,
    fontWeight: '600',
    marginBottom: spacing.md,
    textAlign: 'center',
  },
  tooltip: { color: colors.text, fontSize: 12, marginTop: spacing.sm, textAlign: 'center' },
  wrapper: {
    backgroundColor: colors.bg,
    borderRadius: 12,
    marginBottom: spacing.xl,
    padding: spacing.lg,
  },
});
