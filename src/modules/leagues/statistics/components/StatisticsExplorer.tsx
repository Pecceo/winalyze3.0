import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import React, { useCallback, useContext, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  AppState,
  type GestureResponderEvent,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import Animated, {
  useAnimatedReaction,
  useAnimatedScrollHandler,
  useComposedEventHandler,
} from 'react-native-reanimated';
import { Circle, Svg } from 'react-native-svg';
import { scheduleOnRN } from 'react-native-worklets';

import { useLocale } from '@/core/i18n';
import { Text } from '@/core/theme';
import { Image } from '@/shared/components/SafeImage';
import {
  LeagueTabScrollContext,
  useLeagueTabScroll,
  type LeagueScrollEventContext,
} from '@/shared/hooks/useLeagueTabScroll';
import { matchEntryHref } from '@/shared/navigation/detailRoutes';

import { ls } from '../i18n/register';
import type { useStatisticsExplorer } from '../screens/useStatisticsExplorer';
import {
  STATISTICS_CATALOG,
  STATISTICS_GROUPS,
  metricMeasures,
  type StatisticsMetric,
} from '../services/statisticsCatalog';
import {
  statisticsBenchmark,
  formatStatistic,
  type StatisticsRow,
} from '../services/statisticsDataset';

import { StatisticsDetailSummary } from './StatisticsDetailSummary';

type Model = ReturnType<typeof useStatisticsExplorer>;
type IconName = React.ComponentProps<typeof Ionicons>['name'];
const SURFACE = {
  border: '#2C4057',
  switchBg: '#0A1E29',
  transparent: 'transparent',
  input: '#10232F',
  badge: '#203541',
  group: '#111E2D',
  groupBadge: '#0D4037',
  separator: '#2C424F',
  iconBorder: '#2B4B50',
  iconBg: '#12303A',
  filterBg: '#0B2430',
  benchmarkBorder: '#1E6656',
  benchmarkBg: '#00372C66',
  podiumBg: '#061D27',
  goldGlow: '#E8BA3625',
  fallback: '#23434C',
  table: '#111E2D',
  tableHeader: '#102C3A',
  rule: '#203A47',
  scrim: '#00000099',
  handle: '#48616F',
  iconTint: '#FFFFFF04',
  infoSheet: '#112437',
  selected: '#14343E',
  greenGlow: '#00E58A28',
  medalText: '#15212A',
  measureSwitchBg: '#071824',
  measureSelectedBg: '#174650',
  refreshOverlayBg: '#112B38',
};
const INK = '#071321';
const GREEN = '#37D6C4';
const COLORS = { text: '#F3F7FA', muted: '#ACBAC7', line: '#29434F', panel: '#091E29' };
const medal = { 1: '#E8BA36', 2: '#B5C4D0', 3: '#C4873F' } as Record<number, string>;
const REFRESH_PULL_PX = 72;
const REFRESH_HOLD_MS = 1600;
const tx = (key: string, params?: Record<string, unknown>) =>
  ls(`explorer.${key}`, undefined, params);

function Icon({
  name,
  color = COLORS.muted,
  size = 22,
}: {
  name: string;
  color?: string;
  size?: number;
}) {
  return <Ionicons name={name as IconName} color={color} size={size} />;
}
function Chip({
  label,
  selected = false,
  onPress,
  testID,
}: {
  label: string;
  selected?: boolean;
  onPress: () => void;
  testID?: string;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      testID={testID}
      style={[s.chip, selected && s.chipSelected]}
    >
      <Text style={[s.chipText, selected && s.green]}>{label}</Text>
    </Pressable>
  );
}
function Search({
  value,
  onChange,
  placeholder,
  testID,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
  testID: string;
}) {
  return (
    <View style={s.search}>
      <Icon name="search-outline" size={23} />
      <TextInput
        accessibilityLabel={placeholder}
        value={value}
        onChangeText={onChange}
        placeholder={placeholder}
        placeholderTextColor={COLORS.muted}
        style={s.searchInput}
        testID={testID}
      />
      {value ? (
        <Pressable
          onPress={() => onChange('')}
          accessibilityLabel={tx('clearSearch')}
          accessibilityRole="button"
          style={s.clear}
        >
          <Icon name="close-circle" />
        </Pressable>
      ) : null}
    </View>
  );
}
function Portrait({
  row,
  size = 34,
}: {
  row: Pick<StatisticsRow, 'name' | 'image'>;
  size?: number;
}) {
  const [failedUri, setFailedUri] = useState<string | null>(null);
  return row.image && failedUri !== row.image ? (
    <Image
      source={{ uri: row.image }}
      style={{ width: size, height: size }}
      contentFit="contain"
      accessibilityLabel={row.name}
      onError={() => setFailedUri(row.image)}
    />
  ) : (
    <View style={[s.fallback, { width: size, height: size }]}>
      <Text style={s.small}>{row.name.slice(0, 2).toUpperCase()}</Text>
    </View>
  );
}
function MetricIcon({ metric, size = 38 }: { metric: StatisticsMetric; size?: number }) {
  return (
    <View style={[s.metricIcon, { width: size, height: size }]}>
      <Icon name={metric.icon} color={GREEN} size={size * 0.56} />
    </View>
  );
}

export function StatisticsExplorer({
  model: m,
  seasonLabel,
}: {
  model: Model;
  seasonLabel: string;
}) {
  const locale = useLocale();
  const header = useContext(LeagueTabScrollContext);
  const scroll = useLeagueTabScroll();
  const [expanded, setExpanded] = useState<Record<string, boolean>>({ attack: true });
  const [benchmarkInfoVisible, setBenchmarkInfoVisible] = useState(false);
  const [holdingRefresh, setHoldingRefresh] = useState(false);
  const [holdProgress, setHoldProgress] = useState(0);
  const refreshAction = useRef(m.refresh);
  refreshAction.current = m.refresh;
  const touchStart = useRef<{ x: number; y: number; atTop: boolean } | null>(null);
  const atTop = useRef(true);
  const holdTimer = useRef<ReturnType<typeof setInterval> | null>(null);
  const holdCompleted = useRef(false);
  const clearHold = useCallback(() => {
    if (holdTimer.current) clearInterval(holdTimer.current);
    holdTimer.current = null;
    setHoldingRefresh(false);
    setHoldProgress(0);
  }, []);
  const cancelGesture = useCallback(() => {
    touchStart.current = null;
    holdCompleted.current = false;
    clearHold();
  }, [clearHold]);
  useEffect(
    () => () => {
      if (holdTimer.current) clearInterval(holdTimer.current);
    },
    [],
  );
  useEffect(() => {
    cancelGesture();
  }, [m.area, m.metric?.id, seasonLabel, cancelGesture]);
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state !== 'active') cancelGesture();
    });
    return () => subscription?.remove();
  }, [cancelGesture]);
  useAnimatedReaction(
    () => header?.focused.value ?? true,
    (focused, previous) => {
      if (previous !== null && !focused) scheduleOnRN(cancelGesture);
    },
    [header, cancelGesture],
  );
  const updateAtTop = useCallback(
    (value: boolean) => {
      atTop.current = value;
      if (!value && holdTimer.current) cancelGesture();
    },
    [cancelGesture],
  );
  const pullScroll = useAnimatedScrollHandler<LeagueScrollEventContext & { top?: boolean }>({
    onScroll: (event, context) => {
      const top = event.contentOffset.y <= 1 && (!header || header.progress.value < 0.08);
      if (context.top !== top) {
        context.top = top;
        scheduleOnRN(updateAtTop, top);
      }
    },
  });
  const onScroll = useComposedEventHandler([scroll.onScroll ?? null, pullScroll]);
  const onTouchStart = (event: GestureResponderEvent) => {
    if (m.refreshing) return;
    if (holdTimer.current) clearHold();
    touchStart.current = {
      x: event.nativeEvent.pageX,
      y: event.nativeEvent.pageY,
      atTop: atTop.current,
    };
    holdCompleted.current = false;
  };
  const onTouchMove = (event: GestureResponderEvent) => {
    const start = touchStart.current;
    if (!start?.atTop || m.refreshing || holdCompleted.current) return;
    if (!atTop.current) {
      cancelGesture();
      return;
    }
    const dx = event.nativeEvent.pageX - start.x;
    const dy = event.nativeEvent.pageY - start.y;
    if (Math.abs(dx) > 20 && Math.abs(dx) > Math.abs(dy)) {
      cancelGesture();
      return;
    }
    if (dy < REFRESH_PULL_PX) {
      if (holdTimer.current) clearHold();
      return;
    }
    if (holdTimer.current) return;
    setHoldingRefresh(true);
    setHoldProgress(0);
    const started = Date.now();
    holdTimer.current = setInterval(() => {
      const progress = Math.min(100, Math.round(((Date.now() - started) / REFRESH_HOLD_MS) * 100));
      setHoldProgress(progress);
      if (progress === 100) {
        if (holdTimer.current) clearInterval(holdTimer.current);
        holdTimer.current = null;
        holdCompleted.current = true;
        setHoldingRefresh(false);
        void refreshAction.current();
      }
    }, 40);
  };
  const onTouchEnd = () => {
    touchStart.current = null;
    if (!holdCompleted.current) clearHold();
  };
  const metrics = STATISTICS_CATALOG.filter((metric) => metric.area === m.area);
  const metricTitle = (item: StatisticsMetric) => tx(`metrics.${item.id}`);
  const metric = m.metric;
  const podium = m.rows.some((row) => row.rank > 0 && Number.isFinite(row.value) && row.value !== 0)
    ? [2, 1, 3]
        .map((rank) => ({ rank, rows: m.rows.filter((row) => row.rank === rank) }))
        .filter((group) => group.rows.length > 0)
    : [];
  const podiumIds = new Set(podium.flatMap((group) => group.rows.map((row) => row.id)));
  const list = m.search.trim()
    ? m.matchingRows
    : m.matchingRows.filter((row) => !podiumIds.has(row.id));
  const benchmark = metric
    ? statisticsBenchmark(m.populationRows ?? m.rows, metric, m.measure)
    : null;
  const muted = COLORS.muted;
  const rowValue = (row: StatisticsRow) =>
    metric ? formatStatistic(row.value, metric, m.measure, locale) : '';
  const rowSecondary = (row: StatisticsRow) =>
    metric && metric.kind !== 'percent' && metric.kind !== 'rating'
      ? m.measure === 'total'
        ? `${formatStatistic(row.total / Math.max(1, row.appearances), metric, 'average', locale)} ${tx(m.area === 'teams' ? 'perMatchShort' : 'perAppearanceShort')}`
        : tx(m.area === 'teams' ? 'inMatches' : 'inAppearances', {
            total: formatStatistic(row.total, metric, 'total', locale),
            count: row.appearances,
          })
      : tx(m.area === 'teams' ? 'matches' : 'appearanceCount', { count: row.appearances });
  const benchmarkTitle = metric
    ? tx(
        metric.kind === 'rating'
          ? 'benchmarkRating'
          : metric.kind === 'percent'
            ? metric.denominator
              ? 'benchmarkPercent'
              : 'benchmarkPossession'
            : m.measure === 'total'
              ? m.area === 'teams'
                ? 'benchmarkSeasonTeam'
                : 'benchmarkSeasonPlayer'
              : m.measure === 'per90'
                ? 'benchmarkPer90'
                : m.area === 'teams'
                  ? 'averageMatch'
                  : 'averageAppearance',
      )
    : '';
  const contentKey = `${m.area}:${metric?.id ?? 'catalog'}`;

  return (
    <View style={s.root} testID="league.statistics.explorer">
      {holdingRefresh || m.refreshing ? (
        <View
          pointerEvents="none"
          style={s.refreshOverlay}
          testID="league.statistics.refresh.progress"
        >
          {m.refreshing ? (
            <ActivityIndicator color={GREEN} size="small" />
          ) : (
            <Svg width={36} height={36} viewBox="0 0 36 36">
              <Circle cx={18} cy={18} r={14} stroke={SURFACE.border} strokeWidth={3} fill="none" />
              <Circle
                cx={18}
                cy={18}
                r={14}
                stroke={GREEN}
                strokeWidth={3}
                strokeLinecap="round"
                strokeDasharray="88"
                strokeDashoffset={88 * (1 - holdProgress / 100)}
                rotation={-90}
                origin="18, 18"
                fill="none"
              />
            </Svg>
          )}
          <Text style={s.refreshOverlayText}>
            {m.refreshing ? tx('checking') : tx('holdToRefresh')}
          </Text>
          {!m.refreshing ? <Text style={s.refreshPercent}>{holdProgress}%</Text> : null}
        </View>
      ) : null}
      <Animated.ScrollView
        key={contentKey}
        testID="league.statistics.scroll"
        {...scroll}
        onScroll={onScroll}
        onTouchStart={onTouchStart}
        onTouchMove={onTouchMove}
        onTouchEnd={onTouchEnd}
        onTouchCancel={onTouchEnd}
        accessibilityActions={[{ name: 'refreshStatistics', label: tx('refreshA11y') }]}
        onAccessibilityAction={(event) => {
          if (event.nativeEvent.actionName === 'refreshStatistics' && !m.refreshing)
            void m.refresh();
        }}
        alwaysBounceVertical
        contentContainerStyle={s.scroll}
        keyboardShouldPersistTaps="handled"
        onMomentumScrollEnd={({ nativeEvent }) => {
          if (
            nativeEvent.contentOffset.y + nativeEvent.layoutMeasurement.height >=
              nativeEvent.contentSize.height - 200 &&
            m.visibleCount < list.length
          )
            m.loadMore();
        }}
      >
        <View style={s.areaSwitch}>
          {(['teams', 'players'] as const).map((area) => (
            <Pressable
              key={area}
              onPress={() => m.setArea(area)}
              accessibilityRole="tab"
              accessibilityState={{ selected: m.area === area }}
              testID={`league.statistics.area.${area}`}
              style={[s.area, m.area === area && s.areaSelected]}
            >
              <LinearGradient
                colors={
                  m.area === area
                    ? ['#14313E', '#172C40', '#102A3A']
                    : ['transparent', 'transparent']
                }
                style={s.areaGradient}
              >
                <Icon
                  name={area === 'teams' ? 'people-outline' : 'person-outline'}
                  color={m.area === area ? GREEN : muted}
                />
                <Text style={[s.areaLabel, m.area !== area && { color: muted }]}>{tx(area)}</Text>
              </LinearGradient>
            </Pressable>
          ))}
        </View>
        {!metric ? (
          <>
            <View style={s.catalogHeading}>
              <Text style={s.catalogCount}>{tx('categories', { count: metrics.length })}</Text>
            </View>
            {STATISTICS_GROUPS.map((group) => {
              const items = metrics.filter((item) => item.group === group.id);
              if (!items.length) return null;
              const open = expanded[group.id];
              return (
                <View key={group.id} style={s.group}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityState={{ expanded: open }}
                    onPress={() => setExpanded((old) => ({ ...old, [group.id]: !old[group.id] }))}
                    testID={`league.statistics.group.${group.id}`}
                  >
                    <View style={s.groupHeader}>
                      <View style={[s.groupAccent, { backgroundColor: group.color }]} />
                      <View style={s.flex}>
                        <Text style={s.groupTitle}>{tx(group.id)}</Text>
                      </View>
                      <Text style={s.groupCount}>{items.length}</Text>
                      <Icon
                        name={open ? 'remove-outline' : 'add-outline'}
                        color={GREEN}
                        size={18}
                      />
                    </View>
                  </Pressable>
                  {open ? (
                    <View style={s.groupItems}>
                      {items.map((item, i) => (
                        <Pressable
                          key={item.id}
                          accessibilityRole="button"
                          onPress={() => m.selectMetric(item.id)}
                          testID={`league.statistics.metric.${item.id}`}
                          style={[s.catalogItem, i > 0 && s.itemDivider]}
                        >
                          <View style={s.catalogMetricIcon}>
                            <Icon name={item.icon} color={COLORS.muted} size={20} />
                          </View>
                          <View style={s.flex}>
                            <Text style={s.itemTitle}>{metricTitle(item)}</Text>
                          </View>
                          <Icon name="arrow-forward-outline" color={GREEN} size={19} />
                        </Pressable>
                      ))}
                    </View>
                  ) : null}
                </View>
              );
            })}
          </>
        ) : (
          <>
            {m.teamOrigin ? (
              <Chip
                label={tx('backTeam', { name: m.teamOrigin.detail.name })}
                onPress={m.returnToTeam}
              />
            ) : null}
            <Pressable
              accessibilityRole="button"
              onPress={m.back}
              style={s.back}
              testID="league.statistics.back"
            >
              <Icon name="chevron-back" />
              <Text style={[s.backText, { color: muted }]}>{tx('backCatalog')}</Text>
            </Pressable>
            <LinearGradient
              colors={['#162D3E', '#0D1D2D']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={s.metricHeading}
            >
              <View style={s.metricHeadingTop}>
                <MetricIcon metric={metric} size={38} />
                <View style={s.flex}>
                  <Text style={s.metricTitle}>{metricTitle(metric)}</Text>
                  <Text style={[s.itemDescription, { color: muted }]}>
                    {m.measure === 'total'
                      ? tx('season')
                      : m.measure === 'per90'
                        ? tx('averagePer90')
                        : metric.kind === 'percent'
                          ? tx('percentage')
                          : metric.kind === 'rating'
                            ? tx('averageRating')
                            : m.area === 'players'
                              ? tx('averageAppearance')
                              : tx('averageMatch')}{' '}
                    · {seasonLabel}
                  </Text>
                </View>
              </View>
              {metricMeasures(metric).length > 1 ? (
                <View style={s.measureSwitch}>
                  {metricMeasures(metric).map((measure) => (
                    <Pressable
                      key={measure}
                      accessibilityRole="tab"
                      accessibilityState={{ selected: m.measure === measure }}
                      accessibilityLabel={tx(measure)}
                      onPress={() => m.setMeasure(measure)}
                      style={[s.measureSegment, m.measure === measure && s.measureSegmentSelected]}
                      testID={`league.statistics.measure.${measure}`}
                    >
                      <Text style={[s.measureText, m.measure === measure && s.measureTextSelected]}>
                        {tx(measure)}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              ) : null}
            </LinearGradient>
            <View style={s.controlLine}>
              <Pressable
                style={s.filterButton}
                accessibilityRole="button"
                accessibilityState={{ expanded: m.filtersVisible }}
                onPress={() => m.setFiltersVisible(!m.filtersVisible)}
                testID="league.statistics.filters.toggle"
              >
                <Icon name="funnel-outline" size={18} />
                <Text style={s.chipText}>{tx('filters')}</Text>
              </Pressable>
            </View>
            {m.filtersVisible ? (
              <View style={s.filters}>
                <Text style={s.small}>{tx('order')}</Text>
                <View style={s.wrap}>
                  <Chip
                    label={tx('highToLow')}
                    selected={m.direction === 'desc'}
                    onPress={() => m.setDirection('desc')}
                  />
                  <Chip
                    label={tx('lowToHigh')}
                    selected={m.direction === 'asc'}
                    onPress={() => m.setDirection('asc')}
                  />
                </View>
                {m.area === 'teams' ? (
                  <>
                    <Text style={s.small}>{tx('venue')}</Text>
                    <View style={s.wrap}>
                      {[
                        ['all', tx('all')],
                        ['home', tx('home')],
                        ['away', tx('away')],
                      ].map(([value = 'all', label = tx('all')]) => (
                        <Chip
                          key={value}
                          label={label}
                          selected={m.venue === value}
                          onPress={() => m.setVenue(value)}
                        />
                      ))}
                    </View>
                  </>
                ) : (
                  <>
                    <Text style={s.small}>{tx('role')}</Text>
                    <ScrollView
                      horizontal
                      showsHorizontalScrollIndicator={false}
                      contentContainerStyle={s.clubStrip}
                      testID="league.statistics.filters.roles"
                    >
                      {(metric.id === 'player_saves'
                        ? [['24', tx('goalkeepers')]]
                        : [
                            ['all', tx('allRoles')],
                            ['24', tx('goalkeepers')],
                            ['25', tx('defenders')],
                            ['26', tx('midfielders')],
                            ['27', tx('forwards')],
                          ]
                      ).map(([value = 'all', label = tx('allRoles')]) => (
                        <Chip
                          key={value}
                          label={label}
                          selected={metric.id === 'player_saves' || m.role === value}
                          onPress={() => m.setRole(value)}
                        />
                      ))}
                    </ScrollView>
                    <Text style={s.small}>{tx('club')}</Text>
                    <ScrollView
                      horizontal
                      showsHorizontalScrollIndicator={false}
                      contentContainerStyle={s.clubStrip}
                      testID="league.statistics.filters.clubs"
                    >
                      <Chip
                        label={tx('all')}
                        selected={m.club === 'all'}
                        onPress={() => m.setClub('all')}
                      />
                      {m.clubs.map((club) => (
                        <Chip
                          key={club.id}
                          label={club.name}
                          selected={m.club === club.id}
                          onPress={() => m.setClub(club.id)}
                        />
                      ))}
                    </ScrollView>
                  </>
                )}
              </View>
            ) : null}
            <View style={s.population}>
              <Text style={[s.populationText, { color: muted }]}>
                {tx(m.area === 'teams' ? 'populationTeams' : 'populationPlayers', {
                  count: m.rows.length,
                })}
              </Text>
            </View>
            {m.updateAvailable ? (
              <View style={s.benchmark}>
                <Text style={s.benchmarkText}>{tx('updated')}</Text>
                <Chip label={tx('view')} onPress={m.applyUpdate} />
              </View>
            ) : null}
            {m.updatesCurrent ? <Text style={s.note}>{tx('alreadyCurrent')}</Text> : null}
            {m.refreshError ? (
              <View style={s.message}>
                <Text style={s.detailText}>{tx('refreshFailed')}</Text>
                <Chip label={tx('retry')} onPress={m.refresh} />
              </View>
            ) : null}
            {m.loading ? (
              <ActivityIndicator
                color={GREEN}
                style={s.loading}
                accessibilityLabel={tx('loading')}
              />
            ) : null}
            {m.error ? (
              <View style={s.message}>
                <Text style={s.itemTitle}>{tx('loadFailed')}</Text>
                <Chip label={tx('retry')} onPress={m.refresh} />
              </View>
            ) : null}
            {!m.loading && !m.error && !m.rows.length ? (
              <View style={s.message}>
                <Icon name="bar-chart-outline" size={32} />
                <Text style={s.itemTitle}>
                  {m.populationRows?.length ? tx('noPositive') : tx('noData')}
                </Text>
                <Text style={s.itemDescription}>{tx('changeFilters')}</Text>
              </View>
            ) : null}
            {benchmark !== null ? (
              <View style={s.benchmark}>
                <Icon name="stats-chart" color={GREEN} size={21} />
                <Text style={s.benchmarkText}>{benchmarkTitle}</Text>
                <Text style={s.benchmarkValue}>
                  {formatStatistic(benchmark, metric, 'average', locale)}
                </Text>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={tx('benchmarkInfo')}
                  onPress={() => setBenchmarkInfoVisible(true)}
                  style={s.benchmarkInfo}
                  testID="league.statistics.benchmark.info"
                >
                  <Icon name="information-circle-outline" color={COLORS.muted} size={22} />
                </Pressable>
              </View>
            ) : null}
            {m.area === 'players' ? (
              <Search
                value={m.search}
                onChange={m.setSearch}
                placeholder={tx('searchPlayer')}
                testID="league.statistics.ranking.search"
              />
            ) : null}
            {podium.length ? (
              <View style={s.podium} testID="league.statistics.podium">
                {podium.map((group) => (
                  <View key={group.rank} style={[s.podiumColumn, group.rank === 1 && s.winner]}>
                    {group.rows.length ? (
                      <LinearGradient
                        colors={group.rank === 1 ? ['#26323C', '#122332'] : ['#192B3D', '#101E2D']}
                        style={[
                          s.podiumCard,
                          { borderColor: group.rank === 1 ? medal[1] : SURFACE.border },
                          group.rank === 1 && s.podiumFirst,
                        ]}
                      >
                        <View style={[s.medal, { backgroundColor: medal[group.rank] }]}>
                          <Text style={s.medalText}>{group.rank}</Text>
                        </View>
                        <ScrollView
                          horizontal={group.rows.length > 1}
                          contentContainerStyle={[
                            s.podiumMembers,
                            group.rows.length > 1 && s.tiedMembers,
                          ]}
                          nestedScrollEnabled
                          showsHorizontalScrollIndicator={group.rows.length > 1}
                        >
                          {group.rows.map((row) => (
                            <Pressable
                              key={row.id}
                              accessibilityRole="button"
                              onPress={() => m.setDetail(row)}
                              style={[s.podiumPerson, group.rows.length > 1 && s.tiedPerson]}
                            >
                              <Portrait row={row} size={group.rows.length > 1 ? 28 : 36} />
                              <Text style={s.podiumName} numberOfLines={2}>
                                {row.name}
                              </Text>
                            </Pressable>
                          ))}
                        </ScrollView>
                        <Text style={s.podiumValue}>
                          {group.rows[0] ? rowValue(group.rows[0]) : ''}
                        </Text>
                        <Text style={s.podiumMeta}>
                          {group.rows.length === 1 && group.rows[0]
                            ? rowSecondary(group.rows[0])
                            : tx('tied', { count: group.rows.length })}
                        </Text>
                      </LinearGradient>
                    ) : null}
                  </View>
                ))}
              </View>
            ) : null}
            {list.length ? (
              <View style={s.table}>
                <View style={s.tableHeader}>
                  <Text style={[s.small, s.rank]}>#</Text>
                  <Text style={[s.small, s.flex]}>
                    {m.area === 'teams' ? tx('teamColumn') : tx('playerColumn')}
                  </Text>
                  <Text style={s.small}>
                    {tx(m.measure)}
                    {metric.kind === 'percent' ? ' %' : ''}
                  </Text>
                </View>
                {list.slice(0, m.visibleCount).map((row) => (
                  <Pressable
                    key={row.id}
                    accessibilityRole="button"
                    onPress={() => m.setDetail(row)}
                    testID={`league.statistics.row.${row.id}`}
                    style={s.tableRow}
                    accessibilityLabel={`${row.rank ? `#${row.rank}` : tx('reducedSample')}. ${row.name}, ${rowValue(row)}`}
                  >
                    <Text style={s.rank}>{row.rank || '—'}</Text>
                    <Portrait row={row} />
                    <View style={s.flex}>
                      <Text style={s.rowName}>{row.name}</Text>
                      {m.area === 'players' ? <Text style={s.rowClub}>{row.clubName}</Text> : null}
                    </View>
                    <View style={s.rowNumbers}>
                      <Text style={s.rowValue}>{rowValue(row)}</Text>
                      <Text style={s.rowMeta}>
                        {row.sampleRequirement &&
                        row.sampleRequirement.observed < row.sampleRequirement.required
                          ? tx(
                              row.sampleRequirement.kind === 'minutes'
                                ? 'smallSampleMinutes'
                                : row.sampleRequirement.kind === 'ratings'
                                  ? 'smallSampleRatings'
                                  : 'smallSample',
                              {
                                observed: row.sampleRequirement.observed,
                                required: row.sampleRequirement.required,
                              },
                            )
                          : m.measure === 'total'
                            ? tx(m.area === 'teams' ? 'perMatchAbbrev' : 'perAppearanceAbbrev', {
                                value: formatStatistic(
                                  row.total / Math.max(1, row.appearances),
                                  metric,
                                  'average',
                                  locale,
                                ),
                              })
                            : tx(m.area === 'teams' ? 'games' : 'appearanceCount', {
                                count: row.appearances,
                              })}
                      </Text>
                    </View>
                  </Pressable>
                ))}
              </View>
            ) : null}
            {(m.missingMatches ?? []).map((match) => (
              <Text key={match.id} style={[s.note, { color: muted }]}>
                {match.name}:{' '}
                {match.reason === 'zero'
                  ? tx('missingZero', { metric: metricTitle(metric) })
                  : match.reason === 'role'
                    ? tx('missingRole')
                    : tx('missingData')}
              </Text>
            ))}
            {m.search.trim() && !list.length && !(m.missingMatches ?? []).length ? (
              <Text style={[s.note, { color: muted }]}>{tx('noPlayer', { search: m.search })}</Text>
            ) : null}
            {list.length > m.visibleCount ? (
              <Pressable style={s.more} accessibilityRole="button" onPress={m.loadMore}>
                <Text style={s.moreText}>
                  {tx('showMore', { count: Math.min(30, list.length - m.visibleCount) })}
                </Text>
                <Icon name="chevron-down" color={GREEN} />
              </Pressable>
            ) : null}
            {m.loadedAt ? (
              <Text style={[s.note, { color: muted }]}>
                {tx('loadedAt', {
                  date: new Date(m.loadedAt).toLocaleDateString(locale),
                  time: new Date(m.loadedAt).toLocaleTimeString(locale, {
                    hour: '2-digit',
                    minute: '2-digit',
                  }),
                })}
              </Text>
            ) : null}
          </>
        )}
      </Animated.ScrollView>
      <Modal
        visible={benchmarkInfoVisible && Boolean(metric) && benchmark !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setBenchmarkInfoVisible(false)}
      >
        <View style={s.infoRoot}>
          <Pressable
            style={s.scrim}
            onPress={() => setBenchmarkInfoVisible(false)}
            accessibilityLabel={tx('closeInfo')}
          />
          {metric ? (
            <View style={s.infoSheet} accessibilityViewIsModal>
              <View style={s.infoTitleRow}>
                <Icon name="information-circle-outline" color={GREEN} size={24} />
                <Text style={s.infoTitle}>{benchmarkTitle}</Text>
              </View>
              <Text style={s.infoValue}>
                {benchmark === null ? '—' : formatStatistic(benchmark, metric, 'average', locale)}
              </Text>
              <Text style={s.infoBody}>
                {tx(
                  metric.kind === 'rating'
                    ? 'benchmarkRatingFormula'
                    : metric.denominator
                      ? 'benchmarkPercentFormula'
                      : m.measure === 'per90'
                        ? 'benchmarkPer90Formula'
                        : m.measure === 'total'
                          ? m.area === 'teams'
                            ? 'benchmarkSeasonTeamFormula'
                            : 'benchmarkSeasonPlayerFormula'
                          : m.area === 'teams'
                            ? 'benchmarkTeamMatchFormula'
                            : 'benchmarkPlayerAppearanceFormula',
                )}
              </Text>
              <Text style={s.infoBody}>
                {tx(m.area === 'teams' ? 'benchmarkPopulationTeam' : 'benchmarkPopulationPlayer', {
                  count: (m.populationRows ?? m.rows).length,
                })}
              </Text>
              <Pressable
                accessibilityRole="button"
                onPress={() => setBenchmarkInfoVisible(false)}
                style={s.infoClose}
              >
                <Text style={s.infoCloseText}>{tx('close')}</Text>
              </Pressable>
            </View>
          ) : null}
        </View>
      </Modal>
      <Modal
        visible={Boolean(m.detail && metric)}
        transparent
        animationType="slide"
        onRequestClose={() => m.setDetail(null)}
      >
        <View style={s.modalRoot}>
          <Pressable
            style={s.scrim}
            onPress={() => m.setDetail(null)}
            accessibilityLabel={tx('closeDetail')}
          />
          {m.detail && metric ? (
            <View style={s.sheet} accessibilityViewIsModal>
              <View style={s.handle} />
              <View style={s.sheetHeader}>
                <Portrait row={m.detail} size={44} />
                <View style={s.flex}>
                  <Text style={s.metricTitle}>{m.detail.name}</Text>
                </View>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={tx('close')}
                  style={s.clear}
                  onPress={() => m.setDetail(null)}
                >
                  <Icon name="close" />
                </Pressable>
              </View>
              <ScrollView contentContainerStyle={s.sheetContent}>
                <StatisticsDetailSummary
                  key={`${m.detail.id}:${metric.id}:${m.measure}`}
                  row={m.detail}
                  metric={metric}
                  seasonLabel={seasonLabel}
                  measure={m.measure}
                  facts={m.detailFacts ?? (m.area === 'teams' ? m.detail.facts : [])}
                  loading={m.detailLoading ?? false}
                  error={m.detailError ?? false}
                  onRetry={() => {
                    void m.retryDetail?.();
                  }}
                  onFixture={(id) => {
                    m.setDetail(null);
                    router.push(matchEntryHref(id, { status: 'FT' }));
                  }}
                />
                {m.canExplorePlayers ? (
                  <Pressable
                    style={s.more}
                    accessibilityRole="button"
                    onPress={() => {
                      if (m.detail) m.explorePlayers(m.detail);
                    }}
                  >
                    <Text style={s.moreText}>{tx('explorePlayers')}</Text>
                    <Icon name="people-outline" color={GREEN} />
                  </Pressable>
                ) : null}
                <Pressable
                  style={s.more}
                  accessibilityRole="button"
                  onPress={() => {
                    const id = m.detail?.id;
                    if (id && /^\d+$/.test(id)) {
                      m.setDetail(null);
                      router.push(m.area === 'teams' ? `/team/${id}` : `/player/${id}`);
                    }
                  }}
                >
                  <Text style={s.moreText}>
                    {m.area === 'teams' ? tx('openTeam') : tx('openPlayer')}
                  </Text>
                  <Icon name="arrow-forward" color={GREEN} />
                </Pressable>
              </ScrollView>
            </View>
          ) : null}
        </View>
      </Modal>
    </View>
  );
}

const s = StyleSheet.create({
  area: {
    borderColor: SURFACE.transparent,
    borderRadius: 28,
    borderWidth: 1,
    flex: 1,
    overflow: 'hidden',
  },
  areaGradient: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 9,
    justifyContent: 'center',
    paddingVertical: 8,
  },
  areaLabel: { color: COLORS.text, fontFamily: 'Sora-Bold', fontSize: 13, fontWeight: '700' },
  areaSelected: { borderColor: GREEN },
  areaSwitch: {
    backgroundColor: SURFACE.switchBg,
    borderColor: SURFACE.border,
    borderRadius: 28,
    borderWidth: 1,
    flexDirection: 'row',
    marginBottom: 22,
  },
  back: { alignItems: 'center', flexDirection: 'row', gap: 7, marginBottom: 12, minHeight: 30 },
  backText: { fontFamily: 'Sora-SemiBold', fontSize: 11, fontWeight: '600' },
  benchmark: {
    alignItems: 'center',
    backgroundColor: SURFACE.benchmarkBg,
    borderColor: SURFACE.benchmarkBorder,
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 8,
    marginBottom: 10,
    minHeight: 52,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  benchmarkInfo: { alignItems: 'center', height: 40, justifyContent: 'center', width: 40 },
  benchmarkText: {
    color: COLORS.text,
    flex: 1,
    fontFamily: 'Sora-SemiBold',
    fontSize: 11,
    fontWeight: '600',
  },
  benchmarkValue: {
    color: COLORS.text,
    fontFamily: 'Sora-Bold',
    fontSize: 18,
    fontVariant: ['tabular-nums'],
    fontWeight: '700',
  },
  catalogCount: { color: COLORS.muted, fontSize: 11 },
  catalogHeading: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginBottom: 5,
    marginTop: 2,
  },
  catalogItem: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 12,
    minHeight: 58,
    paddingHorizontal: 5,
    paddingVertical: 10,
  },
  catalogMetricIcon: { alignItems: 'center', height: 33, justifyContent: 'center', width: 33 },
  chip: {
    alignItems: 'center',
    borderColor: SURFACE.border,
    borderRadius: 24,
    borderWidth: 1,
    flexShrink: 0,
    justifyContent: 'center',
    minHeight: 38,
    paddingHorizontal: 13,
    paddingVertical: 8,
  },
  chipSelected: { backgroundColor: SURFACE.selected, borderColor: GREEN },
  chipText: { color: COLORS.muted, fontFamily: 'Sora-SemiBold', fontSize: 10, fontWeight: '600' },
  clear: { padding: 8 },
  clubStrip: { flexDirection: 'row', flexWrap: 'nowrap', gap: 6 },
  controlLine: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginBottom: 7,
  },
  detailText: { color: COLORS.muted, fontSize: 10, lineHeight: 20, marginTop: 9 },
  fallback: {
    alignItems: 'center',
    backgroundColor: SURFACE.fallback,
    borderRadius: 12,
    justifyContent: 'center',
  },
  filterButton: {
    borderColor: SURFACE.border,
    borderRadius: 24,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  filters: {
    backgroundColor: SURFACE.filterBg,
    borderRadius: 12,
    gap: 9,
    marginVertical: 8,
    padding: 12,
  },
  flex: { flex: 1, minWidth: 0 },
  green: { color: GREEN },
  group: {
    borderTopColor: SURFACE.separator,
    borderTopWidth: 1,
    marginBottom: 12,
    overflow: 'hidden',
  },
  groupAccent: { borderRadius: 2, height: 19, width: 3 },
  groupCount: {
    color: COLORS.muted,
    fontFamily: 'Sora-SemiBold',
    fontSize: 11,
    fontWeight: '600',
    marginRight: 7,
  },
  groupHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 10,
    minHeight: 55,
    paddingHorizontal: 4,
  },
  groupItems: { paddingLeft: 9 },
  groupTitle: { color: COLORS.text, fontFamily: 'Sora-Bold', fontSize: 16, fontWeight: '700' },
  handle: {
    alignSelf: 'center',
    backgroundColor: SURFACE.handle,
    borderRadius: 2,
    height: 4,
    marginBottom: 15,
    width: 38,
  },
  infoBody: { color: COLORS.muted, fontSize: 12, lineHeight: 19, marginTop: 9 },
  infoClose: {
    alignItems: 'center',
    borderColor: GREEN,
    borderRadius: 11,
    borderWidth: 1,
    justifyContent: 'center',
    marginTop: 21,
    minHeight: 44,
  },
  infoCloseText: { color: GREEN, fontFamily: 'Sora-SemiBold', fontSize: 12 },
  infoRoot: { flex: 1, justifyContent: 'center', paddingHorizontal: 22 },
  infoSheet: {
    backgroundColor: SURFACE.infoSheet,
    borderColor: SURFACE.border,
    borderRadius: 19,
    borderWidth: 1,
    padding: 20,
  },
  infoTitle: { color: COLORS.text, flex: 1, fontFamily: 'Sora-Bold', fontSize: 16 },
  infoTitleRow: { alignItems: 'center', flexDirection: 'row', gap: 9 },
  infoValue: {
    color: GREEN,
    fontFamily: 'Sora-Bold',
    fontSize: 28,
    fontVariant: ['tabular-nums'],
    marginBottom: 7,
    marginTop: 10,
  },
  itemDescription: { color: COLORS.muted, fontSize: 10, lineHeight: 17, marginTop: 3 },
  itemDivider: { borderTopColor: SURFACE.separator, borderTopWidth: 1 },
  itemTitle: { color: COLORS.text, fontFamily: 'Sora-SemiBold', fontSize: 13, fontWeight: '600' },
  loading: { padding: 40 },
  measureSegment: {
    alignItems: 'center',
    borderRadius: 8,
    flex: 1,
    justifyContent: 'center',
    minHeight: 34,
    paddingHorizontal: 3,
  },
  measureSegmentSelected: { backgroundColor: SURFACE.measureSelectedBg },
  measureSwitch: {
    backgroundColor: SURFACE.measureSwitchBg,
    borderColor: SURFACE.border,
    borderRadius: 11,
    borderWidth: 1,
    flexDirection: 'row',
    marginTop: 10,
    padding: 3,
  },
  measureText: { color: COLORS.muted, fontFamily: 'Sora-SemiBold', fontSize: 10 },
  measureTextSelected: { color: COLORS.text },
  medal: {
    alignItems: 'center',
    borderRadius: 14,
    height: 25,
    justifyContent: 'center',
    marginTop: -3,
    minWidth: 25,
  },
  medalText: { color: SURFACE.medalText, fontFamily: 'Sora-Bold', fontSize: 12, fontWeight: '800' },
  message: { alignItems: 'center', gap: 14, padding: 24 },
  metricHeading: {
    borderRadius: 14,
    marginBottom: 12,
    padding: 10,
  },
  metricHeadingTop: { alignItems: 'center', flexDirection: 'row', gap: 9 },
  metricIcon: {
    alignItems: 'center',
    backgroundColor: SURFACE.iconBg,
    borderColor: SURFACE.iconBorder,
    borderRadius: 10,
    borderWidth: 1,
    justifyContent: 'center',
  },
  metricTitle: { color: COLORS.text, fontFamily: 'Sora-Bold', fontSize: 18, fontWeight: '700' },
  modalRoot: { flex: 1, justifyContent: 'flex-end' },
  more: {
    alignItems: 'center',
    borderColor: GREEN,
    borderRadius: 13,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 8,
    justifyContent: 'center',
    marginTop: 8,
    minHeight: 47,
    padding: 12,
  },
  moreText: { color: GREEN, fontFamily: 'Sora-Bold', fontSize: 11, fontWeight: '700' },
  note: { fontSize: 10, lineHeight: 17, marginBottom: 8, marginTop: 18, textAlign: 'center' },
  podium: { alignItems: 'flex-end', flexDirection: 'row', gap: 8, marginBottom: 22, marginTop: 14 },
  podiumCard: {
    alignItems: 'center',
    borderRadius: 17,
    borderWidth: 1,
    minHeight: 160,
    paddingHorizontal: 4,
    paddingVertical: 8,
  },
  podiumColumn: { flex: 1, minWidth: 0 },
  podiumFirst: { minHeight: 180 },
  podiumMembers: { alignItems: 'center', flexGrow: 1, justifyContent: 'center' },
  podiumMeta: { color: COLORS.muted, fontSize: 10, lineHeight: 14, textAlign: 'center' },
  podiumName: {
    color: COLORS.text,
    fontFamily: 'Sora-Bold',
    fontSize: 10,
    fontWeight: '700',
    lineHeight: 14,
    marginTop: 3,
    minHeight: 28,
    textAlign: 'center',
  },
  podiumPerson: { alignItems: 'center', gap: 1, paddingVertical: 2, width: '100%' },
  podiumValue: {
    color: COLORS.text,
    fontFamily: 'Sora-Bold',
    fontSize: 23,
    fontVariant: ['tabular-nums'],
    fontWeight: '800',
  },
  population: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  populationText: { fontSize: 10 },
  rank: {
    color: COLORS.text,
    fontFamily: 'Sora-Bold',
    fontSize: 11,
    fontWeight: '700',
    textAlign: 'center',
    width: 25,
  },
  refreshOverlay: {
    alignItems: 'center',
    alignSelf: 'center',
    backgroundColor: SURFACE.refreshOverlayBg,
    borderColor: GREEN,
    borderRadius: 28,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 10,
    paddingVertical: 5,
    position: 'absolute',
    top: 8,
    zIndex: 2,
  },
  refreshOverlayText: { color: COLORS.text, fontFamily: 'Sora-SemiBold', fontSize: 10 },
  refreshPercent: { color: GREEN, fontFamily: 'Sora-Bold', fontSize: 10, minWidth: 31 },
  root: { backgroundColor: INK, flex: 1 },
  rowClub: { color: COLORS.muted, fontSize: 10, lineHeight: 14, marginTop: 3 },
  rowMeta: { color: COLORS.muted, fontSize: 10, marginTop: 3 },
  rowName: { color: COLORS.text, fontFamily: 'Sora-SemiBold', fontSize: 11, fontWeight: '600' },
  rowNumbers: { alignItems: 'flex-end', minWidth: 47 },
  rowValue: {
    color: COLORS.text,
    fontFamily: 'Sora-Bold',
    fontSize: 14,
    fontVariant: ['tabular-nums'],
    fontWeight: '700',
  },
  scrim: {
    backgroundColor: SURFACE.scrim,
    bottom: 0,
    left: 0,
    position: 'absolute',
    right: 0,
    top: 0,
  },
  scroll: { paddingBottom: 110, paddingHorizontal: 14, paddingTop: 16 },
  search: {
    alignItems: 'center',
    backgroundColor: SURFACE.input,
    borderColor: SURFACE.border,
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 10,
    marginBottom: 10,
    minHeight: 40,
    paddingHorizontal: 13,
  },
  searchInput: { color: COLORS.text, flex: 1, fontSize: 12, minWidth: 0, paddingVertical: 8 },
  sheet: {
    backgroundColor: INK,
    borderColor: SURFACE.border,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderWidth: 1,
    maxHeight: '85%',
    paddingTop: 10,
  },
  sheetContent: { paddingBottom: 42, paddingHorizontal: 18 },
  sheetHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 10,
    paddingBottom: 14,
    paddingHorizontal: 18,
  },
  small: { color: COLORS.muted, fontSize: 10 },
  table: { backgroundColor: SURFACE.table, borderRadius: 12, marginBottom: 12, overflow: 'hidden' },
  tableHeader: {
    alignItems: 'center',
    backgroundColor: SURFACE.tableHeader,
    flexDirection: 'row',
    gap: 9,
    paddingHorizontal: 10,
    paddingVertical: 11,
  },
  tableRow: {
    alignItems: 'center',
    borderBottomColor: SURFACE.rule,
    borderBottomWidth: 1,
    flexDirection: 'row',
    gap: 9,
    minHeight: 47,
    paddingHorizontal: 10,
    paddingVertical: 9,
  },
  tiedMembers: { flexDirection: 'row', gap: 4, justifyContent: 'flex-start' },
  tiedPerson: { alignSelf: 'center', width: 38 },
  winner: { flex: 1.08 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
});
