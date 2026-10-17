// File: src/modules/player/form/components/PlayerMatchStatsModal.tsx
// Descrizione: Modal con tutte le statistiche del giocatore per una partita.
// Responsabilità: UI presentazionale (loading/error/empty) con mapping label i18n.

import { BlurView } from 'expo-blur';
import { X } from 'lucide-react-native';
import React, { memo, useCallback, useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, Modal, Pressable, StyleSheet, View } from 'react-native';
import type { ListRenderItemInfo, TextStyle, ViewStyle } from 'react-native';

import { t } from '@/core/i18n';
import { Text, useAppTheme } from '@/core/theme';
import { Image } from '@/shared/components/SafeImage';

import { pf } from '../i18n/register';
import type { PlayerStatsMatchRow } from '../services/getPlayerMatchStats';
import type { TPlayerFormMatch } from '../services/schemas';
import { withAlpha } from '../utils/color';

type Props = {
  open: boolean;
  match: TPlayerFormMatch | null;
  loading: boolean;
  data: PlayerStatsMatchRow | null;
  error: string | null;
  onRetry?: () => void;
  onClose: () => void;
};

type StatEntry = [string, number | string | boolean | null];
type StatGroup = 'summary' | 'attack' | 'passing' | 'defense' | 'discipline';

const SKIP_KEYS = new Set([
  'fixture_id',
  'player_id',
  'player_team_id',
  'created_at',
  'updated_at',
  'expected_assists',
  'expected_goals',
  'expected_goals_on_target',
  'expected_goals_prevented',
  'extra_stats',
]);

const STAT_KEY_ALIASES: Record<string, string> = {
  dribble_attempts: 'dribble_attemps',
  aerials_won: 'areals_won',
  aerials_lost: 'areals_lost',
  aerials_won_percentage: 'areals_won_percentage',
  long_balls_won_percentage: 'long_balls_percentage',
};

const FALLBACK_LABELS: Record<string, string> = {
  accurate_crosses: 'Cross riusciti',
  accurate_passes: 'Passaggi riusciti',
  accurate_passes_percentage: 'Precisione passaggi',
  minutes_played: 'Minuti',
  rating: 'Valutazione',
  goals: 'Gol',
  assists: 'Assist',
  aerials: 'Duelli aerei',
  areals_lost: 'Duelli aerei persi',
  areals_won: 'Duelli aerei vinti',
  areals_won_percentage: 'Duelli aerei vinti %',
  backward_passes: 'Retropassaggi',
  ball_recovery: 'Palle recuperate',
  big_chances_created: 'Grandi occasioni create',
  big_chances_missed: 'Grandi occasioni mancate',
  blocked_shots: 'Tiri respinti',
  captain: 'Capitano',
  cleansheets: 'Porta inviolata',
  clearances: 'Respinte',
  dispossessed: 'Palle perse su contrasto',
  dribble_attemps: 'Dribbling tentati',
  dribbled_past: 'Dribbling subiti',
  duels_lost: 'Duelli persi',
  duels_won: 'Duelli vinti',
  duels_won_percentage: 'Duelli vinti %',
  fouls: 'Falli',
  fouls_drawn: 'Falli subiti',
  goals_conceded: 'Gol subiti',
  hit_woodwork: 'Legni colpiti',
  injuries: 'Infortuni',
  interceptions: 'Intercetti',
  key_passes: 'Passaggi chiave',
  long_balls: 'Lanci lunghi',
  long_balls_percentage: 'Lanci lunghi %',
  long_balls_won: 'Lanci lunghi riusciti',
  offsides: 'Fuorigioco',
  passes: 'Passaggi',
  passes_in_final_third: 'Passaggi terzo finale',
  penalties_missed: 'Rigori sbagliati',
  penalties_saved: 'Rigori parati',
  penalties_scored: 'Rigori segnati',
  penalties_taken: 'Rigori calciati',
  possession_lost: 'Palle perse',
  yellow_cards: 'Cartellini gialli',
  red_cards: 'Cartellini rossi',
  saves: 'Parate',
  saves_inside_box: 'Parate in area',
  second_yellow_cards: 'Secondi gialli',
  shots_blocked: 'Tiri bloccati',
  shots_blocked_defensive: 'Tiri bloccati difensivi',
  shots_blocked_offensive: 'Tiri bloccati offensivi',
  shots_off_target: 'Tiri fuori',
  shots_on_target: 'Tiri in porta',
  shots_total: 'Tiri totali',
  substitutions: 'Sostituzioni',
  successful_dribbles: 'Dribbling riusciti',
  tackles: 'Contrasti',
  tackles_won: 'Contrasti vinti',
  tackles_won_percentage: 'Contrasti vinti %',
  through_balls: 'Filtranti',
  through_balls_won: 'Filtranti riusciti',
  total_crosses: 'Cross totali',
  total_duels: 'Duelli totali',
  touches: 'Tocchi',
};

