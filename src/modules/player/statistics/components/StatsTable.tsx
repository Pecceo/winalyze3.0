// File: src/modules/player/statistics/components/StatsTable.tsx
// Descrizione: Tabella scorrevole delle statistiche del giocatore (avg/per90) con fallback e i18n.
// Responsabilità: Visualizzare le metriche in lista virtualizzata, formattare numeri e percentuali.
// Utilizzo: Usato dallo screen PlayerStatisticsTabScreen; supporta campo aggiuntivo per portieri.

import React, { useMemo } from 'react';
import { View, Text, StyleSheet } from 'react-native';

import { VirtualList } from '@/src/shared/list/VirtualList';

import { colors, spacing, shadow, sizes, radii, fontSizes } from '../constants/ui';
import { ps } from '../i18n/register';
import type { PlayerStatsRow, Suffix } from '../types';

const FIELD_LABEL_FALLBACKS = {
  shots_total: 'Tiri Totali',
  shots_on_target: 'Tiri in Porta',
  shots_off_target: 'Tiri fuori',
  key_passes: 'Passaggi chiave',
  accurate_passes: 'Passaggi riusciti',
  accurate_passes_percentage: 'Precisione passaggi',
  passes: 'Passaggi',
  passes_in_final_third: 'Passaggi terzo finale',
  dribble_attemps: 'Dribbling tentati',
  successful_dribbles: 'Dribbling riusciti',
  dribbled_past: 'Dribbling subiti',
  interceptions: 'Intercetti',
  tackles: 'Contrasti',
  tackles_won: 'Contrasti vinti',
  tackles_won_percentage: 'Contrasti vinti %',
  total_duels: 'Duelli totali',
  duels_won: 'Duelli vinti',
  duels_lost: 'Duelli persi',
  areals_won: 'Duelli aerei vinti',
  areals_lost: 'Duelli aerei persi',
  areals_won_percentage: 'Duelli aerei vinti %',
  fouls: 'Falli',
  fouls_drawn: 'Falli subiti',
  long_balls: 'Lanci lunghi',
  long_balls_won: 'Lanci lunghi riusciti',
  long_balls_percentage: 'Lanci lunghi %',
  backward_passes: 'Retropassaggi',
  possession_lost: 'Palle perse',
  ball_recovery: 'Palle recuperate',
  saves: 'Parate',
} as const;

const SECTION_TITLE_FALLBACKS = {
  offensive: 'Offensiva',
  passing: 'Passaggi',
  duels: 'Duelli',
  defense: 'Difesa',
  goalkeeper: 'Portiere',
} as const;

type FieldKey = keyof typeof FIELD_LABEL_FALLBACKS;

