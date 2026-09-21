// File: src/modules/match/upcoming/headtohead/components/AveragesSection.tsx
// Descrizione: Tabella delle medie con il riferimento e lo scarto.
// Responsabilità: Nominare le colonne e mostrare la distanza fra le due medie. Nessuna logica.
// Utilizzo: Renderizzata da entrambe le views con righe diverse per famiglia.

import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { useAppTheme } from '@/core/theme';

import { mh } from '../i18n/register';

import { MetricIcon } from './ConstantIcon';
import { DeltaBar } from './DeltaBar';

export type AverageRow = {
  id: string;
  label: string;
  /** Media negli scontri diretti, già formattata. */
  value: string;
  /** Media di riferimento dalla forma recente, già formattata. Null se non calcolabile. */
  baseline: string | null;
  /** Scarto già formattato nell'unità della metrica, col segno. Null se la baseline manca. */
  delta: string | null;
  /** Scarto grezzo, per dimensionare la barra. Null se la baseline manca. */
  deltaValue: number | null;
};

export type AveragesSectionProps = {
  rows: AverageRow[];
  /** Avviso sul campione, mostrato quando le sfide sono poche. Null per ometterlo. */
  sampleNote?: string | null;
};

const ICON_SIZE = 17;
const VALUE_WIDTH = 52;
const DELTA_WIDTH = 74;
const BAR_WIDTH = 34;

export function AveragesSection({ rows, sampleNote = null }: AveragesSectionProps) {
  const theme = useAppTheme();

  const styles = StyleSheet.create({
    barWrap: { width: BAR_WIDTH },
    baseline: {
      color: theme.colors.textMuted,
      fontSize: theme.fontSizes.xs,
      textAlign: 'right',
      width: VALUE_WIDTH,
    },
    delta: { fontSize: theme.fontSizes.xs, textAlign: 'right', width: 34 },
    deltaCell: {
      alignItems: 'center',
      flexDirection: 'row',
      gap: theme.spacing.xs,
      justifyContent: 'flex-end',
      width: DELTA_WIDTH,
    },
    headCell: {
      color: theme.colors.textMuted,
      fontSize: Math.max(9, theme.fontSizes.xs - 2),
      textAlign: 'right',
      width: VALUE_WIDTH,
    },
    headCellDelta: {
      color: theme.colors.textMuted,
      fontSize: Math.max(9, theme.fontSizes.xs - 2),
      textAlign: 'right',
      width: DELTA_WIDTH,
    },
    headRow: {
      alignItems: 'center',
      borderBottomColor: theme.colors.border,
      borderBottomWidth: 1,
      flexDirection: 'row',
      gap: theme.spacing.sm,
      paddingVertical: theme.spacing.sm,
    },
    headSpacer: { flex: 1 },
    label: { color: theme.colors.textSecondary, flex: 1, fontSize: theme.fontSizes.xs },
    note: {
      color: theme.colors.textMuted,
      fontSize: theme.fontSizes.xs,
      marginTop: theme.spacing.sm,
    },
    root: { marginBottom: theme.spacing.lg },
    row: {
      alignItems: 'center',
      borderBottomColor: theme.colors.border,
      flexDirection: 'row',
      gap: theme.spacing.sm,
      paddingVertical: theme.spacing.sm,
    },
    rowDivider: { borderBottomWidth: 1 },
    table: {
      backgroundColor: theme.colors.transparent,
      borderColor: theme.colors.border,
      borderRadius: theme.radius.md,
      borderWidth: 1,
      paddingHorizontal: theme.spacing.md,
    },
    title: {
      color: theme.colors.textPrimary,
      fontFamily: theme.fonts.semibold,
      marginBottom: theme.spacing.sm,
    },
    value: {
      color: theme.colors.textPrimary,
      fontSize: theme.fontSizes.sm,
      textAlign: 'right',
      width: VALUE_WIDTH,
    },
  });

  if (rows.length === 0) return null;

  // Fondo scala relativo: le metriche hanno unità diverse (gol, corner, percentuali)
  // e non esiste un massimo assoluto sensato. Lo scarto più grande riempie la semibarra.
  const scale = Math.max(
    ...rows.map((row) => (row.deltaValue === null ? 0 : Math.abs(row.deltaValue))),
    0,
  );

  return (
    <View style={styles.root} testID="headtohead.averages">
      <Text style={styles.title}>{mh('averages.title', 'Medie a confronto')}</Text>

      <View style={styles.table} testID="headtohead.averages.table">
        <View style={styles.headRow} testID="headtohead.averages.header">
          <View style={styles.headSpacer} />
          <Text style={styles.headCell}>{mh('averages.colValue', 'in questa sfida')}</Text>
          <Text style={styles.headCell}>{mh('averages.colBaseline', 'di solito')}</Text>
          <Text style={styles.headCellDelta}>{mh('averages.colDelta', 'differenza')}</Text>
        </View>

        {rows.map((row, index) => (
          <View
            key={row.id}
            style={[styles.row, index < rows.length - 1 ? styles.rowDivider : null]}
            testID={`headtohead.average.${row.id}`}
            accessibilityLabel={[row.label, row.value, row.baseline, row.delta]
              .filter((part): part is string => part !== null)
              .join(' ')}
          >
            <MetricIcon metricId={row.id} size={ICON_SIZE} />
            <Text style={styles.label} numberOfLines={1}>
              {row.label}
            </Text>
            <Text style={styles.value}>{row.value}</Text>
            <Text style={styles.baseline}>{row.baseline ?? ''}</Text>
            <View style={styles.deltaCell}>
              {row.deltaValue === null || row.delta === null ? (
                <Text style={[styles.delta, { color: theme.colors.textMuted }]}>—</Text>
              ) : (
                <>
                  <View style={styles.barWrap}>
                    <DeltaBar
                      delta={row.deltaValue}
                      scale={scale}
                      testID={`headtohead.average.delta.${row.id}`}
                    />
                  </View>
                  <Text
                    style={[
                      styles.delta,
                      {
                        color: row.deltaValue >= 0 ? theme.colors.accent : theme.colors.danger,
                      },
                    ]}
                  >
                    {row.delta}
                  </Text>
                </>
              )}
            </View>
          </View>
        ))}
      </View>

      {sampleNote !== null ? (
        <Text style={styles.note} testID="headtohead.averages.sampleNote">
          {sampleNote}
        </Text>
      ) : null}
    </View>
  );
}
