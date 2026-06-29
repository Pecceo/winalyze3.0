// File: src/modules/team/formations/components/LoadingState.tsx
// Descrizione: Stato di caricamento con skeleton e label i18n.
// Responsabilità: UI standard per loading nel modulo.
// Utilizzo: if (isLoading) return <LoadingState />;

// Import librerie di base
import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { useAppTheme } from '@/core/theme';

import { useResponsiveDotSize } from '../hooks/useResponsiveDotSize';
import { tf } from '../i18n/register';
import { withAlpha } from '../utils/color';
import {
  computeRowMeta,
  FORMATION_POSITION_CONFIG,
  getFallbackPositions,
  getPositionPercent,
} from '../utils/formation';

import { FormationField } from './FormationField';

// Nome e ruolo: LoadingState — visualizza uno skeleton durante il fetch della formazione.
// Quando viene usata: nei branch di loading del tab screen.
// Note tecniche: Placeholder coerente con lo schema campo.
export function LoadingState() {
  const theme = useAppTheme();
  const styles = StyleSheet.create({
    caption: { color: theme.colors.textMuted, marginTop: theme.spacing.md },
    wrap: { alignItems: 'center', justifyContent: 'center' },
  });
  const label = tf('loading', 'Caricamento formazione ideale...');
  // Render JSX
  return (
    <View style={styles.wrap}>
      <FormationSkeleton />
      <Text style={styles.caption}>{label}</Text>
    </View>
  );
}

export function FormationSkeleton() {
  const theme = useAppTheme();
  const dotSize = useResponsiveDotSize(36);
  const positions = useMemo(() => {
    const slots = getFallbackPositions();
    const meta = computeRowMeta(slots);
    return slots.map((slot, index) => ({
      key: `${slot.row}:${slot.col}:${index}`,
      ...getPositionPercent(slot.row, slot.col, meta, FORMATION_POSITION_CONFIG),
    }));
  }, []);
  const styles = StyleSheet.create({
    dot: {
      backgroundColor: withAlpha(theme.colors.white, 0.16),
      borderRadius: 999,
      position: 'absolute',
    },
    wrap: { flex: 1, position: 'relative', width: '100%' },
  });
  return (
    <FormationField>
      <View
        style={styles.wrap}
        accessibilityRole="none"
        accessibilityLabel={tf('a11y.skeleton', 'Scheletro formazione')}
      >
        {positions.map((pos) => (
          <View
            key={pos.key}
            style={[
              styles.dot,
              {
                width: dotSize,
                height: dotSize,
                left: `${pos.left}%`,
                top: `${pos.top}%`,
                transform: [{ translateX: -dotSize / 2 }, { translateY: -dotSize / 2 }],
              },
            ]}
          />
        ))}
      </View>
    </FormationField>
  );
}
