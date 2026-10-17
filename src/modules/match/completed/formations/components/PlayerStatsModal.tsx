// File: src/modules/match/completed/formations/components/PlayerStatsModal.tsx
// Descrizione: Modal per mostrare le statistiche complete del giocatore nella partita.
// Responsabilità: Presentazione sezionata; nessuna logica di fetch.

import { BlurView } from 'expo-blur';
import React, { useCallback, useMemo } from 'react';
import { FlatList, Modal, Pressable, Text, View } from 'react-native';
import type { ListRenderItemInfo } from 'react-native';
import { Button } from 'react-native-paper';

import { t } from '@/core/i18n';
import { useAppTheme } from '@/core/theme';
import {
  PLAYER_GOALKEEPER_STAT_FIELDS,
  PLAYER_STAT_LABEL_FALLBACKS,
  PLAYER_STAT_LEGACY_KEYS_BY_CANONICAL,
  PLAYER_STAT_SECTIONS,
  PLAYER_STAT_SECTION_TITLE_FALLBACKS,
  shouldHidePlayerMatchStatKey,
  type PlayerStatFieldConfig,
  type PlayerStatFieldKey,
  type PlayerStatSectionKey,
} from '@/modules/player/common/playerStatsCatalog';
import { Image } from '@/shared/components/SafeImage';

import { mf } from '../i18n/register';

type StatValue = number | string | boolean | null | undefined;
type StatRecord = Record<string, StatValue>;
type StatItem = {
  config: PlayerStatFieldConfig;
  value: StatValue;
};
type StatSection = {
  key: PlayerStatSectionKey;
  items: StatItem[];
};

const ALL_SECTION_CONFIGS: Array<{ key: PlayerStatSectionKey; items: PlayerStatFieldConfig[] }> = [
  ...PLAYER_STAT_SECTIONS,
  { key: 'goalkeeper', items: PLAYER_GOALKEEPER_STAT_FIELDS },
];

function getStatValue(stats: StatRecord, key: PlayerStatFieldKey): StatValue {
  const direct = stats[key];
  if (direct !== undefined) return direct;

  const legacyKeys =
    (
      PLAYER_STAT_LEGACY_KEYS_BY_CANONICAL as Partial<Record<PlayerStatFieldKey, readonly string[]>>
    )[key] ?? [];
  for (const legacyKey of legacyKeys) {
    const legacyValue = stats[legacyKey];
    if (legacyValue !== undefined) return legacyValue;
  }

  return undefined;
}

function buildStatSections(stats?: StatRecord | null): StatSection[] {
  if (!stats) return [];

  return ALL_SECTION_CONFIGS.map((section) => ({
    key: section.key,
    items: section.items
      .map((config) => ({
        config,
        value: getStatValue(stats, config.key),
      }))
      .filter(({ config, value }) => {
        if (shouldHidePlayerMatchStatKey(config.key)) return false;
        return value !== null && value !== undefined;
      }),
  })).filter((section) => section.items.length > 0);
}

function getStatLabel(key: PlayerStatFieldKey) {
  const fallback = PLAYER_STAT_LABEL_FALLBACKS[key];
  return mf(`modal.stats.${key}`, t(`player.statistics.fields.${key}`, fallback));
}

function getSectionTitle(key: PlayerStatSectionKey) {
  return mf(`modal.sections.${key}`, PLAYER_STAT_SECTION_TITLE_FALLBACKS[key]);
}

function formatStatValue(config: PlayerStatFieldConfig, value: StatValue) {
  if (value === null || value === undefined) return '-';
  if (typeof value === 'boolean')
    return value ? mf('modal.boolean.yes', 'Sì') : mf('modal.boolean.no', 'No');
  if (typeof value !== 'number') return String(value);

  if (config.key === 'rating') return value.toFixed(1);
  if (config.format === 'integer') return Number(value.toFixed(0)).toLocaleString();
  if (config.format === 'percent') return `${value.toFixed(1)}%`;
  if (Number.isInteger(value)) return String(value);
  return value.toFixed(1);
}