function formatNumber(val: number | null | undefined, digits = 2) {
  if (val === null || val === undefined) return '0.00';
  // Usa locale per separatore migliaia, fissando i decimali
  const fixed = Number(val.toFixed(digits));
  return fixed.toLocaleString(undefined, {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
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

function getValueStyle(key: keyof PlayerStatsRow, v: number | null | undefined) {
  // Evidenziazione soft: solo per percentuali note (accurate_passes_percentage, tackles_won_percentage, areals_won_percentage, long_balls_percentage)
  const percentKeys = [
    'accurate_passes_percentage_avg',
    'accurate_passes_percentage_per90',
    'tackles_won_percentage_avg',
    'tackles_won_percentage_per90',
    'areals_won_percentage_avg',
    'areals_won_percentage_per90',
    'long_balls_percentage_avg',
    'long_balls_percentage_per90',
  ] as Array<keyof PlayerStatsRow>;
  if (!percentKeys.includes(key)) return styles.value;
  const num = typeof v === 'number' ? v : 0;
  if (num >= 70) return [styles.value, styles.valueGood];
  if (num <= 40) return [styles.value, styles.valueBad];
  return styles.value;
}

type FieldConf = {
  key: keyof PlayerStatsRow;
  labelKey: string;
  fallbackLabel: string;
  fmt: (v: number | null | undefined) => string;
};

type SectionConf = {
  titleKey: string;
  fallbackTitle: string;
  items: FieldConf[];
};

function buildSections(suffix: Suffix, isGoalkeeper: boolean): SectionConf[] {
  const s = suffix;
  const field = (baseKey: FieldKey, fmt: FieldConf['fmt']): FieldConf => ({
    key: `${baseKey}${s}` as keyof PlayerStatsRow,
    labelKey: `fields.${baseKey}`,
    fallbackLabel: FIELD_LABEL_FALLBACKS[baseKey],
    fmt,
  });
  const section = (
    key: keyof typeof SECTION_TITLE_FALLBACKS,
    items: FieldConf[],
  ): SectionConf => ({
    titleKey: `sections.${key}`,
    fallbackTitle: SECTION_TITLE_FALLBACKS[key],
    items,
  });

  const offensive: FieldConf[] = [
    field('shots_total', formatNumber),
    field('shots_on_target', formatNumber),
    field('shots_off_target', formatNumber),
    field('key_passes', formatNumber),
    field('accurate_passes', formatNumber),
    field('accurate_passes_percentage', formatPercent),
    field('passes', formatNumber),
    field('passes_in_final_third', formatNumber),
    field('dribble_attemps', formatNumber),
    field('successful_dribbles', formatNumber),
    field('dribbled_past', formatNumber),
    field('interceptions', formatNumber),
    field('tackles', formatNumber),
    field('tackles_won', formatNumber),
    field('tackles_won_percentage', formatPercent),
    field('total_duels', formatNumber),
    field('duels_won', formatNumber),
    field('duels_lost', formatNumber),
    field('areals_won', formatNumber),
    field('areals_lost', formatNumber),
    field('areals_won_percentage', formatPercent),
    field('fouls', formatNumber),
    field('fouls_drawn', formatNumber),
    field('long_balls', formatNumber),
    field('long_balls_won', formatNumber),
    field('long_balls_percentage', formatPercent),
    field('backward_passes', formatNumber),
    field('possession_lost', formatNumber),
    field('ball_recovery', formatNumber),
  ];

  const passing: FieldConf[] = [
    field('accurate_passes', formatNumber),
    field('accurate_passes_percentage', formatPercent),
    field('passes', formatNumber),
    field('passes_in_final_third', formatNumber),
    field('long_balls', formatNumber),
    field('long_balls_won', formatNumber),
    field('long_balls_percentage', formatPercent),
    field('backward_passes', formatNumber),
  ];

  const duels: FieldConf[] = [
    field('total_duels', formatNumber),
    field('duels_won', formatNumber),
    field('duels_lost', formatNumber),
    field('areals_won', formatNumber),
    field('areals_lost', formatNumber),
    field('areals_won_percentage', formatPercent),
  ];

  const defense: FieldConf[] = [
    field('interceptions', formatNumber),
    field('tackles', formatNumber),
    field('tackles_won', formatNumber),
    field('tackles_won_percentage', formatPercent),
    field('fouls', formatNumber),
    field('fouls_drawn', formatNumber),
    field('possession_lost', formatNumber),
    field('ball_recovery', formatNumber),
  ];

  const sections: SectionConf[] = [
    section('offensive', offensive),
    section('passing', passing),
    section('duels', duels),
    section('defense', defense),
  ];

  if (isGoalkeeper) {
    sections.push({
      titleKey: 'sections.goalkeeper',
      fallbackTitle: SECTION_TITLE_FALLBACKS.goalkeeper,
      items: [
        field('saves', formatNumber),
      ],
    });
  }

  return sections;
}

export function StatsTable({
  row,
  suffix,
  isGoalkeeper,
}: {
  row: PlayerStatsRow;
  suffix: Suffix;
  isGoalkeeper: boolean;
}) {
  const sections = useMemo(() => buildSections(suffix, isGoalkeeper), [suffix, isGoalkeeper]);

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
    <View style={[styles.card, shadow.card]}>
      {showFallbackHint ? (
        <Text style={styles.hint}>
          {`ℹ️ ${ps('fallback.per90ToAvg', 'Dati per90 non disponibili: mostrando media')}`}
        </Text>
      ) : null}
      {sections.map((section, si) => (
        <View key={`sec-${si}`}>
          <Text style={styles.sectionTitle}>
            {ps(section.titleKey, section.fallbackTitle)}
          </Text>
          <VirtualList
            data={section.items}
            estimatedItemSize={sizes.rowEstimatedHeight}
            keyExtractor={(f, idx) => `${si}-${String(f.key)}-${idx}`}
            getItemLayout={(_data: unknown, index: number) => ({
              length: sizes.rowEstimatedHeight,
              offset: sizes.rowEstimatedHeight * index,
              index,
            })}
            renderItem={({ item, index }) => (
              <View style={[styles.row, index < section.items.length - 1 && styles.separator]}>
                <Text style={styles.label}>
                  {ps(item.labelKey, item.fallbackLabel)}
                </Text>
                <Text style={getValueStyle(item.key, row[item.key] as number | null | undefined)}>
                  {item.fmt(row[item.key] as number | null | undefined)}
                </Text>
              </View>
            )}
            initialNumToRender={section.items.length}
          />
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    borderColor: colors.border,
    borderRadius: radii.md,
    borderWidth: 1,
    maxHeight: sizes.statsCardMaxHeight,
  },
  hint: {
    color: colors.text,
    fontStyle: 'italic',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
  },
  label: { color: colors.text, flex: 1, fontWeight: '500' },
  row: {
    alignItems: 'center',
    borderBottomColor: colors.border,
    borderBottomWidth: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.lg,
  },
  sectionTitle: {
    color: colors.muted,
    fontWeight: '700',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
  },
  separator: { borderBottomColor: colors.border, borderBottomWidth: 1 },
  value: {
    color: colors.text,
    fontSize: fontSizes.lg,
    fontWeight: '600',
    minWidth: sizes.statsValueMinWidth,
    textAlign: 'right',
  },
  valueBad: { color: colors.dim },
  valueGood: { color: colors.accent },
});
