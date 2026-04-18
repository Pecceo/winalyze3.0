/* eslint-disable react-native/no-raw-text, react-native/sort-styles */
import React from 'react';
import { StyleSheet, View } from 'react-native';

import { Text as AppText, useAppTheme } from '@/core/theme';

import { hw } from '../i18n/register';

type SearchSequenceProps = {
  progress: number;
  stageId: string;
};

export function SearchSequence({ progress, stageId }: SearchSequenceProps): React.ReactElement {
  const theme = useAppTheme();
  const progressPct = Math.round(progress * 100);
  const stageLabels: Record<string, string> = {
    sync: hw('search.stage.sync', 'Sync'),
    vault: hw('search.stage.vault', 'Vault'),
    pricing: hw('search.stage.pricing', 'Pricing'),
    dispatch: hw('search.stage.dispatch', 'Dispatch'),
  };
  const styles = StyleSheet.create({
    card: {
      backgroundColor: theme.colors.surface,
      borderColor: theme.colors.border,
      borderRadius: theme.borderRadii.xl,
      borderWidth: 1,
      gap: theme.spacing.lg,
      padding: theme.spacing.xl,
    },
    progressBar: {
      backgroundColor: theme.colors.surfaceAlt,
      borderRadius: theme.borderRadii.pill,
      height: 10,
      overflow: 'hidden',
    },
    progressFill: {
      backgroundColor: theme.colors.accent,
      borderRadius: theme.borderRadii.pill,
      height: '100%',
    },
    stageRail: {
      flexDirection: 'row',
      gap: theme.spacing.sm,
    },
    stage: {
      backgroundColor: theme.colors.surfaceAlt,
      borderColor: theme.colors.border,
      borderRadius: theme.borderRadii.pill,
      borderWidth: 1,
      paddingHorizontal: theme.spacing.md,
      paddingVertical: theme.spacing.xs,
    },
    stageActive: {
      backgroundColor: theme.colors.accentSoft,
      borderColor: theme.colors.accent,
    },
  });

  return (
    <View style={styles.card}>
      <View>
        <AppText variant="sectionTitle">{hw('search.title', 'Scansione in corso')}</AppText>
        <AppText variant="caption" style={{ marginTop: theme.spacing.xs }}>
          {stageLabels[stageId] ?? hw('search.fallback', 'Scanning')}
        </AppText>
      </View>

      <View style={styles.stageRail}>
        {Object.entries(stageLabels).map(([key, label]) => (
          <View key={key} style={[styles.stage, key === stageId && styles.stageActive]}>
            <AppText variant="caption">{label}</AppText>
          </View>
        ))}
      </View>

      <View style={styles.progressBar}>
        <View style={[styles.progressFill, { width: `${progressPct}%` }]} />
      </View>

      <AppText variant="label">{`${progressPct}%`}</AppText>
    </View>
  );
}