export function PlayerStatsModal({
  visible,
  onClose,
  onOpenProfile,
  playerName,
  stats,
  playerImage,
}: {
  visible: boolean;
  onClose: () => void;
  onOpenProfile: () => void;
  playerName?: string;
  stats?: StatRecord | null;
  playerImage?: string | null;
}) {
  const theme = useAppTheme();
  const sections = useMemo(() => buildStatSections(stats), [stats]);
  const styles = useMemo(
    () =>
      ({
        actions: {
          flexDirection: 'row',
          justifyContent: 'center',
          marginTop: theme.spacing.sm,
        },
        backdrop: {
          alignItems: 'center',
          backgroundColor: 'rgba(0,0,0,0.3)',
          bottom: 0,
          justifyContent: 'center',
          left: 0,
          position: 'absolute',
          right: 0,
          top: 0,
        },
        blur: {
          bottom: 0,
          left: 0,
          position: 'absolute',
          right: 0,
          top: 0,
        },
        btnPrimary: {
          borderColor: theme.colors.success,
          borderRadius: theme.radius.md,
          borderWidth: 1,
        },
        btnContent: {
          paddingHorizontal: theme.spacing.xs,
          paddingVertical: theme.spacing.xs,
        },
        btnText: {
          color: theme.colors.success,
          fontFamily: theme.textVariants.label.fontFamily,
        },
        card: {
          backgroundColor: 'rgba(0, 0, 0, 0.72)',
          borderRadius: theme.radius.lg,
          margin: theme.spacing.sm,
          maxHeight: '78%',
          maxWidth: 380,
          padding: theme.spacing.md,
          width: '86%',
        },
        closeButton: {
          alignItems: 'center',
          height: theme.spacing['4xl'],
          justifyContent: 'center',
          position: 'absolute',
          right: -theme.spacing['2xl'],
          top: -theme.spacing['2xl'],
          width: theme.spacing['4xl'],
        },
        closeText: {
          color: theme.colors.white,
          fontFamily: theme.textVariants.label.fontFamily,
          fontSize: Math.max(theme.fontSizes.xl ?? theme.fontSizes.md * 2, theme.fontSizes.md * 2),
        },
        emptyText: {
          color: theme.colors.textMuted,
          fontSize: theme.fontSizes.sm,
          textAlign: 'center',
        },
        header: {
          alignItems: 'center',
          flexDirection: 'row',
          justifyContent: 'center',
          marginBottom: theme.spacing.lg,
          paddingRight: theme.spacing.lg,
        },
        headerImage: {
          borderRadius: theme.radius.pill,
          height: theme.spacing['3xl'],
          width: theme.spacing['3xl'],
        },
        headerImageWrap: {
          alignItems: 'center',
          backgroundColor: theme.colors.white,
          borderRadius: theme.radius.pill,
          height: theme.spacing['3xl'],
          justifyContent: 'center',
          marginRight: theme.spacing.sm,
          overflow: 'hidden',
          width: theme.spacing['3xl'],
        },
        scroll: {
          maxHeight: 430,
        },
        section: {
          marginBottom: theme.spacing.sm,
        },
        sectionTitle: {
          color: theme.colors.textMuted,
          fontFamily: theme.textVariants.label.fontFamily,
          fontSize: theme.fontSizes.xs,
          letterSpacing: 0.6,
          marginBottom: theme.spacing.xs,
          textTransform: 'uppercase',
        },
        statKey: {
          color: theme.colors.textMuted,
          flex: 1,
          fontSize: theme.fontSizes.sm,
          marginRight: theme.spacing.sm,
        },
        statRow: {
          alignItems: 'center',
          flexDirection: 'row',
          justifyContent: 'space-between',
          marginBottom: 6,
        },
        statVal: {
          color: theme.colors.textPrimary,
          fontFamily: theme.textVariants.label.fontFamily,
          fontSize: theme.fontSizes.sm,
        },
        title: {
          color: theme.colors.textPrimary,
          fontFamily: theme.textVariants.label.fontFamily,
          fontSize: theme.fontSizes.md,
          marginBottom: theme.spacing.xs,
        },
      }) as const,
    [theme],
  );
  const renderSection = useCallback(
    ({ item: section }: ListRenderItemInfo<StatSection>) => (
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>{getSectionTitle(section.key)}</Text>
        {section.items.map(({ config, value }) => (
          <View key={config.key} style={styles.statRow}>
            <Text style={styles.statKey}>{getStatLabel(config.key)}</Text>
            <Text style={styles.statVal}>{formatStatValue(config, value)}</Text>
          </View>
        ))}
      </View>
    ),
    [styles],
  );
  if (!visible) return null;

  return (
    <Modal animationType="fade" transparent visible>
      <Pressable
        onPress={onClose}
        style={styles.backdrop}
        accessibilityRole="button"
        testID="player-stats-modal-backdrop"
      >
        <BlurView intensity={25} tint="dark" style={styles.blur} />
        <Pressable style={styles.card} testID="player-stats-modal-card" onPress={() => undefined}>
          <View>
            <View style={styles.header}>
              {playerImage ? (
                <View style={styles.headerImageWrap}>
                  <Image source={{ uri: playerImage }} style={styles.headerImage} />
                </View>
              ) : null}
              <Text style={styles.title}>{playerName ?? ''}</Text>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={mf('modal.close', 'Chiudi')}
              onPress={onClose}
              style={styles.closeButton}
            >
              <Text style={styles.closeText}>×</Text>
            </Pressable>
            {sections.length > 0 ? (
              <FlatList
                data={sections}
                keyExtractor={(section) => section.key}
                renderItem={renderSection}
                style={styles.scroll}
                showsVerticalScrollIndicator={false}
              />
            ) : (
              <Text style={styles.emptyText}>
                {mf('modal.emptyStats', 'Nessuna statistica disponibile')}
              </Text>
            )}
            <View style={styles.actions}>
              <Button
                mode="outlined"
                onPress={() => {
                  onClose();
                  onOpenProfile();
                }}
                style={styles.btnPrimary}
                contentStyle={styles.btnContent}
                labelStyle={styles.btnText}
                textColor={theme.colors.success}
              >
                {mf('modal.openProfile', 'Apri profilo')}
              </Button>
            </View>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}
