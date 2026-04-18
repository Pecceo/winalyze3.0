/* eslint-disable react-native/no-raw-text */
import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Text as AppText, useAppTheme } from '@/core/theme';

import { hw } from '../i18n/register';

type SearchLaunchPanelProps = {
  onPress: () => void;
  disabled?: boolean;
};

export function SearchLaunchPanel({
  onPress,
  disabled = false,
}: SearchLaunchPanelProps): React.ReactElement {
  const theme = useAppTheme();
  const styles = StyleSheet.create({
    button: {
      alignItems: 'center',
      backgroundColor: theme.colors.accent,
      borderRadius: theme.borderRadii.pill,
      justifyContent: 'center',
      marginTop: theme.spacing.lg,
      opacity: disabled ? 0.5 : 1,
      paddingHorizontal: theme.spacing.xl,
      paddingVertical: theme.spacing.md,
    },
    card: {
      backgroundColor: theme.colors.surface,
      borderColor: theme.colors.border,
      borderRadius: theme.borderRadii.xl,
      borderWidth: 1,
      padding: theme.spacing.xl,
    },
  });

  return (
    <View style={styles.card}>
      <AppText variant="header">WinAI</AppText>
      <AppText variant="bodyMuted" style={{ marginTop: theme.spacing.sm }}>
        {hw('hero.subtitle', 'Scansione archivio valuebet')}
      </AppText>

      <Pressable
        accessibilityLabel={hw('hero.cta', 'Ricerca valuebet')}
        accessibilityRole="button"
        disabled={disabled}
        onPress={onPress}
        style={styles.button}
        testID="winai-search-button"
      >
        <AppText variant="search">{hw('hero.cta', 'Ricerca valuebet')}</AppText>
      </Pressable>
    </View>
  );
}
