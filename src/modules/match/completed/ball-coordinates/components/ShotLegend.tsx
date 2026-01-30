// File: src/modules/match/completed/ball-coordinates/components/ShotLegend.tsx
// Descrizione: Legenda dei colori associati all'esito dei tiri (goal, parata, fuori, ecc.).
// Responsabilità: Mostrare palette e label i18n degli esiti possibili.
// Utilizzo: Componente presentazionale usato da MatchBallCoordinatesTabScreen.

// Import librerie di base
import React, { useMemo } from 'react';
import { Text, View } from 'react-native';

import { useAppTheme } from '@/core/theme';

// Import componenti/moduli interni
import { bc } from '../i18n/register';
import { getShotOutcomeColors, type ShotOutcomeColors } from '../utils/shots';

// Nome e ruolo: ShotLegend — legenda di supporto alla lettura dei marker.
// Quando viene usata: sotto al navigatore dei tiri.
// Note tecniche: keys e label i18n mantenute in utils/ui.
export function ShotLegend() {
  const theme = useAppTheme();
  const outcomeColors = useMemo(() => getShotOutcomeColors(theme), [theme]);
  const styles = useMemo(
    () =>
      ({
        container: {
          backgroundColor: theme.colors.transparent,
          borderColor: theme.colors.border,
          borderRadius: theme.radius.sm,
          borderWidth: 1,
          flexDirection: 'row',
          flexWrap: 'wrap',
          gap: theme.spacing.sm,
          padding: theme.spacing.sm,
        },
        dot: {
          borderRadius: theme.radius.pill,
          height: 8,
          marginRight: theme.spacing.xs,
          width: 8,
        },
        row: {
          alignItems: 'center',
          flexDirection: 'row',
        },
        text: {
          color: theme.colors.textMuted,
          fontFamily: theme.textVariants.body.fontFamily,
          fontSize: Math.max(theme.fontSizes.xs, 11),
        },
      }) as const,
    [theme],
  );
  const rows: Array<{ key: keyof ShotOutcomeColors; labelKey: string }> = [
    { key: 'goal', labelKey: 'outcome.goal' },
    { key: 'save', labelKey: 'outcome.save' },
    { key: 'miss', labelKey: 'outcome.miss' },
    { key: 'block', labelKey: 'outcome.block' },
    { key: 'post', labelKey: 'outcome.post' },
  ];
  return (
    <View style={styles.container}>
      {rows.map((r) => (
        <View key={r.key} style={styles.row}>
          <View style={[styles.dot, { backgroundColor: outcomeColors[r.key] }]} />
          <Text allowFontScaling maxFontSizeMultiplier={2} style={styles.text}>
            {bc(r.labelKey)}
          </Text>
        </View>
      ))}
    </View>
  );
}
