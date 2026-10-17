// File: src/modules/match/completed/ball-coordinates/components/ShotLegend.tsx
// Descrizione: Legenda esiti tiro (5 colori) + nota sulla dimensione = xG.
// Utilizzo: Tab Ball Coordinates.

import React, { useMemo } from 'react';
import { Text, View, type ViewStyle } from 'react-native';

import { useAppTheme } from '@/core/theme';

import { bc } from '../i18n/register';
import { getOutcomeColor, isHollowOutcome, type ShotOutcome } from '../utils/shots';

const OUTCOMES: Array<{ key: ShotOutcome; labelKey: string }> = [
  { key: 'goal', labelKey: 'outcome.goal' },
  { key: 'save', labelKey: 'outcome.save' },
  { key: 'miss', labelKey: 'outcome.miss' },
  { key: 'block', labelKey: 'outcome.block' },
  { key: 'post', labelKey: 'outcome.post' },
];

export function ShotLegend() {
  const theme = useAppTheme();
  const styles = useMemo(
    () =>
      ({
        container: {
          flexDirection: 'row',
          flexWrap: 'wrap',
          gap: theme.spacing.md,
          paddingHorizontal: theme.spacing.xs,
        },
        dot: { borderRadius: 6, height: 11, width: 11 },
        hint: { color: theme.colors.textMuted, fontSize: theme.fontSizes.xs },
        row: { alignItems: 'center', flexDirection: 'row', gap: theme.spacing.xs },
        text: { color: theme.colors.textSecondary, fontSize: theme.fontSizes.xs },
      }) as const,
    [theme],
  );

  return (
    <View style={styles.container}>
      {OUTCOMES.map((item) => {
        const color = getOutcomeColor(item.key, theme);
        const hollow = isHollowOutcome(item.key);
        const dotStyle: ViewStyle = hollow
          ? { backgroundColor: theme.colors.transparent, borderColor: color, borderWidth: 2 }
          : { backgroundColor: color };
        return (
          <View key={item.key} style={styles.row}>
            <View style={[styles.dot, dotStyle]} />
            <Text style={styles.text}>{bc(item.labelKey)}</Text>
          </View>
        );
      })}
      <Text style={styles.hint}>{bc('legend.xgSize', '◦ grande = xG alto')}</Text>
    </View>
  );
}
