// File: src/modules/match/completed/ball-coordinates/components/ShotNavigator.tsx
// Descrizione: Navigatore per scorrere tra i tiri (precedente/successivo) e mostrare la posizione corrente.
// Responsabilità: Esporre controlli prev/next e indicatore "Tiro X di Y".
// Utilizzo: Componente presentazionale usato da MatchBallCoordinatesTabScreen.

// Import librerie di base
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { TouchableRipple } from 'react-native-paper';

import { colors, radius, spacing, typography } from '../constants/ui';
// Import helper/utilità
import { bc } from '../i18n/register';
// Import stili o tema

type Props = {
  index: number;
  total: number;
  onPrev: () => void;
  onNext: () => void;
};

// Nome e ruolo: ShotNavigator — controlli di navigazione tra i tiri.
// Quando viene usata: sotto al campo tiri nel tab Ball Coordinates.
// Note tecniche: label i18n con placeholder sostituiti runtime.
export function ShotNavigator({ index, total, onPrev, onNext }: Props) {
  const isFirst = index <= 0;
  const isLast = index >= Math.max(total - 1, 0);

  return (
    <View style={styles.container}>
      <TouchableRipple
        accessibilityRole="button"
        accessibilityLabel={bc('navigator.prev')}
        accessibilityState={{ disabled: isFirst }}
        disabled={isFirst}
        onPress={onPrev}
        style={[styles.pill, isFirst && styles.pillDisabled]}
      >
        <Text style={styles.pillText}>◀</Text>
      </TouchableRipple>
      <Text allowFontScaling maxFontSizeMultiplier={2} style={styles.label}>
        {bc('navigator.label', 'Tiro {x} di {y}')
          .replace('{x}', String(index + 1))
          .replace('{y}', String(total))}
      </Text>
      <TouchableRipple
        accessibilityRole="button"
        accessibilityLabel={bc('navigator.next')}
        accessibilityState={{ disabled: isLast }}
        disabled={isLast}
        onPress={onNext}
        style={[styles.pill, isLast && styles.pillDisabled]}
      >
        <Text style={styles.pillText}>▶</Text>
      </TouchableRipple>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: spacing.md,
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  label: {
    color: colors.text,
    fontSize: typography.body,
    fontWeight: '600',
  },
  pill: {
    alignItems: 'center',
    backgroundColor: colors.card,
    borderColor: colors.border,
    borderRadius: radius.pill,
    borderWidth: 1,
    height: 32,
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
  },
  pillDisabled: {
    opacity: 0.4,
  },
  pillText: {
    color: colors.text,
    fontSize: typography.body,
    fontWeight: '700',
  },
});
