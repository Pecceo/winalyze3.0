import React, { useMemo } from 'react';
import { ActivityIndicator, FlatList, Modal, Pressable, View } from 'react-native';
import { Button } from 'react-native-paper';

import { Text, useAppTheme } from '@/core/theme';

import type { App11MetricStatus } from '../services/app11Catalog';
import type { App11LeaderboardSampleClass } from '../services/app11Leaderboard';
import type {
  App11DetailContext,
  App11SessionScope,
  App11VenueFilter,
} from '../services/app11Session';

export type App11ExplorePlayersRequest = {
  metricId: 'player_goals';
  scope: App11SessionScope;
  clubId: string;
  returnContext: App11DetailContext;
};

export type App11ExplorePlayersAvailability = {
  metricId: 'player_goals';
  equivalentTo: 'team_goals_for';
  status: App11MetricStatus;
  certification: 'certified' | 'uncertified';
  scope: App11SessionScope;
};

export type App11MetricDetailMatch = {
  id: string;
  fixtureId: string | null;
  navigationAllowed: boolean;
  matchLabel: string;
  opponentLabel: string;
  resultLabel: string | null;
  valueLabel: string;
};

export type App11MetricDetail = {
  metricId: 'team_goals_for' | 'team_goals_against' | 'player_goals';
  participantId: string | null;
  participantLabel: string;
  profileRouteAvailable: boolean;
  metricTitle: string;
  measureLabel: string;
  valueLabel: string;
  secondaryValueLabel: string | null;
  rank: number | null;
  sampleClass: App11LeaderboardSampleClass;
  sampleLabel: string | null;
  coverageLabel: string | null;
  formulaLabel: string | null;
  benchmarkLabel: string | null;
  matches: readonly App11MetricDetailMatch[];
};

export type App11MetricDetailSheetCopy = {
  close: string;
  rank: (rank: number) => string;
  sampleStatus: Record<App11LeaderboardSampleClass, string>;
  coverage: string;
  formula: string;
  benchmark: string;
  matchesTitle: string;
  emptyMatches: string;
  matchAction: (opponent: string) => string;
  profile: string;
  explorePlayers: string;
  loading: string;
  loadMore: string;
  retry: string;
  error: string;
};

export type App11MetricDetailSheetProps = {
  visible: boolean;
  detail: App11MetricDetail | null;
  loadingMore?: boolean;
  hasMore?: boolean;
  error?: boolean;
  onDismiss: () => void;
  onProfilePress?: (participantId: string) => void;
  explorePlayers?: {
    venue: App11VenueFilter;
    sourceScope: App11SessionScope;
    sourceContextKey: string;
    sourceSnapshotId: string;
    playerMetric: App11ExplorePlayersAvailability;
    returnContext: App11DetailContext | null;
  };
  onExplorePlayersPress?: (request: App11ExplorePlayersRequest) => void;
  onMatchPress?: (fixtureId: string) => void;
  onLoadMore?: () => void;
  onRetry?: () => void;
  copy: App11MetricDetailSheetCopy;
  testID?: string;
};

