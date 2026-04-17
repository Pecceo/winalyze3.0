/* eslint-disable react-native/no-raw-text, react-native/no-unused-styles */
import { LinearGradient } from 'expo-linear-gradient';
import React, { useMemo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Text as AppText, useAppTheme } from '@/core/theme';

import { hw } from '../i18n/register';

type SearchLaunchPanelProps = {
  onPress: () => void;
  disabled?: boolean;
  estimatedRuns?: number;
};

export function SearchLaunchPanel({
  onPress,
  disabled = false,
  estimatedRuns = 4,
}: SearchLaunchPanelProps): React.ReactElement {
  const theme = useAppTheme();

  const styles = useMemo(
    () =>
      StyleSheet.create({
        button: {
          alignItems: 'center',
          backgroundColor: theme.colors.accent,
          borderRadius: theme.borderRadii.pill,
          justifyContent: 'center',
          marginTop: theme.spacing.xl,
          opacity: disabled ? 0.5 : 1,
          paddingHorizontal: theme.spacing.xl,
          paddingVertical: theme.spacing.md,
        },
        hero: {
          borderColor: theme.colors.glassBorder,
          borderRadius: theme.borderRadii.xl,
          borderWidth: 1,
          overflow: 'hidden',
        },
        heroBody: {
          padding: theme.spacing.xl,
        },
        metaGrid: {
          flexDirection: 'row',
          gap: theme.spacing.sm,
          marginTop: theme.spacing.lg,
        },
        metaPill: {
          backgroundColor: theme.colors.glassOverlay,
          borderColor: theme.colors.glassBorder,
          borderRadius: theme.borderRadii.lg,
          borderWidth: 1,
          flex: 1,
          paddingHorizontal: theme.spacing.md,
          paddingVertical: theme.spacing.md,
        },
        overline: {
          letterSpacing: 1.4,
          textTransform: 'uppercase',
        },
      }),
    [disabled, theme],
  );

  return (
    <LinearGradient
      colors={[theme.colors.surfaceElevated, theme.colors.surface, theme.colors.surfaceAlt]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.hero}
    >
      <View style={styles.heroBody}>
        <AppText variant="caption" style={styles.overline}>
          WinAI / Premium Search
        </AppText>
        <AppText variant="header" style={{ marginTop: theme.spacing.sm }}>
          {hw('hero.title', 'WinAI Vault Scan')}
        </AppText>
        <AppText variant="bodyMuted" style={{ marginTop: theme.spacing.md }}>
          {hw(
            'hero.subtitle',
            'Lancia una scansione scenica e sblocca le valuebet già calibrate dal database.',
          )}
        </AppText>

        <View style={styles.metaGrid}>
          <View style={styles.metaPill}>
            <AppText variant="caption">{hw('hero.meta.valuebets', 'Valuebet archiviate')}</AppText>
            <AppText variant="sectionTitle" style={{ marginTop: theme.spacing.xs }}>
              DB Ready
            </AppText>
          </View>
          <View style={styles.metaPill}>
            <AppText variant="caption">{hw('hero.meta.bankroll', 'Bankroll duale')}</AppText>
            <AppText variant="sectionTitle" style={{ marginTop: theme.spacing.xs }}>
              Flat + Kelly
            </AppText>
          </View>
          <View style={styles.metaPill}>
            <AppText variant="caption">{hw('hero.meta.runs', 'Run settimanali')}</AppText>
            <AppText variant="sectionTitle" style={{ marginTop: theme.spacing.xs }}>
              {estimatedRuns}
            </AppText>
          </View>
        </View>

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
    </LinearGradient>
  );
}
