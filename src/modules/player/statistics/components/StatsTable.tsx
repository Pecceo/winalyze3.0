// File: src/modules/player/statistics/components/StatsTable.tsx
// Descrizione: Tabella statistiche del giocatore a sezioni-card collassabili, con badge #rank (Top 20) e barre per le percentuali.
// Responsabilità: Visualizzare le metriche per sezione, formattare numeri/percentuali, evidenziare le metriche elite.
// Utilizzo: Usato dallo screen PlayerStatisticsTabScreen; supporta campo aggiuntivo per portieri.

import {
  ChevronDown,
  ChevronUp,
  Flag,
  Hand,
  Send,
  Shield,
  Star,
  Swords,
  Target,
} from 'lucide-react-native';
import React, { useEffect, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import type { TextStyle, ViewStyle } from 'react-native';

import { Text, useAppTheme } from '@/core/theme';

import {
  FIELD_LABEL_FALLBACKS,
  GOALKEEPER_FIELDS,
  SECTION_CONFIG,
  SECTION_TITLE_FALLBACKS,
  type FieldConfig,
  type SectionKey,
} from '../constants/statsConfig';
import { ps } from '../i18n/register';
import type { PlayerStatsRow, Suffix } from '../types';
import { withAlpha } from '../utils/color';

import { StatsCard } from './StatsCard';

type IconComponent = React.ComponentType<{ color?: string; size?: number; strokeWidth?: number }>;
type FieldKey = keyof typeof FIELD_LABEL_FALLBACKS;

type FieldConf = {
  key: keyof PlayerStatsRow;
  labelKey: string;
  fallbackLabel: string;
  fmt: (v: number | null | undefined) => string;
  isPercent: boolean;
};

type SectionConf = {
  key: SectionKey;
  titleKey: string;
  fallbackTitle: string;
  items: FieldConf[];
};

const SECTION_ICONS: Record<SectionKey, IconComponent> = {
  performance: Star,
  offensive: Target,
  passing: Send,
  duels: Swords,
  defense: Shield,
  discipline: Flag,
  goalkeeper: Hand,
};

function formatNumber(val: number | null | undefined, digits = 2) {
  if (val === null || val === undefined) return '0.00';
  const fixed = Number(val.toFixed(digits));
  return fixed.toLocaleString(undefined, {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
}

function formatInteger(val: number | null | undefined) {
  if (val === null || val === undefined) return '0';
  const fixed = Number(val.toFixed(0));
  return fixed.toLocaleString(undefined, {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  });
}

function formatPercent(val: number | null | undefined, digits = 1) {
  if (val === null || val === undefined) return '0.0%';
  const fixed = Number(val.toFixed(digits));
  return `${fixed.toLocaleString(undefined, {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  })}%`;
}

function buildSections(suffix: Suffix, isGoalkeeper: boolean): SectionConf[] {
  const field = (config: FieldConfig): FieldConf => {
    const isPercent = config.format === 'percent';
    const fmt = isPercent
      ? formatPercent
      : config.format === 'integer'
        ? formatInteger
        : formatNumber;
    return {
      key: `${config.key}${suffix}` as keyof PlayerStatsRow,
      labelKey: `fields.${config.key}`,
      fallbackLabel: FIELD_LABEL_FALLBACKS[config.key as FieldKey],
      fmt,
      isPercent,
    };
  };

  const sections: SectionConf[] = SECTION_CONFIG.map((section) => ({
    key: section.key,
    titleKey: `sections.${section.key}`,
    fallbackTitle: SECTION_TITLE_FALLBACKS[section.key],
    items: section.items.filter((item) => isGoalkeeper || !item.goalkeeperOnly).map(field),
  }));

  if (isGoalkeeper) {
    sections.push({
      key: 'goalkeeper',
      titleKey: 'sections.goalkeeper',
      fallbackTitle: SECTION_TITLE_FALLBACKS.goalkeeper,
      items: GOALKEEPER_FIELDS.map(field),
    });
  }

  return sections;
}

export function StatsTable({
  row,
  suffix,
  isGoalkeeper,
  highlightedKeys,
  highlightRanks,
}: {
  row: PlayerStatsRow;
  suffix: Suffix;
  isGoalkeeper: boolean;
  highlightedKeys?: Set<keyof PlayerStatsRow> | null;
  highlightRanks?: Map<keyof PlayerStatsRow, number> | null;
}) {
  const theme = useAppTheme();
  const sections = useMemo(() => buildSections(suffix, isGoalkeeper), [suffix, isGoalkeeper]);

  const [openSections, setOpenSections] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    sections.forEach((section) => {
      initial[section.key] = false;
    });
    return initial;
  });

  useEffect(() => {
    setOpenSections((prev) => {
      const next = { ...prev };
      sections.forEach((section) => {
        if (next[section.key] === undefined) next[section.key] = false;
      });
      return next;
    });
  }, [sections]);

  const styles = useMemo(() => createStyles(theme), [theme]);

  const showFallbackHint = useMemo(() => {
    if (suffix !== '_per90') return false;
    const samplePer90 = row.shots_total_per90;
    const sampleAvg = row.shots_total_avg;
    return (
      (samplePer90 === null || samplePer90 === undefined) &&
      sampleAvg !== null &&
      sampleAvg !== undefined
    );
  }, [row, suffix]);

  const toggle = (key: SectionKey) =>
    setOpenSections((prev) => ({ ...prev, [key]: !(prev[key] ?? true) }));

  const hasRanks = (highlightRanks?.size ?? 0) > 0;

  return (
    <View>
      {showFallbackHint ? (
        <Text style={styles.hint}>
          {`ℹ️ ${ps('fallback.per90ToAvg', 'Dati per90 non disponibili: mostrando media')}`}
        </Text>
      ) : null}

      {sections.map((section) => {
        const isOpen = openSections[section.key] ?? true;
        const title = ps(section.titleKey, section.fallbackTitle);
        const eliteCount = section.items.reduce(
          (acc, item) => acc + (highlightedKeys?.has(item.key) ? 1 : 0),
          0,
        );
        const Chevron = isOpen ? ChevronUp : ChevronDown;
        return (
          <StatsCard
            key={section.key}
            icon={SECTION_ICONS[section.key]}
            title={title}
            headerAccessibilityLabel={title}
            onHeaderPress={() => toggle(section.key)}
            contentStyle={styles.content}
            action={
              <View style={styles.headerRight}>
                {eliteCount > 0 ? (
                  <View style={styles.topChip}>
                    <Text style={styles.topChipText}>
                      {ps('elite.sectionCount', '{{count}} Top 20', { count: eliteCount })}
                    </Text>
                  </View>
                ) : null}
                <Chevron color={theme.colors.textSecondary} size={18} />
              </View>
            }
          >
            {isOpen
              ? section.items.map((item) => {
                  const raw = row[item.key] as number | null | undefined;
                  const isElite = highlightedKeys?.has(item.key) ?? false;
                  const rank = highlightRanks?.get(item.key);
                  const fill = Math.max(0, Math.min(100, typeof raw === 'number' ? raw : 0));
                  return (
                    <View key={String(item.key)} style={styles.row}>
                      <View style={styles.rowTop}>
                        <Text style={styles.label}>{ps(item.labelKey, item.fallbackLabel)}</Text>
                        <View style={styles.valueGroup}>
                          {rank ? (
                            <View style={styles.badge}>
                              <Text style={styles.badgeText}>{`#${rank}`}</Text>
                            </View>
                          ) : null}
                          <Text style={[styles.value, isElite ? styles.valueHighlight : null]}>
                            {item.fmt(raw)}
                          </Text>
                        </View>
                      </View>
                      {item.isPercent ? (
                        <View style={styles.barTrack}>
                          <View
                            style={[
                              styles.barFill,
                              {
                                width: `${fill}%`,
                                backgroundColor: isElite ? theme.colors.success : theme.colors.info,
                              },
                            ]}
                          />
                        </View>
                      ) : null}
                    </View>
                  );
                })
              : null}
          </StatsCard>
        );
      })}

      {hasRanks ? (
        <View style={styles.legend}>
          <View style={styles.badge}>
            <Text style={styles.badgeText}>#N</Text>
          </View>
          <Text style={styles.legendText}>
            {ps('elite.legend', '#N = posizione nella Top 20 del campionato')}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

function createStyles(theme: ReturnType<typeof useAppTheme>): {
  badge: ViewStyle;
  badgeText: TextStyle;
  barFill: ViewStyle;
  barTrack: ViewStyle;
  content: ViewStyle;
  headerRight: ViewStyle;
  hint: TextStyle;
  label: TextStyle;
  legend: ViewStyle;
  legendText: TextStyle;
  row: ViewStyle;
  rowTop: ViewStyle;
  topChip: ViewStyle;
  topChipText: TextStyle;
  value: TextStyle;
  valueGroup: ViewStyle;
  valueHighlight: TextStyle;
} {
  return {
    badge: {
      backgroundColor: withAlpha(theme.colors.accent, 0.16),
      borderColor: withAlpha(theme.colors.accent, 0.4),
      borderRadius: theme.radius.pill,
      borderWidth: StyleSheet.hairlineWidth,
      paddingHorizontal: theme.spacing.sm,
      paddingVertical: 1,
    },
    badgeText: {
      color: theme.colors.accent,
      fontFamily: theme.fonts.bold,
      fontSize: theme.fontSizes.xs,
    },
    barFill: { borderRadius: theme.radius.pill, height: '100%' },
    barTrack: {
      backgroundColor: theme.colors.surfaceAlt,
      borderRadius: theme.radius.pill,
      height: 6,
      marginTop: theme.spacing.sm,
      overflow: 'hidden',
    },
    content: { marginTop: theme.spacing.sm },
    headerRight: { alignItems: 'center', flexDirection: 'row', gap: theme.spacing.sm },
    hint: {
      color: theme.colors.textSecondary,
      fontStyle: 'italic',
      marginBottom: theme.spacing.md,
    },
    label: { color: theme.colors.textPrimary, flex: 1, marginRight: theme.spacing.sm },
    legend: {
      alignItems: 'center',
      flexDirection: 'row',
      gap: theme.spacing.sm,
      justifyContent: 'center',
      marginBottom: theme.spacing.lg,
      marginTop: theme.spacing.xs,
    },
    legendText: { color: theme.colors.textMuted, fontSize: theme.fontSizes.xs },
    row: {
      borderTopColor: theme.colors.border,
      borderTopWidth: StyleSheet.hairlineWidth,
      paddingVertical: theme.spacing.md,
    },
    rowTop: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between' },
    topChip: {
      backgroundColor: withAlpha(theme.colors.accent, 0.16),
      borderRadius: theme.radius.pill,
      paddingHorizontal: theme.spacing.sm,
      paddingVertical: 2,
    },
    topChipText: {
      color: theme.colors.accent,
      fontFamily: theme.fonts.semibold,
      fontSize: theme.fontSizes.xs,
    },
    value: {
      color: theme.colors.textPrimary,
      fontFamily: theme.fonts.semibold,
      fontSize: theme.fontSizes.md,
      fontVariant: ['tabular-nums'],
      minWidth: 56,
      textAlign: 'right',
    },
    valueGroup: { alignItems: 'center', flexDirection: 'row', gap: theme.spacing.sm },
    valueHighlight: { color: theme.colors.success },
  };
}