export function App11MetricDetailSheet({
  visible,
  detail,
  loadingMore = false,
  hasMore = false,
  error = false,
  onDismiss,
  onProfilePress,
  explorePlayers,
  onExplorePlayersPress,
  onMatchPress,
  onLoadMore,
  onRetry,
  copy,
  testID = 'league.statistics.app11.detail',
}: App11MetricDetailSheetProps) {
  const theme = useAppTheme();
  const canExplorePlayers = Boolean(
    detail &&
    detail.metricId === 'team_goals_for' &&
    detail.participantId &&
    explorePlayers?.venue === 'all' &&
    explorePlayers.playerMetric.metricId === 'player_goals' &&
    explorePlayers.playerMetric.equivalentTo === 'team_goals_for' &&
    explorePlayers.playerMetric.status === 'ready' &&
    explorePlayers.playerMetric.certification === 'certified' &&
    hasSeasonScope(explorePlayers.sourceScope) &&
    sameSeasonScope(explorePlayers.sourceScope, explorePlayers.playerMetric.scope) &&
    explorePlayers.returnContext?.participantId === detail.participantId &&
    explorePlayers.returnContext.snapshotId === explorePlayers.sourceSnapshotId &&
    explorePlayers.sourceContextKey.length > 0 &&
    explorePlayers.returnContext.contextKey === explorePlayers.sourceContextKey &&
    onExplorePlayersPress,
  );
  const styles = useMemo(
    () => ({
      backdrop: { ...absoluteFill, backgroundColor: 'rgba(0,0,0,0.64)' },
      close: {
        alignItems: 'center' as const,
        borderColor: theme.colors.border,
        borderRadius: theme.borderRadii.pill,
        borderWidth: 1,
        justifyContent: 'center' as const,
        minHeight: 44,
        minWidth: 72,
        paddingHorizontal: theme.spacing.sm,
      },
      closeLabel: { color: theme.colors.textSecondary, fontSize: theme.fontSizes.xs },
      content: { paddingBottom: theme.spacing['6xl'], paddingHorizontal: theme.spacing.md },
      error: {
        backgroundColor: theme.colors.surfaceAlt ?? theme.colors.surface,
        borderRadius: theme.borderRadii.md,
        marginTop: theme.spacing.sm,
        padding: theme.spacing.md,
      },
      header: {
        alignItems: 'center' as const,
        flexDirection: 'row' as const,
        gap: theme.spacing.sm,
        justifyContent: 'space-between' as const,
        padding: theme.spacing.md,
      },
      item: {
        alignItems: 'center' as const,
        borderTopColor: theme.colors.border,
        borderTopWidth: 1,
        flexDirection: 'row' as const,
        gap: theme.spacing.md,
        minHeight: 76,
        paddingVertical: theme.spacing.sm,
      },
      itemMeta: { color: theme.colors.textSecondary, fontSize: theme.fontSizes.xs, marginTop: 3 },
      matchIdentity: { flex: 1 },
      itemTitle: {
        color: theme.colors.textPrimary,
        fontFamily: theme.fonts.semibold,
        fontSize: theme.fontSizes.sm,
      },
      itemValue: {
        color: theme.colors.textPrimary,
        fontFamily: theme.fonts.bold,
        fontSize: theme.fontSizes.sm,
      },
      label: {
        color: theme.colors.textMuted,
        fontSize: theme.fontSizes.xs,
        marginTop: theme.spacing.sm,
      },
      panel: {
        backgroundColor: theme.colors.background,
        borderTopLeftRadius: theme.borderRadii.lg,
        borderTopRightRadius: theme.borderRadii.lg,
        maxHeight: '90%' as const,
        overflow: 'hidden' as const,
        paddingBottom: theme.spacing.md,
      },
      profile: {
        alignSelf: 'flex-start' as const,
        backgroundColor: theme.colors.accent,
        borderRadius: theme.borderRadii.pill,
        justifyContent: 'center' as const,
        marginTop: theme.spacing.md,
        minHeight: 48,
        paddingHorizontal: theme.spacing.lg,
      },
      profileLabel: {
        color: theme.colors.textPrimary,
        fontFamily: theme.fonts.semibold,
        fontSize: theme.fontSizes.sm,
      },
      root: { flex: 1, justifyContent: 'flex-end' as const },
      summary: {
        backgroundColor: theme.colors.surface,
        borderColor: theme.colors.border,
        borderRadius: theme.borderRadii.md,
        borderWidth: 1,
        marginBottom: theme.spacing.md,
        padding: theme.spacing.md,
      },
      summaryLabel: { color: theme.colors.textSecondary, fontSize: theme.fontSizes.xs },
      summaryRank: {
        color: theme.colors.accent,
        fontFamily: theme.fonts.semibold,
        fontSize: theme.fontSizes.sm,
        marginTop: theme.spacing.xs,
      },
      summaryValue: {
        color: theme.colors.textPrimary,
        fontFamily: theme.fonts.bold,
        fontSize: theme.fontSizes.xl,
        marginTop: theme.spacing.sm,
      },
      title: {
        color: theme.colors.textPrimary,
        flex: 1,
        fontFamily: theme.fonts.bold,
        fontSize: theme.fontSizes.lg,
      },
    }),
    [theme],
  );

  const summary = detail ? (
    <View style={styles.content}>
      <View style={styles.summary}>
        <Text style={styles.summaryLabel}>
          {detail.metricTitle} · {detail.measureLabel}
        </Text>
        <Text style={styles.summaryValue}>{detail.valueLabel}</Text>
        {detail.secondaryValueLabel ? (
          <Text style={styles.summaryLabel}>{detail.secondaryValueLabel}</Text>
        ) : null}
        {detail.rank !== null ? (
          <Text style={styles.summaryRank}>{copy.rank(detail.rank)}</Text>
        ) : null}
        <Text style={styles.itemMeta}>{copy.sampleStatus[detail.sampleClass]}</Text>
        {detail.sampleLabel ? <Text style={styles.itemMeta}>{detail.sampleLabel}</Text> : null}
        {detail.coverageLabel ? (
          <Text style={styles.itemMeta}>
            {copy.coverage}: {detail.coverageLabel}
          </Text>
        ) : null}
        {detail.formulaLabel ? (
          <Text style={styles.itemMeta}>
            {copy.formula}: {detail.formulaLabel}
          </Text>
        ) : null}
        {detail.benchmarkLabel ? (
          <Text style={styles.itemMeta}>
            {copy.benchmark}: {detail.benchmarkLabel}
          </Text>
        ) : null}
        {detail.profileRouteAvailable && detail.participantId ? (
          <Pressable
            accessibilityRole="button"
            onPress={() => onProfilePress?.(detail.participantId!)}
            style={styles.profile}
            testID={`${testID}.profile`}
          >
            <Text style={styles.profileLabel}>{copy.profile}</Text>
          </Pressable>
        ) : null}
        {canExplorePlayers &&
        explorePlayers &&
        detail?.participantId &&
        explorePlayers.returnContext ? (
          <Button
            mode="contained"
            onPress={() =>
              onExplorePlayersPress?.({
                metricId: 'player_goals',
                scope: explorePlayers.sourceScope,
                clubId: detail.participantId!,
                returnContext: explorePlayers.returnContext!,
              })
            }
            testID={`${testID}.explorePlayers`}
          >
            {copy.explorePlayers}
          </Button>
        ) : null}
      </View>
      <Text style={styles.label}>{copy.matchesTitle}</Text>
    </View>
  ) : null;

  return (
    <Modal
      animationType="slide"
      onRequestClose={onDismiss}
      transparent
      visible={visible && detail !== null}
      testID={testID}
    >
      {detail ? (
        <View style={styles.root} testID={`${testID}.root`}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={copy.close}
            onPress={onDismiss}
            style={styles.backdrop}
            testID={`${testID}.backdrop`}
          />
          <View style={styles.panel}>
            <View style={styles.header}>
              <Text style={styles.title} numberOfLines={2}>
                {detail.participantLabel}
              </Text>
              <Pressable
                accessibilityRole="button"
                onPress={onDismiss}
                style={styles.close}
                testID={`${testID}.close`}
              >
                <Text style={styles.closeLabel}>{copy.close}</Text>
              </Pressable>
            </View>
            <FlatList
              data={detail.matches}
              keyExtractor={(item) => item.id}
              ListHeaderComponent={summary}
              ListEmptyComponent={
                error ? null : <Text style={styles.itemMeta}>{copy.emptyMatches}</Text>
              }
              renderItem={({ item }) => {
                const canNavigate = Boolean(
                  item.fixtureId && item.navigationAllowed && onMatchPress,
                );
                return (
                  <View style={styles.item}>
                    <View style={styles.matchIdentity}>
                      <Text style={styles.itemTitle}>{item.matchLabel}</Text>
                      <Text style={styles.itemMeta}>
                        {item.opponentLabel}
                        {item.resultLabel ? ` · ${item.resultLabel}` : ''}
                      </Text>
                    </View>
                    <Text style={styles.itemValue}>{item.valueLabel}</Text>
                    {canNavigate ? (
                      <Button
                        mode="text"
                        onPress={() => onMatchPress?.(item.fixtureId!)}
                        accessibilityLabel={copy.matchAction(item.opponentLabel)}
                        testID={`${testID}.match.${item.id}`}
                      >
                        {copy.matchAction(item.opponentLabel)}
                      </Button>
                    ) : null}
                  </View>
                );
              }}
              ListFooterComponent={
                <View>
                  {loadingMore ? <ActivityIndicator accessibilityLabel={copy.loading} /> : null}
                  {error ? (
                    <View style={styles.error}>
                      <Text style={styles.itemMeta}>{copy.error}</Text>
                      {onRetry ? (
                        <Button mode="text" onPress={onRetry}>
                          {copy.retry}
                        </Button>
                      ) : null}
                    </View>
                  ) : null}
                  {hasMore && !loadingMore && !error && onLoadMore ? (
                    <Button mode="text" onPress={onLoadMore} testID={`${testID}.loadMore`}>
                      {copy.loadMore}
                    </Button>
                  ) : null}
                </View>
              }
              contentContainerStyle={styles.content}
              testID={`${testID}.matches`}
            />
          </View>
        </View>
      ) : null}
    </Modal>
  );
}

const absoluteFill = { position: 'absolute' as const, top: 0, right: 0, bottom: 0, left: 0 };

function hasSeasonScope(scope: App11SessionScope): boolean {
  return Boolean(scope.leagueId.trim() && scope.seasonId?.trim());
}

function sameSeasonScope(left: App11SessionScope, right: App11SessionScope): boolean {
  return left.leagueId === right.leagueId && left.seasonId === right.seasonId;
}
