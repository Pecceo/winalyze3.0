import { BlurView } from 'expo-blur';
import React, { useMemo } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { Text, useAppTheme } from '@/core/theme';
import type { PlayerCompetitionScope } from '@/modules/player/common/competitionScope';
import {
  FiltersToggle,
  LoadingState,
  Per90Toggle,
  StatsTable,
  usePlayerStatHighlights,
  usePlayerStatistics,
  type Suffix,
} from '@/modules/player/statistics';
import { registerPlayerStatisticsI18n } from '@/modules/player/statistics/i18n/register';
import { AppEmptyState, AppErrorState } from '@/shared/ui/states';

import { lr } from '../i18n/register';

type Props = {
  playerId: string | number;
  playerName?: string | null;
  competitionScope?: PlayerCompetitionScope;
  onClose: () => void;
};

const withAlpha = (hex: string, alpha: number) => {
  const normalized = hex.replace('#', '');
  const numeric = Number.parseInt(normalized, 16);

  if (normalized.length !== 6 || Number.isNaN(numeric)) {
    return hex;
  }

  const red = (numeric >> 16) & 255;
  const green = (numeric >> 8) & 255;
  const blue = numeric & 255;

  return `rgba(${red}, ${green}, ${blue}, ${alpha})`;
};

export function ResearchSeasonStatsModal({
  playerId,
  playerName,
  competitionScope,
  onClose,
}: Props) {
  registerPlayerStatisticsI18n();
  const theme = useAppTheme();
  const { filter, per90, suffix, row, query, actions } = usePlayerStatistics(
    playerId,
    competitionScope,
  );
  const { highlightedKeys } = usePlayerStatHighlights({
    playerId,
    row,
    filter,
    per90,
    isGoalkeeper: false,
    ...(competitionScope ? { competitionScope } : {}),
  });

  const styles = useMemo(
    () => ({
      backdrop: {
        backgroundColor: withAlpha(theme.colors.black, 0.35),
        bottom: 0,
        left: 0,
        position: 'absolute' as const,
        right: 0,
        top: 0,
      },
      blur: {
        bottom: 0,
        left: 0,
        position: 'absolute' as const,
        right: 0,
        top: 0,
      },
      layer: {
        alignItems: 'center' as const,
        flex: 1,
        justifyContent: 'center' as const,
      },
      card: {
        backgroundColor: withAlpha(theme.colors.black, 0.78),
        borderColor: theme.colors.border,
        borderRadius: theme.radius.lg,
        borderWidth: StyleSheet.hairlineWidth,
        maxHeight: '82%' as const,
        maxWidth: 420,
        padding: theme.spacing.md,
        width: '90%' as const,
      },
      closeButton: {
        alignItems: 'center' as const,
        height: theme.spacing.xl,
        justifyContent: 'center' as const,
        position: 'absolute' as const,
        right: theme.spacing.sm,
        top: theme.spacing.sm,
        width: theme.spacing.xl,
        zIndex: 2,
      },
      closeText: {
        color: theme.colors.textPrimary,
        fontFamily: theme.fonts.bold,
        fontSize: theme.fontSizes.lg,
      },
      content: {
        paddingBottom: theme.spacing.md,
        paddingTop: theme.spacing.sm,
      },
      scroll: {
        maxHeight: 520,
      },
      title: {
        color: theme.colors.textPrimary,
        fontFamily: theme.fonts.bold,
        fontSize: theme.fontSizes.lg,
        marginBottom: theme.spacing.md,
        paddingHorizontal: theme.spacing.xl,
        textAlign: 'center' as const,
      },
    }),
    [theme],
  );

  return (
    <Modal transparent animationType="fade" visible onRequestClose={onClose}>
      <View style={styles.layer} testID="league.research.seasonStats.layer">
        <BlurView intensity={25} pointerEvents="none" tint="dark" style={styles.blur} />
        <Pressable
          accessibilityRole="button"
          onPress={onClose}
          style={styles.backdrop}
          testID="league.research.seasonStats.backdropPress"
        />
        <View style={styles.card} testID="league.research.seasonStats.modal">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={lr('actions.close', 'Chiudi')}
            onPress={onClose}
            style={styles.closeButton}
          >
            <Text style={styles.closeText}>×</Text>
          </Pressable>
          <Text style={styles.title}>
            {lr('modals.seasonStatsTitle', 'Statistiche stagionali')}
            {playerName ? ` - ${playerName}` : ''}
          </Text>
          {query.isPending ? (
            <LoadingState />
          ) : query.isError ? (
            <AppErrorState
              title={lr('errorTitle', 'Errore')}
              onRetry={() => query.refetch()}
              retryLabel={lr('retryLabel', 'Riprova')}
              testID="league.research.seasonStats.error"
            />
          ) : row ? (
            <ScrollView
              style={styles.scroll}
              contentContainerStyle={styles.content}
              nestedScrollEnabled
              showsVerticalScrollIndicator={false}
              testID="league.research.seasonStats.content"
            >
              <FiltersToggle value={filter} onChange={actions.setFilter} />
              <Per90Toggle value={per90} onChange={actions.togglePer90} />
              <StatsTable
                row={row}
                suffix={suffix as Suffix}
                isGoalkeeper={false}
                highlightedKeys={highlightedKeys}
              />
            </ScrollView>
          ) : (
            <View style={styles.content}>
              <AppEmptyState
                title={lr('modals.seasonStatsEmpty', 'Nessun dato disponibile')}
                testID="league.research.seasonStats.empty"
              />
            </View>
          )}
        </View>
      </View>
    </Modal>
  );
}