const PRIMARY_ORDER = [
  'rating',
  'minutes_played',
  'goals',
  'assists',
  'shots_total',
  'shots_on_target',
  'shots_off_target',
  'blocked_shots',
  'shots_blocked',
  'hit_woodwork',
  'big_chances_created',
  'big_chances_missed',
  'offsides',
  'penalties_taken',
  'penalties_scored',
  'penalties_missed',
  'penalties_saved',
  'key_passes',
  'passes',
  'accurate_passes',
  'accurate_passes_percentage',
  'passes_in_final_third',
  'backward_passes',
  'long_balls',
  'long_balls_won',
  'long_balls_won_percentage',
  'total_crosses',
  'accurate_crosses',
  'through_balls',
  'through_balls_won',
  'dribble_attempts',
  'successful_dribbles',
  'dribbled_past',
  'tackles',
  'tackles_won',
  'tackles_won_percentage',
  'interceptions',
  'clearances',
  'ball_recovery',
  'shots_blocked_defensive',
  'shots_blocked_offensive',
  'duels_won',
  'duels_lost',
  'total_duels',
  'duels_won_percentage',
  'aerials',
  'aerials_won',
  'aerials_lost',
  'aerials_won_percentage',
  'fouls',
  'fouls_drawn',
  'yellow_cards',
  'second_yellow_cards',
  'red_cards',
  'saves',
  'saves_inside_box',
  'goals_conceded',
  'cleansheets',
  'touches',
  'possession_lost',
  'dispossessed',
  'captain',
  'substitutions',
  'injuries',
];

const PRIMARY_ORDER_INDEX = new Map(PRIMARY_ORDER.map((key, index) => [key, index]));

const GROUPS: Array<{ key: StatGroup; labelKey: string; fallback: string }> = [
  { key: 'summary', labelKey: 'modal.tabs.summary', fallback: 'Sintesi' },
  { key: 'attack', labelKey: 'modal.tabs.attack', fallback: 'Attacco' },
  { key: 'passing', labelKey: 'modal.tabs.passing', fallback: 'Passaggi' },
  { key: 'defense', labelKey: 'modal.tabs.defense', fallback: 'Difesa' },
  { key: 'discipline', labelKey: 'modal.tabs.discipline', fallback: 'Disciplina' },
];

type StatGroupOption = (typeof GROUPS)[number];

const StatGroupTab = memo(function StatGroupTab({
  group,
  onSelect,
  selected,
}: {
  group: StatGroupOption;
  onSelect: (group: StatGroup) => void;
  selected: boolean;
}) {
  const theme = useAppTheme();
  const styles = useMemo<
    Record<'tab' | 'tabSelected', ViewStyle> & Record<'text' | 'textSelected', TextStyle>
  >(
    () => ({
      tab: {
        backgroundColor: theme.colors.surfaceAlt,
        borderColor: theme.colors.border,
        borderRadius: theme.radius.pill,
        borderWidth: StyleSheet.hairlineWidth,
        marginRight: theme.spacing.sm,
        paddingHorizontal: theme.spacing.md,
        paddingVertical: theme.spacing.xs,
      },
      tabSelected: {
        backgroundColor: theme.colors.accentSoft,
        borderColor: theme.colors.accent,
      },
      text: {
        color: theme.colors.textSecondary,
        fontFamily: theme.fonts.semibold,
        fontSize: theme.fontSizes.xs,
      },
      textSelected: { color: theme.colors.textPrimary },
    }),
    [theme],
  );
  const handlePress = useCallback(() => onSelect(group.key), [group.key, onSelect]);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      accessibilityLabel={pf(group.labelKey, group.fallback)}
      onPress={handlePress}
      style={[styles.tab, selected ? styles.tabSelected : null]}
      testID={`player-match-stats-tab-${group.key}`}
    >
      <Text style={[styles.text, selected ? styles.textSelected : null]}>
        {pf(group.labelKey, group.fallback).toUpperCase()}
      </Text>
    </Pressable>
  );
});

