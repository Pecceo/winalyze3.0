/* eslint-disable react-native/no-raw-text, react-native/no-unused-styles, react-native/sort-styles */
import { LinearGradient } from 'expo-linear-gradient';
import React, { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';

import { Text as AppText, useAppTheme } from '@/core/theme';

import { hw } from '../i18n/register';

type SearchSequenceProps = {
  progress: number;
  stageId: string;
};

const STAGE_KEYS: Record<string, string> = {
  sync: 'search.stage.sync',
  vault: 'search.stage.vault',
  pricing: 'search.stage.pricing',
  dispatch: 'search.stage.dispatch',
};

const STAGE_FALLBACKS: Record<string, string> = {
  sync: 'Sincronizzazione motore',
  vault: 'Apertura caveau quote',
  pricing: 'Ricalcolo edge e probabilità',
  dispatch: 'Preparazione dispaccio valuebet',
};

export function SearchSequence({ progress, stageId }: SearchSequenceProps): React.ReactElement {
  const theme = useAppTheme();
  const progressPct = Math.round(progress * 100);
  const stages = useMemo(() => ['sync', 'vault', 'pricing', 'dispatch'], []);

  const styles = useMemo(
    () =>
      StyleSheet.create({
        chip: {
          borderColor: theme.colors.glassBorder,
          borderRadius: theme.borderRadii.pill,
          borderWidth: 1,
          marginRight: theme.spacing.sm,
          paddingHorizontal: theme.spacing.md,
          paddingVertical: theme.spacing.xs,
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
        progressBar: {
          backgroundColor: theme.colors.glassOverlay,
          borderRadius: theme.borderRadii.pill,
          height: 12,
          marginTop: theme.spacing.lg,
          overflow: 'hidden',
        },
        progressFill: {
          borderRadius: theme.borderRadii.pill,
          height: '100%',
        },
        scanGrid: {
          borderColor: theme.colors.border,
          borderRadius: theme.borderRadii.lg,
          borderWidth: 1,
          marginTop: theme.spacing.lg,
          overflow: 'hidden',
          padding: theme.spacing.md,
        },
        scanRow: {
          flexDirection: 'row',
          gap: theme.spacing.sm,
          marginBottom: theme.spacing.sm,
        },
        scanCell: {
          backgroundColor: theme.colors.glassOverlay,
          borderRadius: theme.borderRadii.md,
          flex: 1,
          height: 32,
        },
        stageRow: {
          flexDirection: 'row',
          flexWrap: 'wrap',
          marginTop: theme.spacing.lg,
        },
      }),
    [theme],
  );

  return (
    <LinearGradient
      colors={[theme.colors.surface, theme.colors.surfaceElevated, theme.colors.surfaceAlt]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.hero}
    >
      <View style={styles.heroBody}>
        <AppText variant="caption">WinAI / Vault Sequence</AppText>
        <AppText variant="header" style={{ marginTop: theme.spacing.sm }}>
          {hw('search.title', 'Scansione in corso')}
        </AppText>
        <AppText variant="bodyMuted" style={{ marginTop: theme.spacing.md }}>
          {hw(
            'search.subtitle',
            'WinAI sta sincronizzando il caveau, riprezzando le linee e preparando il dispaccio finale.',
          )}
        </AppText>

        <View style={styles.stageRow}>
          {stages.map((stage) => {
            const isActive = stage === stageId;
            const isPast = stages.indexOf(stage) < stages.indexOf(stageId);
            return (
              <View
                key={stage}
                style={[
                  styles.chip,
                  {
                    backgroundColor: isActive
                      ? theme.colors.accentSoft
                      : isPast
                        ? theme.colors.glassOverlay
                        : theme.colors.transparent,
                  },
                ]}
              >
                <AppText variant="caption">{hw(STAGE_KEYS[stage], STAGE_FALLBACKS[stage])}</AppText>
              </View>
            );
          })}
        </View>

        <View style={styles.progressBar}>
          <LinearGradient
            colors={[theme.colors.accent, theme.colors.appGlowAlt]}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 1, y: 0.5 }}
            style={[styles.progressFill, { width: `${progressPct}%` }]}
          />
        </View>
        <AppText variant="sectionTitle" style={{ marginTop: theme.spacing.md }}>
          {progressPct}%
        </AppText>

        <View style={styles.scanGrid}>
          {[0, 1, 2].map((row) => (
            <View key={row} style={styles.scanRow}>
              {[0, 1, 2].map((cell) => (
                <LinearGradient
                  key={`${row}-${cell}`}
                  colors={[
                    theme.colors.glassOverlay,
                    row + cell <= Math.floor(progress * 8)
                      ? theme.colors.accentSoft
                      : theme.colors.glassOverlay,
                  ]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.scanCell}
                />
              ))}
            </View>
          ))}
        </View>
      </View>
    </LinearGradient>
  );
}
