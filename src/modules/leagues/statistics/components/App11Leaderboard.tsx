import React, { useMemo, type ReactNode } from 'react';
import { ActivityIndicator, Pressable, ScrollView, TextInput, View } from 'react-native';
import { Button } from 'react-native-paper';
import Animated from 'react-native-reanimated';

import { Text, useAppTheme } from '@/core/theme';
import { Image } from '@/shared/components/SafeImage';
import { useLeagueTabScroll } from '@/shared/hooks/useLeagueTabScroll';

import {
  app11BarRatio,
  type App11BarScale,
  type App11LeaderboardRow,
  type App11PodiumGroup,
} from '../services/app11Leaderboard';
import type { App11SampleFilter } from '../services/app11Session';

export type App11LeaderboardCopy = {
  rank: (rank: number) => string;
  classified: string;
  provisional: string;
  partial: string;
  partialPodium: string;
  empty: string;
  unavailable: string;
  allZeroPodiumSuppressed: string;
  retry: string;
  loadMore: string;
  loading: string;
  sampleFilters: Record<App11SampleFilter, string>;
  sampleFilterAccessibility: string;
  searchAccessibilityLabel: string;
  searchPlaceholder: string;
};

export type App11LeaderboardProps = {
  title: string;
  measureLabel: string;
  rows: readonly App11LeaderboardRow[];
  podium: readonly App11PodiumGroup<App11LeaderboardRow>[];
  availability: 'ready' | 'partial' | 'unavailable';
  comparable?: boolean;
  availabilityReason?: string | null;
  allValuesZero?: boolean;
  coverageLabel?: string | null;
  populationSummary?: string | null;
  sampleFilter?: App11SampleFilter;
  sampleCounts?: Record<App11SampleFilter, number> | null;
  onSampleFilterChange?: (filter: App11SampleFilter) => void;
  searchValue?: string;
  onSearchChange?: (value: string) => void;
  barScale?: App11BarScale | null;
  loading?: boolean;
  loadingMore?: boolean;
  error?: boolean;
  hasMore?: boolean;
  onRetry?: () => void;
  onLoadMore?: () => void;
  onItemPress: (item: App11LeaderboardRow) => void;
  headerAccessory?: ReactNode;
  copy: App11LeaderboardCopy;
  testID?: string;
};

const MEDALS: Record<number, string> = {
  1: '#E8B83D',
  2: '#C0C5CE',
  3: '#C08A5A',
};

