// File: src/modules/match/completed/ball-coordinates/components/ShotNavigator.tsx
// Descrizione: Navigatore per scorrere tra i tiri (precedente/successivo) e mostrare la posizione corrente.
// Responsabilità: Esporre controlli prev/next e indicatore "Tiro X di Y".
// Utilizzo: Componente presentazionale usato da MatchBallCoordinatesTabScreen.

// Import librerie di base
import { ChevronsLeft, ChevronsRight } from 'lucide-react-native';
import React, { useMemo } from 'react';
import { Text, View } from 'react-native';
import { TouchableRipple } from 'react-native-paper';

import { useAppTheme } from '@/core/theme';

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
  const theme = useAppTheme();
  const isFirst = index <= 0;
  const isLast = index >= Math.max(total - 1, 0);
  const iconSize = Math.max(18, theme.fontSizes.md);
  const styles = useMemo(
    () =>
      ({
        container: {
          alignItems: 'center',
          flexDirection: 'row',
          gap: theme.spacing.md,
          justifyContent: 'center',
          paddingHorizontal: theme.spacing.md,
          paddingVertical: theme.spacing.sm,
        },
        label: {
          color: theme.colors.textPrimary,
          fontFamily: theme.textVariants.body.fontFamily,
          fontSize: theme.fontSizes.md,
          fontWeight: '600',
        },
        pill: {
          alignItems: 'center',
          backgroundColor: theme.colors.transparent,
          borderColor: theme.colors.border,
          borderRadius: theme.radius.pill,
          borderWidth: 1,
          height: 32,
          justifyContent: 'center',
          paddingHorizontal: theme.spacing.lg,
        },
        pillDisabled: {
          opacity: 0.4,
        },
        pillText: {
          color: theme.colors.textPrimary,
          fontFamily: theme.fonts.bold,
          fontSize: theme.fontSizes.md,
          fontWeight: '700',
        },
      }) as const,
    [theme],
  );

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
        <ChevronsLeft color={styles.pillText.color} size={iconSize} />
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
        <ChevronsRight color={styles.pillText.color} size={iconSize} />
      </TouchableRipple>
    </View>
  );
}
