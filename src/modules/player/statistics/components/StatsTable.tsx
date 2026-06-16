// File: src/modules/player/statistics/components/StatsTable.tsx
// Descrizione: Tabella delle statistiche del giocatore (avg/per90) con sezioni collassabili.
// Responsabilità: Visualizzare le metriche in elenco, formattare numeri/percentuali, evidenziare top.
// Utilizzo: Usato dallo screen PlayerStatisticsTabScreen; supporta campo aggiuntivo per portieri.

import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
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

type FieldKey = keyof typeof FIELD_LABEL_FALLBACKS;

type FieldConf = {
  key: keyof PlayerStatsRow;
  labelKey: string;
  fallbackLabel: string;
  fmt: (v: number | null | undefined) => string;
};

type SectionConf = {
  key: SectionKey;
  titleKey: string;
  fallbackTitle: string;
  items: FieldConf[];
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
    const fmt =
      config.format === 'percent'
        ? formatPercent
        : config.format === 'integer'
          ? formatInteger
          : formatNumber;
    return {
      key: `${config.key}${suffix}` as keyof PlayerStatsRow,
      labelKey: `fields.${config.key}`,
      fallbackLabel: FIELD_LABEL_FALLBACKS[config.key as FieldKey],
      fmt,
    };
  };

  const sections: SectionConf[] = SECTION_CONFIG.map((section) => ({
    key: section.key,
    titleKey: `sections.${section.key}`,
    fallbackTitle: SECTION_TITLE_FALLBACKS[section.key],
    items: section.items.map(field),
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
}: {
  row: PlayerStatsRow;
  suffix: Suffix;
  isGoalkeeper: boolean;
  highlightedKeys?: Set<keyof PlayerStatsRow> | null;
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

  const styles = useMemo<{
    card: ViewStyle;
    hint: TextStyle;
    label: TextStyle;
    row: ViewStyle;
    sectionHeader: ViewStyle;
    sectionTitle: TextStyle;
    sectionToggle: TextStyle;
    value: TextStyle;
    valueHighlight: TextStyle;
  }>(
    () => ({
      card: {
        backgroundColor: theme.colors.transparent,
        borderColor: theme.colors.border,
        borderRadius: theme.borderRadii.md,
        borderWidth: StyleSheet.hairlineWidth,
        paddingBottom: theme.spacing.sm,
      },
      hint: {
        color: theme.colors.textSecondary,
        fontStyle: 'italic',
        paddingHorizontal: theme.spacing.lg,
        paddingTop: theme.spacing.lg,
      },
      label: { color: theme.colors.textPrimary, flex: 1, marginRight: theme.spacing.sm },
      row: {
        alignItems: 'center',
        borderBottomColor: theme.colors.border,
        borderBottomWidth: StyleSheet.hairlineWidth,
        flexDirection: 'row',
        justifyContent: 'space-between',
        paddingHorizontal: theme.spacing.lg,
        paddingVertical: theme.spacing.md,
      },
      sectionHeader: {
        alignItems: 'center',
        flexDirection: 'row',
        justifyContent: 'space-between',
        paddingHorizontal: theme.spacing.lg,
        paddingTop: theme.spacing.md,
      },
      sectionTitle: {
        color: theme.colors.textSecondary,
        fontFamily: theme.fonts.semibold,
        fontSize: theme.fontSizes.sm,
        letterSpacing: 0.6,
        textTransform: 'uppercase',
      },
      sectionToggle: {
        color: theme.colors.textSecondary,
        fontFamily: theme.fonts.semibold,
        fontSize: theme.fontSizes.lg,
      },
      value: {
        color: theme.colors.textPrimary,
        fontFamily: theme.fonts.semibold,
        fontSize: theme.fontSizes.md,
        minWidth: 64,
        textAlign: 'right',
      },
      valueHighlight: { color: theme.colors.success },
    }),
    [theme],
  );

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

  return (
    <View style={styles.card}>
      {showFallbackHint ? (
        <Text style={styles.hint}>
          {`ℹ️ ${ps('fallback.per90ToAvg', 'Dati per90 non disponibili: mostrando media')}`}
        </Text>
      ) : null}
      {sections.map((section) => {
        const isOpen = openSections[section.key] ?? true;
        return (
          <View key={section.key}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={ps(section.titleKey, section.fallbackTitle)}
              onPress={() =>
                setOpenSections((prev) => ({
                  ...prev,
                  [section.key]: !(prev[section.key] ?? true),
                }))
              }
              style={styles.sectionHeader}
            >
              <Text style={styles.sectionTitle}>{ps(section.titleKey, section.fallbackTitle)}</Text>
              <Text style={styles.sectionToggle}>{isOpen ? '−' : '+'}</Text>
            </Pressable>
            {isOpen
              ? section.items.map((item) => {
                  const isHighlighted = highlightedKeys?.has(item.key) ?? false;
                  return (
                    <View key={String(item.key)} style={styles.row}>
                      <Text style={styles.label}>{ps(item.labelKey, item.fallbackLabel)}</Text>
                      <Text style={[styles.value, isHighlighted ? styles.valueHighlight : null]}>
                        {item.fmt(row[item.key] as number | null | undefined)}
                      </Text>
                    </View>
                  );
                })
              : null}
          </View>
        );
      })}
    </View>
  );
}