const StatEntryRow = memo(function StatEntryRow({ entry }: { entry: StatEntry }) {
  const theme = useAppTheme();
  const styles = useMemo<Record<'row', ViewStyle> & Record<'label' | 'value', TextStyle>>(
    () => ({
      label: { color: theme.colors.textSecondary, flex: 1, fontSize: theme.fontSizes.sm },
      row: {
        alignItems: 'center',
        backgroundColor: theme.colors.transparent,
        borderRadius: theme.radius.md,
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: theme.spacing.sm,
        paddingHorizontal: theme.spacing.md,
        paddingVertical: theme.spacing.sm,
      },
      value: {
        color: theme.colors.textPrimary,
        fontSize: theme.fontSizes.sm,
        fontWeight: '600',
      },
    }),
    [theme],
  );
  const [key, value] = entry;

  return (
    <View style={styles.row}>
      <Text style={styles.label}>{getStatLabel(key)}</Text>
      <Text style={styles.value}>{formatStatValue(key, value)}</Text>
    </View>
  );
});

const statGroupKey = (group: StatGroupOption) => group.key;
const statEntryKey = (entry: StatEntry) => entry[0];

const STAT_GROUP_BY_KEY: Partial<Record<string, Exclude<StatGroup, 'summary'>>> = {
  assists: 'attack',
  big_chances_created: 'attack',
  big_chances_missed: 'attack',
  blocked_shots: 'attack',
  goals: 'attack',
  hit_woodwork: 'attack',
  offsides: 'attack',
  penalties_missed: 'attack',
  penalties_scored: 'attack',
  penalties_taken: 'attack',
  shots_blocked: 'attack',
  shots_off_target: 'attack',
  shots_on_target: 'attack',
  shots_total: 'attack',
  successful_dribbles: 'attack',
  accurate_crosses: 'passing',
  accurate_passes: 'passing',
  accurate_passes_percentage: 'passing',
  backward_passes: 'passing',
  key_passes: 'passing',
  long_balls: 'passing',
  long_balls_won: 'passing',
  long_balls_won_percentage: 'passing',
  passes: 'passing',
  passes_in_final_third: 'passing',
  through_balls: 'passing',
  through_balls_won: 'passing',
  total_crosses: 'passing',
  aerials: 'defense',
  aerials_lost: 'defense',
  aerials_won: 'defense',
  aerials_won_percentage: 'defense',
  ball_recovery: 'defense',
  clearances: 'defense',
  dribbled_past: 'defense',
  duels_lost: 'defense',
  duels_won: 'defense',
  duels_won_percentage: 'defense',
  interceptions: 'defense',
  saves: 'defense',
  saves_inside_box: 'defense',
  tackles: 'defense',
  tackles_won: 'defense',
  tackles_won_percentage: 'defense',
  total_duels: 'defense',
  fouls: 'discipline',
  fouls_drawn: 'discipline',
  injuries: 'discipline',
  red_cards: 'discipline',
  second_yellow_cards: 'discipline',
  yellow_cards: 'discipline',
};

function humanizeKey(key: string) {
  return key.replace(/_/g, ' ').replace(/\b\w/g, (char) => char.toUpperCase());
}

function getStatLabel(key: string) {
  const alias = STAT_KEY_ALIASES[key] ?? key;
  const fallback = FALLBACK_LABELS[key] ?? FALLBACK_LABELS[alias] ?? humanizeKey(key);
  return pf(`modal.stats.${alias}`, t(`player.statistics.fields.${alias}`, fallback));
}

function formatStatValue(key: string, value: number | string | boolean | null) {
  if (value === null || value === undefined) return '-';
  if (typeof value === 'number') {
    if (key === 'rating') return value.toFixed(1);
    if (key.endsWith('_percentage')) return `${value.toFixed(1)}%`;
    if (Number.isInteger(value)) return String(value);
    return value.toFixed(1);
  }
  if (typeof value === 'boolean')
    return value ? pf('modal.boolean.yes', 'Sì') : pf('modal.boolean.no', 'No');
  return String(value);
}

function buildEntries(data: PlayerStatsMatchRow | null): StatEntry[] {
  if (!data) return [];
  const entries = Object.entries(data).filter(([key, value]) => {
    if (SKIP_KEYS.has(key)) return false;
    if (key.startsWith('expected_')) return false;
    return value !== null && value !== undefined;
  }) as StatEntry[];

  return entries.sort(([a], [b]) => {
    const ia = PRIMARY_ORDER_INDEX.get(a) ?? 999;
    const ib = PRIMARY_ORDER_INDEX.get(b) ?? 999;
    if (ia !== ib) return ia - ib;
    return a.localeCompare(b);
  });
}

function getScoreLabel(match: TPlayerFormMatch | null) {
  if (!match) return '-';
  if (match.status === 'FT') return `${match.score_home ?? '-'}-${match.score_away ?? '-'}`;
  return match.status;
}

