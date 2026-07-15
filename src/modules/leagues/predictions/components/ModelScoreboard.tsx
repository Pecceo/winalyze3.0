// File: src/modules/leagues/predictions/components/ModelScoreboard.tsx
// Description: Track-record del modello "allo scoperto": hit-rate + esiti verificati (✓/✕/—).
// Responsibility: Presentazionale su ModelScore; nessuna quota, solo modello.

import React, { useMemo } from 'react';
import { View } from 'react-native';
import type { TextStyle, ViewStyle } from 'react-native';

import { Text, useAppTheme } from '@/core/theme';

import { lp } from '../i18n/register';
import type { ModelScore } from '../services/modelScore';

export function ModelScoreboard({ score }: { score: ModelScore }) {
  const theme = useAppTheme();

  const hitPct = score.hitRate === null ? null : Math.round(score.hitRate * 100);
  const ringColor =
    hitPct === null
      ? theme.colors.textMuted
      : hitPct >= 60
        ? theme.colors.success
        : hitPct >= 45
          ? theme.colors.warning
          : theme.colors.danger;

  const styles = useMemo(() => {
    const next: {
      band: ViewStyle;
      hitLabel: TextStyle;
      hitValue: TextStyle;
      noOdds: TextStyle;
      pill: ViewStyle;
      pillLoss: ViewStyle;
      pillText: TextStyle;
      pillTextLoss: TextStyle;
      pillTextVoid: TextStyle;
      pillTextWin: TextStyle;
      pillVoid: ViewStyle;
      pillWin: ViewStyle;
      pillsRow: ViewStyle;
      right: ViewStyle;
      ring: ViewStyle;
      title: TextStyle;
      verified: TextStyle;
    } = {
      band: {
        alignItems: 'center',
        backgroundColor: theme.colors.surface,
        borderColor: theme.colors.border,
        borderRadius: theme.radius.lg,
        borderWidth: 1,
        flexDirection: 'row',
        gap: theme.spacing.md,
        marginBottom: theme.spacing.md,
        padding: theme.spacing.md,
      },
      hitLabel: {
        color: theme.colors.textMuted,
        fontFamily: theme.fonts.regular,
        fontSize: Math.max(8, theme.fontSizes.xs - 3),
      },
      hitValue: {
        color: theme.colors.textPrimary,
        fontFamily: theme.fonts.bold,
        fontSize: theme.fontSizes.lg,
        lineHeight: theme.fontSizes.lg,
      },
      noOdds: {
        color: theme.colors.textMuted,
        fontFamily: theme.fonts.regular,
        fontSize: Math.max(9, theme.fontSizes.xs - 1),
        marginTop: theme.spacing.xs,
      },
      pill: {
        alignItems: 'center',
        backgroundColor: theme.colors.surfaceAlt,
        borderRadius: theme.radius.sm,
        flex: 1,
        paddingVertical: theme.spacing.xs,
      },
      pillLoss: { backgroundColor: theme.colors.surfaceAlt },
      pillText: {
        fontFamily: theme.fonts.semibold,
        fontSize: theme.fontSizes.sm,
      },
      pillTextLoss: { color: theme.colors.danger },
      pillTextVoid: { color: theme.colors.textMuted },
      pillTextWin: { color: theme.colors.success },
      pillVoid: { backgroundColor: theme.colors.surfaceAlt },
      pillWin: { backgroundColor: theme.colors.surfaceAlt },
      pillsRow: { flexDirection: 'row', gap: theme.spacing.xs },
      right: { flex: 1 },
      ring: {
        alignItems: 'center',
        borderColor: ringColor,
        borderRadius: 999,
        borderWidth: 4,
        height: 64,
        justifyContent: 'center',
        width: 64,
      },
      title: {
        color: theme.colors.textSecondary,
        fontFamily: theme.fonts.medium,
        fontSize: theme.fontSizes.sm,
        marginBottom: theme.spacing.sm,
      },
      verified: {
        color: theme.colors.textMuted,
        fontFamily: theme.fonts.regular,
        fontSize: theme.fontSizes.xs,
      },
    };
    return next;
  }, [ringColor, theme]);

  return (
    <View style={styles.band} testID="predictions.modelScoreboard">
      <View style={styles.ring}>
        <Text style={styles.hitValue}>{hitPct === null ? '—' : `${hitPct}%`}</Text>
        <Text style={styles.hitLabel}>{lp('scoreboard.hitLabel', 'azzeccati')}</Text>
      </View>
      <View style={styles.right}>
        <Text style={styles.title}>{lp('scoreboard.title', 'Rendimento del modello')}</Text>
        <View style={styles.pillsRow}>
          <View style={[styles.pill, styles.pillWin]}>
            <Text style={[styles.pillText, styles.pillTextWin]}>{score.win} ✓</Text>
          </View>
          <View style={[styles.pill, styles.pillLoss]}>
            <Text style={[styles.pillText, styles.pillTextLoss]}>{score.loss} ✕</Text>
          </View>
          <View style={[styles.pill, styles.pillVoid]}>
            <Text style={[styles.pillText, styles.pillTextVoid]}>{score.void} —</Text>
          </View>
        </View>
        <Text style={styles.verified}>
          {lp('scoreboard.verified', '{{count}} pronostici verificati', { count: score.settled })}
          {' · '}
          {lp('scoreboard.noOdds', 'nessuna quota, solo modello')}
        </Text>
      </View>
    </View>
  );
}
