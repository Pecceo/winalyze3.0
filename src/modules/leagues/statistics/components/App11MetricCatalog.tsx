import React, { useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, TextInput, View } from 'react-native';
import { Button } from 'react-native-paper';
import Animated from 'react-native-reanimated';

import { Text, useAppTheme } from '@/core/theme';
import { useLeagueTabScroll } from '@/shared/hooks/useLeagueTabScroll';

import {
  filterApp11Catalog,
  type App11Area,
  type App11CatalogMetric,
  type App11MetricId,
  type App11MetricGroup,
} from '../services/app11Catalog';

const GROUPS: readonly App11MetricGroup[] = ['attack', 'defense'];

export type App11MetricCatalogCopy = {
  teamsTitle: string;
  playersTitle: string;
  seasonSubtitle: (seasonLabel: string) => string;
  searchAccessibilityLabel: string;
  searchPlaceholder: string;
  groupLabels: Record<App11MetricGroup, string>;
  metrics: Record<App11MetricId, { title: string; description: string }>;
  available: string;
  partial: string;
  unavailable: string;
  unavailableReason: string;
  otherUnavailable: string;
  noSearchResults: string;
  noMetrics: string;
  loading: string;
  error: string;
  retry: string;
};

export type App11MetricCatalogProps = {
  area: App11Area;
  metrics: readonly App11CatalogMetric[];
  seasonLabel: string;
  search: string;
  onSearchChange: (value: string) => void;
  onSelectMetric: (metric: App11CatalogMetric) => void;
  copy: App11MetricCatalogCopy;
  loadState?: 'ready' | 'loading' | 'error';
  onRetry?: () => void;
  testID?: string;
};