function filterEntriesByGroup(entries: StatEntry[], group: StatGroup) {
  if (group === 'summary') return entries;
  return entries.filter(([key]) => STAT_GROUP_BY_KEY[key] === group);
}

function getAppearanceLabel(match: TPlayerFormMatch | null) {
  if (!match) return null;
  const status = match.appearance?.status;
  if (status === 'starter') return pf('appearance.starter', 'Titolare');
  if (status === 'substitute') return pf('appearance.substitute', 'Subentrato');
  if (status === 'bench') return pf('appearance.bench', 'Non utilizzato');
  if (status === 'sidelined') {
    return match.appearance?.label ?? pf('appearance.sidelined', 'Squalificato/Infortunato');
  }
  if (status === 'upcoming') return pf('appearance.upcoming', 'Da giocare');
  return null;
}

export function PlayerMatchStatsModal({
  open,
  match,
  loading,
  data,
  error,
  onRetry,
  onClose,
}: Props) {
  const theme = useAppTheme();
  const [activeGroup, setActiveGroup] = useState<StatGroup>('summary');

  const entries = useMemo(() => buildEntries(data), [data]);
  const visibleEntries = useMemo(
    () => filterEntriesByGroup(entries, activeGroup),
    [activeGroup, entries],
  );
  const handleSelectGroup = useCallback((group: StatGroup) => setActiveGroup(group), []);
  const renderStatGroup = useCallback(
    ({ item }: ListRenderItemInfo<StatGroupOption>) => (
      <StatGroupTab group={item} onSelect={handleSelectGroup} selected={activeGroup === item.key} />
    ),
    [activeGroup, handleSelectGroup],
  );
  const renderStatEntry = useCallback(
    ({ item }: ListRenderItemInfo<StatEntry>) => <StatEntryRow entry={item} />,
    [],
  );
  const scoreLabel = getScoreLabel(match);
  const appearanceLabel = getAppearanceLabel(match);

  const styles = useMemo(
    () =>
      ({
        backdrop: {
          alignItems: 'center',
          flex: 1,
          justifyContent: 'center',
        },
        card: {
          backgroundColor: theme.colors.transparent,
          borderRadius: theme.radius.lg,
          overflow: 'hidden',
          padding: theme.spacing.lg,
          width: '100%',
        },
        cardWrapper: {
          maxHeight: '82%',
          position: 'relative',
          width: '92%',
        },
        centered: { alignItems: 'center' },
        closeHit: {
          alignItems: 'center',
          backgroundColor: withAlpha(theme.colors.surfaceElevated, 0.92),
          borderColor: theme.colors.glassBorder,
          borderRadius: theme.radius.pill,
          borderWidth: StyleSheet.hairlineWidth,
          height: 45,
          justifyContent: 'center',
          width: 45,
        },
        closeWrap: {
          position: 'absolute',
          right: -10,
          top: -10,
          zIndex: 3,
        },
        emptyText: { color: theme.colors.textSecondary, marginTop: theme.spacing.sm },
        errorButton: {
          alignItems: 'center',
          alignSelf: 'center',
          backgroundColor: theme.colors.accent,
          borderRadius: theme.radius.md,
          marginTop: theme.spacing.md,
          paddingHorizontal: theme.spacing.lg,
          paddingVertical: theme.spacing.sm,
        },
        errorButtonText: {
          color: theme.colors.black,
          fontFamily: theme.fonts.semibold,
          fontSize: theme.fontSizes.sm,
        },
        header: {
          alignItems: 'center',
          backgroundColor: theme.colors.transparent,
          borderRadius: theme.radius.md,
          flexDirection: 'row',
          justifyContent: 'center',
          marginBottom: theme.spacing.sm,
          padding: theme.spacing.sm,
        },
        headerName: {
          color: theme.colors.textPrimary,
          fontFamily: theme.fonts.semibold,
          fontSize: theme.fontSizes.md,
          maxWidth: 110,
        },
        headerSpacer: { color: theme.colors.textSecondary, marginHorizontal: theme.spacing.sm },
        logo: { height: 28, marginRight: theme.spacing.sm, width: 28 },
        logoFallback: {
          alignItems: 'center',
          backgroundColor: theme.colors.surfaceElevated,
          borderColor: theme.colors.border,
          borderRadius: theme.radius.md,
          borderWidth: StyleSheet.hairlineWidth,
          height: 28,
          justifyContent: 'center',
          marginRight: theme.spacing.sm,
          width: 28,
        },
        logoFallbackText: { color: theme.colors.textPrimary, fontWeight: '700' },
        metaLine: {
          color: theme.colors.textMuted,
          fontSize: theme.fontSizes.xs,
          marginBottom: theme.spacing.md,
          textAlign: 'center',
        },
        overlay: {
          ...StyleSheet.absoluteFill,
          backgroundColor: theme.colors.black,
          opacity: 0.45,
        },
        score: {
          color: theme.colors.textPrimary,
          fontFamily: theme.fonts.semibold,
          fontSize: theme.fontSizes.md,
          marginHorizontal: theme.spacing.sm,
        },
        tabs: {
          marginBottom: theme.spacing.md,
        },
        teamBlock: { alignItems: 'center', flexDirection: 'row' },
      }) as const,
    [theme],
  );

  if (!open) return null;

  const home = match?.home_team;
  const away = match?.away_team;
  const metaLine = [
    data?.rating !== null && data?.rating !== undefined
      ? `${pf('modal.stats.rating', 'Valutazione')} ${formatStatValue('rating', data.rating)}`
      : null,
    data?.minutes_played !== null && data?.minutes_played !== undefined
      ? `${formatStatValue('minutes_played', data.minutes_played)} ${pf(
          'modal.minuteShort',
          'min',
        )}`
      : null,
    appearanceLabel,
  ]
    .filter(Boolean)
    .join(' · ');

  function renderTeam(team: TPlayerFormMatch['home_team'] | undefined) {
    return (
      <View style={styles.teamBlock}>
        {team?.logo ? (
          <Image source={{ uri: team.logo }} style={styles.logo} contentFit="contain" />
        ) : (
          <View style={styles.logoFallback}>
            <Text style={styles.logoFallbackText}>
              {(team?.name ?? '-').slice(0, 1).toUpperCase()}
            </Text>
          </View>
        )}
        <Text numberOfLines={1} style={styles.headerName}>
          {team?.name ?? pf('unknownTeam', 'Sconosciuto')}
        </Text>
      </View>
    );
  }

  function renderStatsContent() {
    if (loading) {
      return (
        <View style={styles.centered}>
          <ActivityIndicator color={theme.colors.accent} />
          <Text style={styles.emptyText}>{pf('modal.loading', 'Caricamento statistiche...')}</Text>
        </View>
      );
    }

    if (error) {
      return (
        <View style={styles.centered}>
          <Text style={styles.emptyText}>{pf('modal.error', 'Si è verificato un errore')}</Text>
          {onRetry ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={pf('actions.retry', 'Riprova')}
              onPress={onRetry}
              style={styles.errorButton}
              testID="player-match-stats-retry"
            >
              <Text style={styles.errorButtonText}>{pf('actions.retry', 'Riprova')}</Text>
            </Pressable>
          ) : null}
        </View>
      );
    }

    if (entries.length === 0) {
      return (
        <Text style={styles.emptyText}>{pf('modal.empty', 'Nessuna statistica disponibile')}</Text>
      );
    }

    return (
      <>
        <FlatList
          data={GROUPS}
          horizontal
          keyExtractor={statGroupKey}
          renderItem={renderStatGroup}
          showsHorizontalScrollIndicator={false}
          style={styles.tabs}
          testID="player-match-stats-tabs"
        />
        {visibleEntries.length > 0 ? (
          <FlatList
            data={visibleEntries}
            keyExtractor={statEntryKey}
            renderItem={renderStatEntry}
            showsVerticalScrollIndicator={false}
          />
        ) : (
          <Text style={styles.emptyText}>
            {pf('modal.emptyGroup', 'Nessuna statistica in questa sezione')}
          </Text>
        )}
      </>
    );
  }

  return (
    <Modal visible={open} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <BlurView intensity={30} tint="dark" style={StyleSheet.absoluteFill} />
        <View style={styles.overlay} />
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={onClose}
          testID="player-match-stats-backdrop"
        />
        <View style={styles.cardWrapper}>
          <Pressable
            style={styles.closeWrap}
            onPress={onClose}
            accessibilityRole="button"
            accessibilityLabel={pf('modal.close', 'Chiudi')}
          >
            <View style={styles.closeHit}>
              <X color={theme.colors.textPrimary} size={28} />
            </View>
          </Pressable>
          <View style={styles.card}>
            <View style={styles.header}>
              {renderTeam(home)}
              <Text style={styles.score}>{scoreLabel}</Text>
              {renderTeam(away)}
            </View>
            <Text style={styles.metaLine}>{metaLine}</Text>
            {renderStatsContent()}
          </View>
        </View>
      </View>
    </Modal>
  );
}
