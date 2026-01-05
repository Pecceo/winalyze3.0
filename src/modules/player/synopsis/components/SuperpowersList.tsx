// File: src/modules/player/synopsis/components/SuperpowersList.tsx
// Descrizione: Lista di frasi “superpoteri” basate sul ranking entro la lega.
// Responsabilità: Presentare elenco o stato vuoto; UI semplice con bullet.
// Utilizzo: Componente della screen PlayerSynopsisTabScreen.

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import { Button } from 'react-native-paper';

import { t } from '@/core/i18n';

import { colors, spacing, shadows } from '../constants/ui';
import { psy } from '../i18n/register';

export function SuperpowersList({ items, error, onRetry }: { items: string[]; error?: boolean; onRetry?: () => void }) {
  if (!items || items.length === 0) {
    return (
      <Animated.View style={[styles.wrapper, shadows.base]} entering={FadeIn.duration(180)}>
        <Text style={styles.title}>{psy('superpowers.title', 'Superpoteri')}</Text>
        {error ? (
          <View style={styles.rowBetween}>
            <Text style={styles.error}>{psy('superpowers.error', 'Impossibile caricare')}</Text>
            {onRetry ? (
              <Button
                mode="text"
                compact
                onPress={onRetry}
                accessibilityRole="button"
                labelStyle={styles.retry}
              >
                {t('common.retry', 'Riprova')}
              </Button>
            ) : null}
          </View>
        ) : (
          <Text style={styles.empty}>
            {psy('superpowers.empty', 'Nessun superpotere')}
          </Text>
        )}
      </Animated.View>
    );
  }
  return (
    <Animated.View style={[styles.wrapper, shadows.base]} entering={FadeIn.duration(180)}>
      <Text style={styles.title}>{psy('superpowers.title', 'Superpoteri')}</Text>
      {items.map((msg, idx) => (
        <Animated.View key={idx} style={styles.row} entering={FadeInDown.duration(220).delay(idx * 40)}>
          <View style={styles.dot} />
          <Text style={styles.text}>{msg}</Text>
        </Animated.View>
      ))}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  dot: {
    backgroundColor: colors.accent,
    borderRadius: 4,
    height: 8,
    marginRight: spacing.sm,
    width: 8,
  },
  empty: { color: colors.muted, fontSize: 14, fontStyle: 'italic' },
  error: { color: colors.danger, fontSize: 14 },
  retry: { color: colors.accent, fontSize: 14, fontWeight: '600', textDecorationLine: 'underline' },
  row: { alignItems: 'center', flexDirection: 'row', marginBottom: spacing.sm },
  rowBetween: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between' },
  text: { color: colors.text, flex: 1, fontSize: 14, lineHeight: 20 },
  title: {
    color: colors.accent,
    fontSize: 16,
    fontWeight: '600',
    marginBottom: spacing.sm,
    textAlign: 'center',
  },
  wrapper: {
    backgroundColor: colors.bg,
    borderRadius: 12,
    marginBottom: spacing.xl,
    padding: spacing.lg,
  },
});