export function App11MetricCatalog({
  area,
  metrics,
  seasonLabel,
  search,
  onSearchChange,
  onSelectMetric,
  copy,
  loadState = 'ready',
  onRetry,
  testID = 'league.statistics.app11.catalog',
}: App11MetricCatalogProps) {
  const leagueScroll = useLeagueTabScroll();
  const theme = useAppTheme();
  const [expandedGroups, setExpandedGroups] = useState<Record<App11MetricGroup, boolean>>({
    attack: true,
    defense: false,
  });
  const [unavailableExpanded, setUnavailableExpanded] = useState(false);
  const certifiedMetrics = useMemo(
    () => metrics.filter((metric) => metric.status !== 'uncertified'),
    [metrics],
  );
  const matchingMetrics = useMemo(
    () =>
      filterApp11Catalog(certifiedMetrics, search, (metric) => {
        const localized = copy.metrics[metric.id];
        return `${localized.title} ${localized.description} ${metric.reason ?? copy.unavailableReason}`;
      }),
    [certifiedMetrics, copy.metrics, copy.unavailableReason, search],
  );
  const isSearching = search.trim().length > 0;
  const visibleMetrics = isSearching
    ? matchingMetrics
    : matchingMetrics.filter((metric) => metric.status !== 'unavailable');
  const unavailableMetrics = isSearching
    ? []
    : matchingMetrics.filter((metric) => metric.status === 'unavailable');
  const styles = useMemo(
    () => ({
      count: {
        backgroundColor: theme.colors.surface,
        borderRadius: theme.borderRadii.pill,
        color: theme.colors.textSecondary,
        fontFamily: theme.fonts.semibold,
        fontSize: theme.fontSizes.xs,
        overflow: 'hidden' as const,
        paddingHorizontal: theme.spacing.sm,
        paddingVertical: 5,
      },
      description: {
        color: theme.colors.textSecondary,
        fontSize: theme.fontSizes.xs,
        marginTop: 3,
      },
      empty: {
        backgroundColor: theme.colors.surface,
        borderColor: theme.colors.border,
        borderRadius: theme.borderRadii.md,
        borderWidth: 1,
        marginTop: theme.spacing.sm,
        padding: theme.spacing.md,
      },
      emptyTitle: {
        color: theme.colors.textPrimary,
        fontFamily: theme.fonts.semibold,
        fontSize: theme.fontSizes.sm,
      },
      group: {
        backgroundColor: theme.colors.surface,
        borderColor: theme.colors.border,
        borderRadius: theme.borderRadii.md,
        borderWidth: 1,
        marginTop: theme.spacing.sm,
        overflow: 'hidden' as const,
      },
      groupHeader: {
        alignItems: 'center' as const,
        flexDirection: 'row' as const,
        justifyContent: 'space-between' as const,
        minHeight: 62,
        paddingHorizontal: theme.spacing.md,
        paddingVertical: theme.spacing.sm,
      },
      groupTitle: {
        color: theme.colors.textPrimary,
        fontFamily: theme.fonts.semibold,
        fontSize: theme.fontSizes.md,
      },
      header: {
        alignItems: 'center' as const,
        flexDirection: 'row' as const,
        justifyContent: 'space-between' as const,
        marginBottom: theme.spacing.sm,
      },
      item: {
        borderTopColor: theme.colors.border,
        borderTopWidth: 1,
        minHeight: 72,
        paddingHorizontal: theme.spacing.md,
        paddingVertical: theme.spacing.sm,
      },
      itemDisabled: { opacity: 0.78 },
      itemHeader: {
        alignItems: 'center' as const,
        flexDirection: 'row' as const,
        gap: theme.spacing.xs,
        justifyContent: 'space-between' as const,
      },
      itemTitle: {
        color: theme.colors.textPrimary,
        flex: 1,
        fontFamily: theme.fonts.semibold,
        fontSize: theme.fontSizes.sm,
      },
      pageTitle: {
        color: theme.colors.textPrimary,
        fontFamily: theme.fonts.bold,
        fontSize: theme.fontSizes.lg,
      },
      reason: {
        color: theme.colors.textMuted,
        fontSize: theme.fontSizes.xs,
        marginTop: 4,
      },
      root: { flex: 1 },
      search: {
        backgroundColor: theme.colors.surface,
        borderColor: theme.colors.border,
        borderRadius: theme.borderRadii.md,
        borderWidth: 1,
        color: theme.colors.textPrimary,
        fontSize: theme.fontSizes.sm,
        minHeight: 48,
        paddingHorizontal: theme.spacing.md,
      },
      sectionLabel: {
        color: theme.colors.textSecondary,
        fontFamily: theme.fonts.semibold,
        fontSize: theme.fontSizes.sm,
      },
      status: {
        color: theme.colors.textSecondary,
        fontFamily: theme.fonts.semibold,
        fontSize: theme.fontSizes.xs,
      },
      subtitle: {
        color: theme.colors.textSecondary,
        fontSize: theme.fontSizes.xs,
        marginBottom: theme.spacing.md,
        marginTop: 3,
      },
      scrollContent: { paddingBottom: theme.spacing['6xl'] },
      loading: { alignItems: 'center' as const, paddingVertical: theme.spacing.xl },
    }),
    [theme],
  );

  function renderMetric(metric: App11CatalogMetric) {
    const disabled = metric.status === 'unavailable';
    return (
      <Pressable
        key={metric.id}
        accessibilityRole="button"
        accessibilityState={{ disabled }}
        accessibilityLabel={
          disabled
            ? `${copy.metrics[metric.id].title}. ${copy.unavailable}. ${metric.reason ?? copy.unavailableReason}`
            : `${copy.metrics[metric.id].title}. ${metric.status === 'partial' ? copy.partial : ''}`
        }
        disabled={disabled}
        onPress={() => onSelectMetric(metric)}
        style={[styles.item, disabled ? styles.itemDisabled : null]}
        testID={`${testID}.metric.${metric.id}`}
      >
        <View style={styles.itemHeader}>
          <Text style={styles.itemTitle}>{copy.metrics[metric.id].title}</Text>
          <Text style={styles.status}>
            {disabled
              ? copy.unavailable
              : metric.status === 'partial'
                ? copy.partial
                : copy.available}
          </Text>
        </View>
        <Text style={styles.description}>{copy.metrics[metric.id].description}</Text>
        {disabled ? (
          <Text style={styles.reason}>{metric.reason ?? copy.unavailableReason}</Text>
        ) : null}
        {!disabled && metric.status === 'partial' && metric.reason ? (
          <Text style={styles.reason}>{metric.reason}</Text>
        ) : null}
      </Pressable>
    );
  }

  return (
    <View style={styles.root} testID={testID}>
      <Animated.ScrollView
        {...leagueScroll}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.scrollContent}
        testID={`${testID}.scroll`}
      >
        <View style={styles.header}>
          <View>
            <Text style={styles.pageTitle}>
              {area === 'teams' ? copy.teamsTitle : copy.playersTitle}
            </Text>
            <Text style={styles.subtitle}>{copy.seasonSubtitle(seasonLabel)}</Text>
          </View>
          <Text style={styles.count} testID={`${testID}.count`}>
            {loadState === 'ready' ? certifiedMetrics.length : '—'}
          </Text>
        </View>

        <TextInput
          accessibilityLabel={copy.searchAccessibilityLabel}
          onChangeText={onSearchChange}
          placeholder={copy.searchPlaceholder}
          placeholderTextColor={theme.colors.textMuted}
          value={search}
          style={styles.search}
          testID={`${testID}.search`}
        />

        {loadState === 'loading' ? (
          <View style={styles.loading} testID={`${testID}.loading`}>
            <ActivityIndicator accessibilityLabel={copy.loading} />
          </View>
        ) : null}
        {loadState === 'error' ? (
          <View style={styles.empty} testID={`${testID}.error`}>
            <Text style={styles.emptyTitle}>{copy.error}</Text>
            {onRetry ? (
              <Button mode="text" onPress={onRetry} testID={`${testID}.retry`}>
                {copy.retry}
              </Button>
            ) : null}
          </View>
        ) : null}
        {loadState === 'ready'
          ? GROUPS.map((group) => {
              const groupMetrics = visibleMetrics.filter((metric) => metric.group === group);
              const groupCount = certifiedMetrics.filter((metric) => metric.group === group).length;
              if (groupMetrics.length === 0 && !isSearching) return null;
              const expanded = isSearching || expandedGroups[group];
              return (
                <View key={group} style={styles.group} testID={`${testID}.group.${group}`}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityState={{ expanded }}
                    onPress={() =>
                      setExpandedGroups((current) => ({ ...current, [group]: !current[group] }))
                    }
                    style={styles.groupHeader}
                    testID={`${testID}.group.${group}.toggle`}
                  >
                    <Text style={styles.groupTitle}>{copy.groupLabels[group]}</Text>
                    <Text style={styles.count}>{groupCount}</Text>
                  </Pressable>
                  {expanded ? groupMetrics.map(renderMetric) : null}
                </View>
              );
            })
          : null}

        {loadState === 'ready' && !isSearching ? (
          <View style={styles.group} testID={`${testID}.unavailable`}>
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ expanded: unavailableExpanded }}
              onPress={() => setUnavailableExpanded((current) => !current)}
              style={styles.groupHeader}
              testID={`${testID}.unavailable.toggle`}
            >
              <Text style={styles.sectionLabel}>{copy.otherUnavailable}</Text>
              <Text style={styles.count}>{unavailableMetrics.length}</Text>
            </Pressable>
            {unavailableExpanded ? unavailableMetrics.map(renderMetric) : null}
          </View>
        ) : null}

        {loadState === 'ready' && matchingMetrics.length === 0 ? (
          <View style={styles.empty} testID={`${testID}.empty`}>
            <Text style={styles.emptyTitle}>
              {isSearching ? copy.noSearchResults : copy.noMetrics}
            </Text>
          </View>
        ) : null}
      </Animated.ScrollView>
    </View>
  );
}
