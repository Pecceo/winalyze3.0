// File: src/modules/player/synopsis/components/SuperpowersList.tsx
// Descrizione: Lista di frasi “superpoteri” basate sul ranking entro la lega.
// Responsabilità: Presentare elenco o stato vuoto; UI semplice con bullet.
// Utilizzo: Componente della screen PlayerSynopsisTabScreen.

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Button } from 'react-native-paper';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';

import { t } from '@/core/i18n';
import { useAppTheme } from '@/core/theme';

import { psy } from '../i18n/register';

export function SuperpowersList({
  items,
  infoMessage,
  error,
  onRetry,
}: {
  items: string[];
  infoMessage?: string;
  error?: boolean;
  onRetry?: () => void;
}) {
  const theme = useAppTheme();
  const styles = StyleSheet.create({
    dot: {
      backgroundColor: theme.colors.textPrimary,
      borderRadius: 4,
      height: 8,
      marginRight: theme.spacing.sm,
      width: 8,
    },
    empty: { color: theme.colors.textSecondary, fontSize: theme.fontSizes.sm, fontStyle: 'italic' },
    error: { color: theme.colors.danger, fontSize: theme.fontSizes.sm },
    retry: {
      color: theme.colors.textPrimary,
      fontSize: theme.fontSizes.sm,
      fontWeight: '600',
      textDecorationLine: 'underline',
    },
    row: { alignItems: 'center', flexDirection: 'row', marginBottom: theme.spacing.sm },
    rowBetween: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between' },
    text: {
      color: theme.colors.textPrimary,
      flex: 1,
      fontSize: theme.fontSizes.sm,
      lineHeight: 20,
    },
    textBold: { fontFamily: theme.fonts.bold },
    wrapper: {
      backgroundColor: theme.colors.transparent,
      borderColor: theme.colors.border,
      borderRadius: theme.radius.md,
      borderWidth: StyleSheet.hairlineWidth,
      marginBottom: theme.spacing.xl,
      padding: theme.spacing.lg,
    },
  });

  const renderBoldText = (value: string) => {
    const parts = value.split('**');
    return (
      <Text style={styles.text}>
        {parts.map((part, idx) =>
          idx % 2 === 1 ? (
            <Text key={idx} style={styles.textBold}>
              {part}
            </Text>
          ) : (
            part
          ),
        )}
      </Text>
    );
  };
  if (!items || items.length === 0) {
    return (
      <Animated.View style={styles.wrapper} entering={FadeIn.duration(180)}>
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
            {infoMessage ?? psy('superpowers.empty', 'Nessun superpotere')}
          </Text>
        )}
      </Animated.View>
    );
  }
  return (
    <Animated.View style={styles.wrapper} entering={FadeIn.duration(180)}>
      {items.map((msg, idx) => (
        <Animated.View
          key={idx}
          style={styles.row}
          entering={FadeInDown.duration(220).delay(idx * 40)}
        >
          <View style={styles.dot} />
          {renderBoldText(msg)}
        </Animated.View>
      ))}
    </Animated.View>
  );
}
