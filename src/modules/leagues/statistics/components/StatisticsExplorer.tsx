import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import Animated from 'react-native-reanimated';

import { Text } from '@/core/theme';
import { Image } from '@/shared/components/SafeImage';
import { useLeagueTabScroll } from '@/shared/hooks/useLeagueTabScroll';
import { matchEntryHref } from '@/shared/navigation/detailRoutes';

import type { useStatisticsExplorer } from '../screens/useStatisticsExplorer';
import {
  STATISTICS_CATALOG,
  STATISTICS_GROUPS,
  metricMeasures,
  type StatisticsMetric,
  type StatisticsMeasure,
} from '../services/statisticsCatalog';
import { formatStatistic, type StatisticsRow } from '../services/statisticsDataset';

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
  selected: '#14343E',
  greenGlow: '#00E58A28',
  medalText: '#15212A',
};
const INK = '#071321';
const GREEN = '#37D6C4';
const COLORS = { text: '#F3F7FA', muted: '#ACBAC7', line: '#29434F', panel: '#091E29' };
const medal = { 1: '#E8BA36', 2: '#B5C4D0', 3: '#C4873F' } as Record<number, string>;
const MEASURES: Record<StatisticsMeasure, string> = {
  total: 'Totale',
  average: 'Media',
  per90: 'Per 90 min',
};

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
          accessibilityLabel="Cancella ricerca"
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
  const scroll = useLeagueTabScroll();
  const [expanded, setExpanded] = useState<Record<string, boolean>>({ attack: true });
  const [detailCount, setDetailCount] = useState(10);
  const [showInfo, setShowInfo] = useState(false);
  useEffect(() => {
    setDetailCount(10);
  }, [m.detail]);
  const metrics = STATISTICS_CATALOG.filter((metric) => metric.area === m.area);
  const normalized = (v: string) =>
    v
      .toLocaleLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');
  const matching = metrics.filter((metric) =>
    normalized(`${metric.title} ${metric.description}`).includes(
      normalized(m.catalogSearch.trim()),
    ),
  );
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
  const benchmarkDenominator = m.rows.reduce((n, row) => n + row.denominator, 0);
  const benchmark = benchmarkDenominator
    ? (m.rows.reduce((n, row) => n + row.total, 0) / benchmarkDenominator) *
      (metric?.denominator ? 100 : m.measure === 'per90' ? 90 : 1)
    : null;
  const muted = COLORS.muted;
  const rowValue = (row: StatisticsRow) =>
    metric ? formatStatistic(row.value, metric, m.measure) : '';
  const rowSecondary = (row: StatisticsRow) =>
    metric && metric.kind !== 'percent' && metric.kind !== 'rating'
      ? m.measure === 'total'
        ? `${formatStatistic(row.total / Math.max(1, row.appearances), metric, 'average')} a partita`
        : `${formatStatistic(row.total, metric, 'total')} in ${row.appearances} partite`
      : `${row.appearances} partite`;
  const contentKey = `${m.area}:${metric?.id ?? 'catalog'}`;

  return (
    <View style={s.root} testID="league.statistics.explorer">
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
                m.area === area ? ['#14313E', '#172C40', '#102A3A'] : ['transparent', 'transparent']
              }
              style={s.areaGradient}
            >
              <Icon
                name={area === 'teams' ? 'people-outline' : 'person-outline'}
                color={m.area === area ? GREEN : muted}
              />
              <Text style={[s.areaLabel, m.area !== area && { color: muted }]}>
                {area === 'teams' ? 'Squadre' : 'Giocatori'}
              </Text>
            </LinearGradient>
          </Pressable>
        ))}
      </View>
      <Animated.ScrollView
        key={contentKey}
        {...scroll}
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
        {!metric ? (
          <>
            <Search
              value={m.catalogSearch}
              onChange={m.setCatalogSearch}
              placeholder="Cerca una statistica…"
              testID="league.statistics.catalog.search"
            />
            <View style={s.catalogHeading}>
              <Icon name="stats-chart" color={GREEN} />
              <Text style={s.catalogTitle}>
                Catalogo statistiche {m.area === 'teams' ? 'squadre' : 'giocatori'}
              </Text>
              <Text style={s.count}>{metrics.length}</Text>
            </View>
            {STATISTICS_GROUPS.map((group) => {
              const items = matching.filter((item) => item.group === group.id);
              if (!items.length) return null;
              const open = Boolean(m.catalogSearch.trim()) || expanded[group.id];
              return (
                <View key={group.id} style={[s.group, { borderColor: SURFACE.border }]}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityState={{ expanded: open }}
                    onPress={() => setExpanded((old) => ({ ...old, [group.id]: !old[group.id] }))}
                    testID={`league.statistics.group.${group.id}`}
                  >
                    <LinearGradient
                      colors={['#162739', '#111E2D']}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 0 }}
                      style={s.groupHeader}
                    >
                      <View style={[s.groupIcon, { borderColor: `${group.color}30` }]}>
                        <Icon name={group.icon} color={COLORS.text} size={27} />
                      </View>
                      <View style={s.flex}>
                        <Text style={s.groupTitle}>{group.title}</Text>
                        <Text style={s.groupSubtitle}>{group.subtitle}</Text>
                      </View>
                      <Text style={[s.groupCount, { color: group.color }]}>{items.length}</Text>
                      <Icon name={open ? 'chevron-up' : 'chevron-down'} />
                    </LinearGradient>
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
                          <MetricIcon metric={item} />
                          <View style={s.flex}>
                            <Text style={s.itemTitle}>{item.title}</Text>
                          </View>
                          <Icon name="chevron-forward" size={21} />
                        </Pressable>
                      ))}
                    </View>
                  ) : null}
                </View>
              );
            })}
            {!matching.length ? (
              <Text style={[s.note, { color: muted }]}>
                Nessuna statistica corrisponde alla ricerca.
              </Text>
            ) : null}
            <Text style={[s.note, { color: muted }]}>
              {seasonLabel} · Tutte le categorie sono consultabili
            </Text>
          </>
        ) : (
          <>
            {m.teamOrigin ? (
              <Chip label={`Torna a ${m.teamOrigin.detail.name}`} onPress={m.returnToTeam} />
            ) : null}
            <Pressable
              accessibilityRole="button"
              onPress={m.back}
              style={s.back}
              testID="league.statistics.back"
            >
              <Icon name="chevron-back" />
              <Text style={[s.backText, { color: muted }]}>Catalogo statistiche</Text>
            </Pressable>
            <LinearGradient
              colors={['#00352D55', '#06202B88']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={s.metricHeading}
            >
              <MetricIcon metric={metric} size={46} />
              <View style={s.flex}>
                <Text style={s.metricTitle}>{metric.title}</Text>
                <Text style={[s.itemDescription, { color: muted }]}>
                  {m.measure === 'total'
                    ? 'Totale nella stagione'
                    : m.measure === 'per90'
                      ? 'Media per 90 minuti'
                      : 'Media per partita'}{' '}
                  · {seasonLabel}
                </Text>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Informazioni sulla statistica"
                style={s.clear}
                onPress={() => setShowInfo((value) => !value)}
              >
                <Icon name="information-circle-outline" />
              </Pressable>
            </LinearGradient>
            {showInfo ? (
              <View style={s.message}>
                <Text style={s.detailText}>
                  Dati del provider per il campionato e la stagione selezionati. Le medie utilizzano
                  le partite con un dato disponibile; gli zeri sono mostrati come ricevuti. Tocca
                  una squadra o un giocatore per vedere il dettaglio.
                </Text>
              </View>
            ) : null}
            <View style={s.controlLine}>
              <View style={s.measureRow}>
                {metricMeasures(metric).map((measure) => (
                  <Chip
                    key={measure}
                    label={MEASURES[measure]}
                    selected={m.measure === measure}
                    onPress={() => m.setMeasure(measure)}
                    testID={`league.statistics.measure.${measure}`}
                  />
                ))}
              </View>
              <Pressable
                style={s.filterButton}
                accessibilityRole="button"
                accessibilityState={{ expanded: m.filtersVisible }}
                onPress={() => m.setFiltersVisible(!m.filtersVisible)}
                testID="league.statistics.filters.toggle"
              >
                <Icon name="funnel-outline" size={18} />
                <Text style={s.chipText}>Filtri</Text>
              </Pressable>
            </View>
            {m.filtersVisible ? (
              <View style={s.filters}>
                <Text style={s.small}>ORDINAMENTO</Text>
                <View style={s.wrap}>
                  <Chip
                    label="Dal più alto"
                    selected={m.direction === 'desc'}
                    onPress={() => m.setDirection('desc')}
                  />
                  <Chip
                    label="Dal più basso"
                    selected={m.direction === 'asc'}
                    onPress={() => m.setDirection('asc')}
                  />
                </View>
                {m.area === 'teams' ? (
                  <>
                    <Text style={s.small}>SEDE DELLE PARTITE</Text>
                    <View style={s.wrap}>
                      {[
                        ['all', 'Tutte'],
                        ['home', 'Casa'],
                        ['away', 'Trasferta'],
                      ].map(([value = 'all', label = 'Tutti']) => (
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
                    <Text style={s.small}>RUOLO</Text>
                    <View style={s.wrap}>
                      {[
                        ['all', 'Tutti'],
                        ['24', 'Portieri'],
                        ['25', 'Difensori'],
                        ['26', 'Centrocampisti'],
                        ['27', 'Attaccanti'],
                      ].map(([value = 'all', label = 'Tutti']) => (
                        <Chip
                          key={value}
                          label={label}
                          selected={m.role === value}
                          onPress={() => m.setRole(value)}
                        />
                      ))}
                    </View>
                    <Text style={s.small}>SQUADRA</Text>
                    <ScrollView
                      horizontal
                      showsHorizontalScrollIndicator={false}
                      contentContainerStyle={s.clubStrip}
                      testID="league.statistics.filters.clubs"
                    >
                      <Chip
                        label="Tutte"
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
                {m.rows.length} {m.area === 'teams' ? 'squadre' : 'giocatori'}
              </Text>
              <Pressable
                accessibilityRole="button"
                onPress={m.refresh}
                style={s.refresh}
                accessibilityLabel="Aggiorna statistiche"
              >
                <Icon name="refresh-outline" color={GREEN} size={16} />
                <Text style={s.refreshText}>{m.refreshing ? 'Controllo…' : 'Aggiorna'}</Text>
              </Pressable>
            </View>
            {m.updateAvailable ? (
              <View style={s.benchmark}>
                <Text style={s.benchmarkText}>Statistiche aggiornate</Text>
                <Chip label="Visualizza" onPress={m.applyUpdate} />
              </View>
            ) : null}
            {m.updatesCurrent ? <Text style={s.note}>I dati sono già aggiornati.</Text> : null}
            {m.refreshError ? (
              <View style={s.message}>
                <Text style={s.detailText}>
                  Aggiornamento non riuscito. Stai consultando i dati caricati in precedenza.
                </Text>
                <Chip label="Riprova" onPress={m.refresh} />
              </View>
            ) : null}
            {m.loading ? (
              <ActivityIndicator
                color={GREEN}
                style={s.loading}
                accessibilityLabel="Caricamento statistiche"
              />
            ) : null}
            {m.error ? (
              <View style={s.message}>
                <Text style={s.itemTitle}>Non è stato possibile aggiornare le statistiche.</Text>
                <Chip label="Riprova" onPress={m.refresh} />
              </View>
            ) : null}
            {!m.loading && !m.error && !m.rows.length ? (
              <View style={s.message}>
                <Icon name="bar-chart-outline" size={32} />
                <Text style={s.itemTitle}>Nessun dato per questa selezione</Text>
                <Text style={s.itemDescription}>
                  Puoi cambiare i filtri o scegliere un’altra categoria.
                </Text>
              </View>
            ) : null}
            {benchmark !== null && metric.kind !== 'rating' ? (
              <View style={s.benchmark}>
                <Icon name="stats-chart" color={GREEN} />
                <Text style={s.benchmarkText}>
                  Media{' '}
                  {m.measure === 'total'
                    ? 'per ' + (m.area === 'teams' ? 'squadra' : 'giocatore')
                    : 'lega'}
                  : {formatStatistic(benchmark, metric, m.measure)}
                </Text>
              </View>
            ) : null}
            {m.area === 'players' ? (
              <Search
                value={m.search}
                onChange={m.setSearch}
                placeholder="Cerca un giocatore…"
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
                          contentContainerStyle={s.podiumMembers}
                          nestedScrollEnabled
                          showsVerticalScrollIndicator={false}
                        >
                          {group.rows.map((row) => (
                            <Pressable
                              key={row.id}
                              accessibilityRole="button"
                              onPress={() => m.setDetail(row)}
                              style={s.podiumPerson}
                            >
                              <Portrait row={row} size={group.rows.length > 1 ? 22 : 40} />
                              <Text style={s.podiumName}>{row.name}</Text>
                            </Pressable>
                          ))}
                        </ScrollView>
                        <Text style={s.podiumValue}>
                          {group.rows[0] ? rowValue(group.rows[0]) : ''}
                        </Text>
                        <Text style={s.podiumMeta}>
                          {group.rows.length === 1 && group.rows[0]
                            ? rowSecondary(group.rows[0])
                            : `${group.rows.length} a pari merito`}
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
                    {m.area === 'teams' ? 'Squadra' : 'Giocatore'}
                  </Text>
                  <Text style={s.small}>
                    {MEASURES[m.measure]}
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
                    accessibilityLabel={`${row.rank}. ${row.name}, ${rowValue(row)}`}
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
                        {row.requiredMatches > row.appearances
                          ? `Campione: ${row.appearances}/${row.requiredMatches}`
                          : m.measure === 'total'
                            ? `${formatStatistic(row.total / Math.max(1, row.appearances), metric, 'average')}/gara`
                            : `${row.appearances} gare`}
                      </Text>
                    </View>
                  </Pressable>
                ))}
              </View>
            ) : null}
            {m.search.trim() && !list.length ? (
              <Text style={[s.note, { color: muted }]}>Nessun risultato per “{m.search}”.</Text>
            ) : null}
            {list.length > m.visibleCount ? (
              <Pressable style={s.more} accessibilityRole="button" onPress={m.loadMore}>
                <Text style={s.moreText}>
                  Mostra altri {Math.min(30, list.length - m.visibleCount)}
                </Text>
                <Icon name="chevron-down" color={GREEN} />
              </Pressable>
            ) : null}
            {m.loadedAt ? (
              <Text style={[s.note, { color: muted }]}>
                Dati caricati il {new Date(m.loadedAt).toLocaleDateString('it-IT')} ·{' '}
                {new Date(m.loadedAt).toLocaleTimeString('it-IT', {
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </Text>
            ) : null}
          </>
        )}
      </Animated.ScrollView>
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
            accessibilityLabel="Chiudi dettaglio"
          />
          {m.detail && metric ? (
            <View style={s.sheet} accessibilityViewIsModal>
              <View style={s.handle} />
              <View style={s.sheetHeader}>
                <Portrait row={m.detail} size={44} />
                <View style={s.flex}>
                  <Text style={s.metricTitle}>{m.detail.name}</Text>
                  <Text style={s.itemDescription}>
                    {metric.title} · {seasonLabel}
                  </Text>
                </View>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Chiudi"
                  style={s.clear}
                  onPress={() => m.setDetail(null)}
                >
                  <Icon name="close" />
                </Pressable>
              </View>
              <ScrollView contentContainerStyle={s.sheetContent}>
                <Text style={s.detailValue}>{rowValue(m.detail)}</Text>
                <Text style={s.centerMeta}>
                  {rowSecondary(m.detail)}
                  {m.detail.rank ? ` · posizione ${m.detail.rank}` : ' · campione ridotto'}
                </Text>
                <View style={s.detailSection}>
                  <Text style={s.itemTitle}>Come si calcola</Text>
                  <Text style={s.detailText}>
                    {metric.kind === 'rating'
                      ? 'Valutazione media fornita dal provider. Per i giocatori con più squadre si utilizzano i singoli voti disponibili, senza contare le partite prive di voto.'
                      : metric.kind === 'percent'
                        ? metric.denominator
                          ? 'Rapporto tra successi e tentativi complessivi, moltiplicato per 100.'
                          : 'Media dei valori di possesso disponibili nelle partite giocate.'
                        : m.measure === 'total'
                          ? 'Somma dei valori disponibili nella stagione selezionata.'
                          : m.measure === 'per90'
                            ? 'Totale diviso per i minuti giocati, moltiplicato per 90.'
                            : 'Totale diviso per le partite con il dato disponibile.'}
                  </Text>
                  <Text style={s.detailText}>
                    Fonte: dati del provider presenti in WinAlyze. I dati mancanti non sono
                    conteggiati come zero. {m.detail.observations} partite con dati per questa
                    selezione. Copertura: {m.detail.observations} su {m.detail.expectedObservations}{' '}
                    partite.
                  </Text>
                  {metric.field.includes('expected') || metric.field.includes('aerial') ? (
                    <Text style={s.detailText}>
                      Questi dati sono mostrati come ricevuti dal provider; copertura e significato
                      possono variare.
                    </Text>
                  ) : null}
                </View>
                {m.area === 'teams' ? (
                  <View style={s.detailSection}>
                    <Text style={s.itemTitle}>Partite considerate</Text>
                    {m.detail.facts
                      .filter((f) => f.values[metric.field] !== null)
                      .sort((a, b) => (b.date ?? '').localeCompare(a.date ?? ''))
                      .slice(0, detailCount)
                      .map((f) => (
                        <Pressable
                          key={f.fixtureId}
                          style={s.matchRow}
                          onPress={() => {
                            if (f.fixtureId) {
                              m.setDetail(null);
                              router.push(matchEntryHref(f.fixtureId, { status: 'FT' }));
                            }
                          }}
                        >
                          <View style={s.flex}>
                            <Text style={s.rowName}>{f.opponent}</Text>
                            <Text style={s.rowClub}>
                              {f.date ? new Date(f.date).toLocaleDateString('it-IT') : ''} ·{' '}
                              {f.venue === 'home' ? 'Casa' : 'Trasferta'}
                            </Text>
                          </View>
                          <Text style={s.rowValue}>{f.values[metric.field]}</Text>
                          <Icon name="chevron-forward" size={17} />
                        </Pressable>
                      ))}
                    {m.detail.facts.length > detailCount ? (
                      <Chip
                        label="Mostra altre partite"
                        onPress={() => setDetailCount((n) => n + 20)}
                      />
                    ) : null}
                  </View>
                ) : (
                  <View style={s.detailSection}>
                    <Text style={s.itemTitle}>Contributi per squadra</Text>
                    {m.detail.facts.map((f) => (
                      <View style={s.matchRow} key={f.clubId}>
                        <Text style={[s.rowName, s.flex]}>{f.clubName}</Text>
                        <Text style={s.small}>{f.appearances} presenze</Text>
                        <Text style={s.rowValue}>{f.values[metric.field] ?? '—'}</Text>
                      </View>
                    ))}
                  </View>
                )}
                {m.canExplorePlayers ? (
                  <Pressable
                    style={s.more}
                    accessibilityRole="button"
                    onPress={() => {
                      if (m.detail) m.explorePlayers(m.detail);
                    }}
                  >
                    <Text style={s.moreText}>Esplora giocatori</Text>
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
                    {m.area === 'teams' ? 'Apri scheda squadra' : 'Apri profilo giocatore'}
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
    marginHorizontal: 14,
    marginTop: 10,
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
    gap: 10,
    marginBottom: 10,
    padding: 11,
  },
  benchmarkText: {
    color: COLORS.text,
    flex: 1,
    fontFamily: 'Sora-SemiBold',
    fontSize: 11,
    fontWeight: '600',
  },
  catalogHeading: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 8,
    marginBottom: 10,
    marginTop: 4,
  },
  catalogItem: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 9,
    minHeight: 44,
    paddingVertical: 9,
  },
  catalogTitle: {
    color: COLORS.text,
    flex: 1,
    fontFamily: 'Sora-Bold',
    fontSize: 13,
    fontWeight: '700',
  },
  centerMeta: {
    color: COLORS.muted,
    fontSize: 10,
    marginBottom: 18,
    marginTop: 5,
    textAlign: 'center',
  },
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
    gap: 8,
    justifyContent: 'space-between',
    marginBottom: 7,
  },
  count: {
    backgroundColor: SURFACE.badge,
    borderRadius: 20,
    color: COLORS.muted,
    fontSize: 10,
    overflow: 'hidden',
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  detailSection: { borderTopColor: SURFACE.rule, borderTopWidth: 1, paddingVertical: 16 },
  detailText: { color: COLORS.muted, fontSize: 10, lineHeight: 20, marginTop: 9 },
  detailValue: {
    color: COLORS.text,
    fontFamily: 'Sora-Bold',
    fontSize: 36,
    fontWeight: '800',
    marginTop: 12,
    textAlign: 'center',
  },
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
    backgroundColor: SURFACE.group,
    borderRadius: 14,
    borderWidth: 1,
    marginBottom: 10,
    overflow: 'hidden',
  },
  groupCount: {
    backgroundColor: SURFACE.groupBadge,
    borderRadius: 9,
    fontFamily: 'Sora-Bold',
    fontSize: 13,
    fontWeight: '700',
    overflow: 'hidden',
    paddingHorizontal: 9,
    paddingVertical: 5,
  },
  groupHeader: { alignItems: 'center', flexDirection: 'row', gap: 10, minHeight: 58, padding: 10 },
  groupIcon: {
    alignItems: 'center',
    backgroundColor: SURFACE.iconTint,
    borderRadius: 12,
    borderWidth: 1,
    height: 42,
    justifyContent: 'center',
    width: 42,
  },
  groupItems: { paddingHorizontal: 14 },
  groupSubtitle: { color: COLORS.muted, fontSize: 10, lineHeight: 17, marginTop: 3 },
  groupTitle: { color: COLORS.text, fontFamily: 'Sora-Bold', fontSize: 16, fontWeight: '700' },
  handle: {
    alignSelf: 'center',
    backgroundColor: SURFACE.handle,
    borderRadius: 2,
    height: 4,
    marginBottom: 15,
    width: 38,
  },
  itemDescription: { color: COLORS.muted, fontSize: 10, lineHeight: 17, marginTop: 3 },
  itemDivider: { borderTopColor: SURFACE.separator, borderTopWidth: 1 },
  itemTitle: { color: COLORS.text, fontFamily: 'Sora-Bold', fontSize: 13, fontWeight: '700' },
  loading: { padding: 40 },
  matchRow: {
    alignItems: 'center',
    borderBottomColor: SURFACE.rule,
    borderBottomWidth: 1,
    flexDirection: 'row',
    gap: 10,
    paddingVertical: 13,
  },
  measureRow: { flexDirection: 'row', flexShrink: 1, flexWrap: 'wrap', gap: 5 },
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
    alignItems: 'center',
    borderRadius: 14,
    flexDirection: 'row',
    gap: 9,
    marginBottom: 12,
    padding: 10,
  },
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
    height: 150,
    paddingHorizontal: 4,
    paddingVertical: 8,
  },
  podiumColumn: { flex: 1, minWidth: 0 },
  podiumFirst: { height: 170 },
  podiumMembers: { alignItems: 'center', flexGrow: 1, justifyContent: 'center' },
  podiumMeta: { color: COLORS.muted, fontSize: 10, lineHeight: 14, textAlign: 'center' },
  podiumName: {
    color: COLORS.text,
    fontFamily: 'Sora-Bold',
    fontSize: 10,
    fontWeight: '700',
    marginTop: 3,
    textAlign: 'center',
  },
  podiumPerson: { alignItems: 'center', gap: 1, paddingVertical: 2 },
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
  refresh: { alignItems: 'center', flexDirection: 'row', gap: 5, paddingVertical: 8 },
  refreshText: { color: GREEN, fontSize: 10 },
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
  winner: { flex: 1.08 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
});
