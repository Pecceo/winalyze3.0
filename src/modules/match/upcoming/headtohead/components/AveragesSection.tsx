// File: src/modules/match/upcoming/headtohead/components/AveragesSection.tsx
// Descrizione: Griglia delle medie a confronto con la baseline.
// Responsabilità: Renderizzare righe etichetta/valore/baseline già calcolate. Nessuna logica.
// Utilizzo: Renderizzata da entrambe le views con righe diverse per famiglia.

import React, { useMemo } from 'react';
import { Text, View } from 'react-native';

import { useAppTheme } from '@/core/theme';

import { mh } from '../i18n/register';

export type AverageRow = {
  id: string;
  label: string;
  /** Valore negli scontri diretti, già formattato. */
  value: string;
  /** Valore di riferimento dalla forma recente, già formattato. Null se non calcolabile. */
  baseline: string | null;
};

export type AveragesSectionProps = {
  rows: AverageRow[];
  /** Avviso sul campione, mostrato quando le sfide sono poche. Null per ometterlo. */
  sampleNote?: string | null;
};

export function AveragesSection({ rows, sampleNote = null }: AveragesSectionProps) {
  const theme = useAppTheme();

  const styles = useMemo(
    () =>
      ({
        root: { marginBottom: theme.spacing.lg },
        title: { color: theme.colors.textPrimary, marginBottom: theme.spacing.sm },
        row: {
          alignItems: 'center',
          borderBottomColor: theme.colors.border,
          borderBottomWidth: 1,
          flexDirection: 'row',
          justifyContent: 'space-between',
          paddingVertical: theme.spacing.sm,
        },
        label: { color: theme.colors.textSecondary, flex: 1 },
        value: { color: theme.colors.textPrimary },
        baseline: { color: theme.colors.textMuted, marginLeft: theme.spacing.sm },
        note: { color: theme.colors.textMuted, marginTop: theme.spacing.sm },
      }) as const,
    [theme],
  );

  if (rows.length === 0) return null;

  return (
    <View style={styles.root} testID="headtohead.averages">
      <Text style={styles.title}>{mh('averages.title', 'Medie a confronto')}</Text>
      {rows.map((row) => (
        <View key={row.id} style={styles.row} testID={`headtohead.average.${row.id}`}>
          <Text style={styles.label}>{row.label}</Text>
          <Text style={styles.value}>{row.value}</Text>
          {row.baseline !== null ? <Text style={styles.baseline}>{row.baseline}</Text> : null}
        </View>
      ))}
      {sampleNote !== null ? (
        <Text style={styles.note} testID="headtohead.averages.sampleNote">
          {sampleNote}
        </Text>
      ) : null}
    </View>
  );
}