export function App11Leaderboard({
  title,
  measureLabel,
  rows,
  podium,
  availability,
  comparable = true,
  availabilityReason,
  allValuesZero = false,
  coverageLabel,
  populationSummary,
  sampleFilter = 'all',
  sampleCounts,
  onSampleFilterChange,
  searchValue = '',
  onSearchChange,
  barScale,
  loading = false,
  loadingMore = false,
  error = false,
  hasMore = false,
  onRetry,
  onLoadMore,
  onItemPress,
  headerAccessory,
  copy,
  testID = 'league.statistics.app11.leaderboard',
}: App11LeaderboardProps) {
  const leagueScroll = useLeagueTabScroll();
  const theme = useAppTheme();
  const styles = useMemo(
    () => ({
      banner: {
        backgroundColor: theme.colors.surface,
        borderColor: theme.colors.border,
        borderRadius: theme.borderRadii.md,
        borderWidth: 1,
        marginBottom: theme.spacing.sm,
        padding: theme.spacing.sm,
      },
      bannerText: { color: theme.colors.textSecondary, fontSize: theme.fontSizes.xs },
      bar: {
        backgroundColor: theme.colors.accent,
        bottom: 0,
        left: 0,
        opacity: 0.1,
        position: 'absolute' as const,
        top: 0,
      },
      empty: {
        backgroundColor: theme.colors.surface,
        borderColor: theme.colors.border,
        borderRadius: theme.borderRadii.md,
        borderWidth: 1,
        marginTop: theme.spacing.md,
        padding: theme.spacing.md,
      },
      emptyText: { color: theme.colors.textSecondary, fontSize: theme.fontSizes.sm },
      footer: { alignItems: 'center' as const, paddingVertical: theme.spacing.md },
      header: { paddingBottom: theme.spacing.sm },
      item: {
        backgroundColor: theme.colors.surface,
        borderColor: theme.colors.border,
        borderRadius: theme.borderRadii.md,
        borderWidth: 1,
        marginBottom: theme.spacing.xs,
        overflow: 'hidden' as const,
        position: 'relative' as const,
      },
      itemContent: {
        alignItems: 'center' as const,
        flexDirection: 'row' as const,
        gap: theme.spacing.sm,
        minHeight: 58,
        paddingHorizontal: theme.spacing.md,
        paddingVertical: theme.spacing.sm,
      },
      itemDetails: { flex: 1, minWidth: 0 },
      itemLabel: {
        color: theme.colors.textPrimary,
        flex: 1,
        fontFamily: theme.fonts.medium,
        fontSize: theme.fontSizes.sm,
      },
      itemMeta: { color: theme.colors.textMuted, fontSize: theme.fontSizes.xs, marginTop: 2 },
      itemRank: {
        color: theme.colors.textSecondary,
        fontFamily: theme.fonts.semibold,
        fontSize: theme.fontSizes.xs,
        minWidth: 26,
        textAlign: 'center' as const,
      },
      itemValue: {
        color: theme.colors.textPrimary,
        fontFamily: theme.fonts.bold,
        fontSize: theme.fontSizes.sm,
        textAlign: 'right' as const,
      },
      logo: { borderRadius: 16, height: 32, width: 32 },
      logoFallback: {
        alignItems: 'center' as const,
        backgroundColor: theme.colors.surfaceAlt ?? theme.colors.surface,
        borderRadius: 16,
        height: 32,
        justifyContent: 'center' as const,
        width: 32,
      },
      logoFallbackText: { color: theme.colors.textMuted, fontSize: theme.fontSizes.xs },
      podiumCard: {
        alignItems: 'center' as const,
        backgroundColor: theme.colors.surface,
        borderColor: theme.colors.border,
        borderRadius: theme.borderRadii.md,
        borderWidth: 1,
        marginRight: theme.spacing.xs,
        minHeight: 122,
        padding: theme.spacing.sm,
        width: 112,
      },
      podiumGroup: { marginBottom: theme.spacing.sm },
      podiumGroupTitle: {
        color: theme.colors.textSecondary,
        fontFamily: theme.fonts.semibold,
        fontSize: theme.fontSizes.xs,
        marginBottom: theme.spacing.xs,
      },
      podiumImage: { borderRadius: 19, height: 38, width: 38 },
      podiumLabel: {
        color: theme.colors.textPrimary,
        fontFamily: theme.fonts.medium,
        fontSize: theme.fontSizes.xs,
        marginTop: theme.spacing.xs,
        textAlign: 'center' as const,
      },
      podiumRank: { fontFamily: theme.fonts.bold, fontSize: theme.fontSizes.xs },
      podiumScroll: { flexDirection: 'row' as const },
      podiumValue: {
        color: theme.colors.textPrimary,
        fontFamily: theme.fonts.bold,
        fontSize: theme.fontSizes.md,
        marginTop: theme.spacing.xs,
      },
      sectionTitle: {
        color: theme.colors.textPrimary,
        fontFamily: theme.fonts.bold,
        fontSize: theme.fontSizes.lg,
      },
      sampleFilters: {
        flexDirection: 'row' as const,
        flexWrap: 'wrap' as const,
        gap: theme.spacing.xs,
        marginTop: theme.spacing.sm,
      },
      sampleFilterOption: {
        backgroundColor: theme.colors.surface,
        borderColor: theme.colors.border,
        borderRadius: theme.borderRadii.pill,
        borderWidth: 1,
        minHeight: 40,
        justifyContent: 'center' as const,
        paddingHorizontal: theme.spacing.md,
      },
      sampleFilterOptionActive: {
        backgroundColor: theme.colors.accent,
        borderColor: theme.colors.accent,
      },
      sampleFilterText: { color: theme.colors.textSecondary, fontSize: theme.fontSizes.xs },
      sampleFilterTextActive: { color: theme.colors.textPrimary, fontFamily: theme.fonts.semibold },
      search: {
        backgroundColor: theme.colors.surface,
        borderColor: theme.colors.border,
        borderRadius: theme.borderRadii.md,
        borderWidth: 1,
        color: theme.colors.textPrimary,
        fontSize: theme.fontSizes.sm,
        marginTop: theme.spacing.sm,
        minHeight: 48,
        paddingHorizontal: theme.spacing.md,
      },
      subtitle: { color: theme.colors.textSecondary, fontSize: theme.fontSizes.xs, marginTop: 3 },
    }),
    [theme],
  );

  const header = (
    <View style={styles.header}>
      {headerAccessory}
      <Text style={styles.sectionTitle}>{title}</Text>
      <Text style={styles.subtitle}>{measureLabel}</Text>
      {coverageLabel ? <Text style={styles.subtitle}>{coverageLabel}</Text> : null}
      {populationSummary ? (
        <View style={styles.banner} testID={`${testID}.populationSummary`}>
          <Text style={styles.bannerText}>{populationSummary}</Text>
        </View>
      ) : null}
      {availability !== 'unavailable' ? (
        <TextInput
          accessibilityLabel={copy.searchAccessibilityLabel}
          onChangeText={onSearchChange}
          placeholder={copy.searchPlaceholder}
          placeholderTextColor={theme.colors.textMuted}
          value={searchValue}
          style={styles.search}
          testID={`${testID}.search`}
        />
      ) : null}
      {sampleCounts ? (
        <View style={styles.sampleFilters} accessibilityLabel={copy.sampleFilterAccessibility}>
          {(['all', 'classified', 'provisional'] as const).map((filter) => {
            const selected = sampleFilter === filter;
            return (
              <Pressable
                key={filter}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                onPress={() => onSampleFilterChange?.(filter)}
                style={[
                  styles.sampleFilterOption,
                  selected ? styles.sampleFilterOptionActive : null,
                ]}
                testID={`${testID}.sampleFilter.${filter}`}
              >
                <Text
                  style={[styles.sampleFilterText, selected ? styles.sampleFilterTextActive : null]}
                >
                  {copy.sampleFilters[filter]} · {sampleCounts[filter]}
                </Text>
              </Pressable>
            );
          })}
        </View>
      ) : null}
      {availability === 'partial' ? (
        <View style={styles.banner} testID={`${testID}.partial`}>
          <Text style={styles.bannerText}>{availabilityReason ?? copy.partial}</Text>
        </View>
      ) : null}
      {loading ? (
        <View style={styles.footer} testID={`${testID}.loading`}>
          <ActivityIndicator accessibilityLabel={copy.loading} />
        </View>
      ) : null}
      {availability !== 'unavailable' && comparable && podium.length > 0 ? (
        <View testID={`${testID}.podium`}>
          {availability === 'partial' ? (
            <Text style={styles.podiumGroupTitle}>{copy.partialPodium}</Text>
          ) : null}
          {podium.map((group) => (
            <View
              key={group.rank}
              style={styles.podiumGroup}
              testID={`${testID}.podium.rank.${group.rank}`}
            >
              <Text style={styles.podiumGroupTitle}>{copy.rank(group.rank)}</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.podiumScroll}
              >
                {group.participants.map((participant) => (
                  <Pressable
                    key={participant.id}
                    accessibilityRole="button"
                    accessibilityLabel={`${copy.rank(group.rank)} ${participant.label}, ${participant.value}`}
                    onPress={() => onItemPress(participant)}
                    style={[
                      styles.podiumCard,
                      { borderColor: MEDALS[group.rank] ?? theme.colors.border },
                    ]}
                    testID={`${testID}.podium.item.${participant.id}`}
                  >
                    {participant.imageUri ? (
                      <Image
                        source={{ uri: participant.imageUri }}
                        style={styles.podiumImage}
                        contentFit="contain"
                      />
                    ) : (
                      <View style={styles.logoFallback}>
                        <Text style={styles.logoFallbackText}>{participant.label.slice(0, 1)}</Text>
                      </View>
                    )}
                    <Text
                      style={[
                        styles.podiumRank,
                        { color: MEDALS[group.rank] ?? theme.colors.textSecondary },
                      ]}
                    >
                      {group.rank}
                    </Text>
                    <Text style={styles.podiumValue}>{participant.value}</Text>
                    <Text style={styles.podiumLabel} numberOfLines={2}>
                      {participant.label}
                    </Text>
                  </Pressable>
                ))}
              </ScrollView>
            </View>
          ))}
        </View>
      ) : null}
      {availability === 'ready' && allValuesZero ? (
        <View style={styles.banner} testID={`${testID}.podiumSuppressed`}>
          <Text style={styles.bannerText}>{copy.allZeroPodiumSuppressed}</Text>
        </View>
      ) : null}
      {availability === 'unavailable' ? (
        <View style={styles.empty} testID={`${testID}.unavailable`}>
          <Text style={styles.emptyText}>{availabilityReason ?? copy.unavailable}</Text>
        </View>
      ) : null}
      {availability === 'ready' && rows.length === 0 && !loading && !error ? (
        <View style={styles.empty} testID={`${testID}.empty`}>
          <Text style={styles.emptyText}>{copy.empty}</Text>
        </View>
      ) : null}
    </View>
  );

  const footer = (
    <View style={styles.footer}>
      {loadingMore ? <ActivityIndicator accessibilityLabel={copy.loading} /> : null}
      {error && onRetry ? (
        <Button mode="text" onPress={onRetry} testID={`${testID}.retry`}>
          {copy.retry}
        </Button>
      ) : null}
      {hasMore && !loadingMore && !error && onLoadMore ? (
        <Button mode="text" onPress={onLoadMore} testID={`${testID}.loadMore`}>
          {copy.loadMore}
        </Button>
      ) : null}
    </View>
  );

  return (
    <Animated.FlatList
      {...leagueScroll}
      data={availability === 'ready' || availability === 'partial' ? rows : []}
      keyExtractor={(item) => item.id}
      ListHeaderComponent={header}
      ListFooterComponent={footer}
      onEndReached={() => {
        if (hasMore && !loadingMore && !error) onLoadMore?.();
      }}
      onEndReachedThreshold={0.45}
      renderItem={({ item }) => {
        const ratio = comparable && barScale ? app11BarRatio(item.value, barScale) : null;
        const label = item.rank === null ? item.label : `${copy.rank(item.rank)} ${item.label}`;
        const statusLabel =
          item.sampleClass === 'provisional'
            ? copy.provisional
            : item.sampleClass === 'unavailable'
              ? copy.unavailable
              : copy.classified;
        return (
          <View style={styles.item}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${label}, ${item.value}, ${statusLabel}${item.sampleLabel ? `, ${item.sampleLabel}` : ''}`}
              onPress={() => onItemPress(item)}
              style={styles.itemContent}
              testID={`${testID}.row.${item.id}`}
            >
              {ratio !== null ? (
                <View
                  pointerEvents="none"
                  style={[styles.bar, { width: `${Math.round(ratio * 100)}%` }]}
                  testID={`${testID}.row.${item.id}.bar`}
                />
              ) : null}
              <Text style={styles.itemRank}>{item.rank === null ? '—' : item.rank}</Text>
              {item.imageUri ? (
                <Image source={{ uri: item.imageUri }} style={styles.logo} contentFit="contain" />
              ) : (
                <View style={styles.logoFallback}>
                  <Text style={styles.logoFallbackText}>{item.label.slice(0, 1)}</Text>
                </View>
              )}
              <View style={styles.itemDetails}>
                <Text style={styles.itemLabel} numberOfLines={2}>
                  {item.label}
                </Text>
                {item.subLabel ? (
                  <Text style={styles.itemMeta} numberOfLines={1}>
                    {item.subLabel}
                  </Text>
                ) : null}
                {item.sampleLabel ? <Text style={styles.itemMeta}>{item.sampleLabel}</Text> : null}
              </View>
              <View>
                <Text style={styles.itemValue}>{item.value}</Text>
                {item.secondaryValue ? (
                  <Text style={styles.itemMeta}>{item.secondaryValue}</Text>
                ) : null}
              </View>
            </Pressable>
          </View>
        );
      }}
      contentContainerStyle={{ paddingBottom: theme.spacing['6xl'] }}
      testID={testID}
    />
  );
}
