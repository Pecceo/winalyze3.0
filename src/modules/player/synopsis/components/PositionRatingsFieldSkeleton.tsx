// File: src/modules/player/synopsis/components/PositionRatingsFieldSkeleton.tsx
// Descrizione: Placeholder scheletrico per il campo posizioni, coerente con la SynopsisCard.

import { Target } from 'lucide-react-native';
import React from 'react';
import { View, StyleSheet } from 'react-native';

import { useAppTheme } from '@/core/theme';

import { psy } from '../i18n/register';

import { SynopsisCard } from './SynopsisCard';

export function PositionRatingsFieldSkeleton() {
  const theme = useAppTheme();
  const styles = StyleSheet.create({
    field: {
      alignSelf: 'center',
      aspectRatio: 2 / 3,
      backgroundColor: theme.colors.surfaceAlt,
      borderRadius: theme.radius.md,
      maxWidth: 340,
      minHeight: 260,
      width: '100%',
    },
    labelSkel: {
      alignSelf: 'center',
      backgroundColor: theme.colors.surfaceAlt,
      borderRadius: theme.radius.sm,
      height: 10,
      marginBottom: theme.spacing.sm,
      width: 70,
    },
    legendSkel: {
      alignSelf: 'center',
      backgroundColor: theme.colors.surfaceAlt,
      borderRadius: theme.radius.pill,
      height: 8,
      marginTop: theme.spacing.md,
      width: '70%',
    },
  });
  return (
    <SynopsisCard
      icon={Target}
      title={psy('positions.title', 'Rating per posizione')}
      animated={false}
    >
      <View style={styles.labelSkel} />
      <View style={styles.field} />
      <View style={styles.legendSkel} />
    </SynopsisCard>
  );
}
