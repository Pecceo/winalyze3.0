// File: src/modules/team/statistics/components/StatsTable.tsx
// Descrizione: Tabella valori medi statistici per squadra (presentazionale).
// Responsabilità: Mostrare etichette localizzate e valori formattati.
// Utilizzo: Composta nello screen TeamStatisticsTabScreen.

// Import librerie di base
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

// Import componenti/moduli interni
import { UI } from '../constants/ui';
import { ts } from '../i18n/register';
import type { TeamStatsRow } from '../services/schemas';

export function StatsTable({ stats }: { stats: TeamStatsRow | null }) {
  if (!stats) {
    return (
      <View style={styles.emptyWrap}>
        <Text style={styles.emptyText}>{ts('empty', 'Nessuna statistica')}</Text>
      </View>
    );
  }

  const rows: Array<{
    key: keyof TeamStatsRow | 'avg_possession_pct';
    label: string;
    value: number | null | undefined;
    group: 'Generale' | 'Tiri' | 'Falli' | 'Cartellini' | 'Difesa';
  }> = [
    {
      label: ts('labels.possession', 'Possesso medio'),
      value: stats.avg_possession,
      key: 'avg_possession_pct',
      group: 'Generale',
    },
    {
      label: ts('labels.shotsFor', 'Tiri a favore'),
      value: stats.avg_shots_for,
      key: 'avg_shots_for',
      group: 'Tiri',
    },
    {
      label: ts('labels.shotsAgainst', 'Tiri subiti'),
      value: stats.avg_shots_against,
      key: 'avg_shots_against',
      group: 'Tiri',
    },
    {
      label: ts('labels.shotsOnFor', 'Tiri in porta a favore'),
      value: stats.avg_shots_on_target_for,
      key: 'avg_shots_on_target_for',
      group: 'Tiri',
    },
    {
      label: ts('labels.shotsOnAgainst', 'Tiri in porta subiti'),
      value: stats.avg_shots_on_target_against,
      key: 'avg_shots_on_target_against',
      group: 'Tiri',
    },
    {
      label: ts('labels.shotsOffFor', 'Tiri fuori a favore'),
      value: stats.avg_shots_off_for,
      key: 'avg_shots_off_for',
      group: 'Tiri',
    },
    {
      label: ts('labels.shotsOffAgainst', 'Tiri fuori subiti'),
      value: stats.avg_shots_off_against,
      key: 'avg_shots_off_against',
      group: 'Tiri',
    },
    {
      label: ts('labels.cornersFor', 'Corner a favore'),
      value: stats.avg_corners_for,
      key: 'avg_corners_for',
      group: 'Tiri',
    },
    {
      label: ts('labels.cornersAgainst', 'Corner subiti'),
      value: stats.avg_corners_against,
      key: 'avg_corners_against',
      group: 'Tiri',
    },
    {
      label: ts('labels.foulsFor', 'Falli commessi'),
      value: stats.avg_fouls_for,
      key: 'avg_fouls_for',
      group: 'Falli',
    },
    {
      label: ts('labels.foulsAgainst', 'Falli subiti'),
      value: stats.avg_fouls_against,
      key: 'avg_fouls_against',
      group: 'Falli',
    },
    {
      label: ts('labels.offsidesFor', 'Fuorigioco a favore'),
      value: stats.avg_offsides_for,
      key: 'avg_offsides_for',
      group: 'Falli',
    },
    {
      label: ts('labels.offsidesAgainst', 'Fuorigioco subiti'),
      value: stats.avg_offsides_against,
      key: 'avg_offsides_against',
      group: 'Falli',
    },
    {
      label: ts('labels.yellowFor', 'Ammonizioni a favore'),
      value: stats.avg_yellow_cards_for,
      key: 'avg_yellow_cards_for',
      group: 'Cartellini',
    },
    {
      label: ts('labels.yellowAgainst', 'Ammonizioni contro'),
      value: stats.avg_yellow_cards_against,
      key: 'avg_yellow_cards_against',
      group: 'Cartellini',
    },
    {
      label: ts('labels.redFor', 'Espulsioni a favore'),
      value: stats.avg_red_cards_for,
      key: 'avg_red_cards_for',
      group: 'Cartellini',
    },
    {
      label: ts('labels.redAgainst', 'Espulsioni contro'),
      value: stats.avg_red_cards_against,
      key: 'avg_red_cards_against',
      group: 'Cartellini',
    },
    {
      label: ts('labels.savesFor', 'Parate a favore'),
      value: stats.avg_saves_for,
      key: 'avg_saves_for',
      group: 'Difesa',
    },
    {
      label: ts('labels.savesAgainst', 'Parate contro'),
      value: stats.avg_saves_against,
      key: 'avg_saves_against',
      group: 'Difesa',
    },
    {
      label: ts('labels.tacklesFor', 'Contrasti a favore'),
      value: stats.avg_tackles_for,
      key: 'avg_tackles_for',
      group: 'Difesa',
    },
    {
      label: ts('labels.tacklesAgainst', 'Contrasti contro'),
      value: stats.avg_tackles_against,
      key: 'avg_tackles_against',
      group: 'Difesa',
    },
    {
      label: ts('labels.interceptionsFor', 'Intercetti a favore'),
      value: stats.avg_interceptions_for,
      key: 'avg_interceptions_for',
      group: 'Difesa',
    },
    {
      label: ts('labels.interceptionsAgainst', 'Intercetti contro'),
      value: stats.avg_interceptions_against,
      key: 'avg_interceptions_against',
      group: 'Difesa',
    },
    {
      label: ts('labels.throwinsFor', 'Rimesse laterali a favore'),
      value: stats.avg_throwins_for,
      key: 'avg_throwins_for',
      group: 'Falli',
    },
    {
      label: ts('labels.throwinsAgainst', 'Rimesse laterali contro'),
      value: stats.avg_throwins_against,
      key: 'avg_throwins_against',
      group: 'Falli',
    },
  ];

  // Raggruppo righe per sezione
  const groupNames = ['Generale', 'Tiri', 'Falli', 'Cartellini', 'Difesa'] as const;
  type GroupName = (typeof groupNames)[number];
  const groups: Array<{ name: GroupName; items: typeof rows }> = groupNames.map((name) => ({
    name,
    items: rows.filter((r) => r.group === name),
  }));

  return (
    <View style={styles.card}>
      {groups.map((g) => (
        <View key={g.name} style={styles.section}>
          <Text style={styles.sectionTitle}>{g.name}</Text>
          {g.items.map((r) => {
            const highlight = isAboveSimpleThreshold(r.key, r.value);
            return (
              <View style={[styles.row, highlight && styles.rowHighlight]} key={r.label}>
                <Text style={styles.label}>{r.label}</Text>
                <Text style={[styles.value, highlight && styles.valueHighlight]}>
                  {formatValue(r.key, r.value)}
                </Text>
              </View>
            );
          })}
        </View>
      ))}
    </View>
  );
}

function formatValue(key: keyof TeamStatsRow | 'avg_possession_pct', v?: number | null) {
  if (v === null || v === undefined) return '-';
  // Possesso: mostra come percentuale. Se è 0..1 -> moltiplica, se 1..100 assume già percentuale.
  if (key === 'avg_possession_pct') {
    const val = v <= 1 ? v * 100 : v;
    return `${Number(val).toFixed(1)}%`;
  }
  // Interi: nessun decimale
  if (Number.isInteger(v)) return String(v);
  // Medie: 1 decimale se > 10, altrimenti 2
  const num = Number(v);
  return num > 10 ? num.toFixed(1) : num.toFixed(2);
}

// Evidenzia valori "buoni" con soglie semplici (low-risk):
// - per valori di favore (shots_for, shots_on_target_for, ecc.), evidenzia se sopra 60° percentile semplice
// - per valori di contro (shots_against, ecc.), NON evidenziare
function isAboveSimpleThreshold(key: keyof TeamStatsRow | 'avg_possession_pct', v?: number | null) {
  if (v === null || v === undefined) return false;
  const favorKeys: Array<keyof TeamStatsRow | 'avg_possession_pct'> = [
    'avg_possession_pct',
    'avg_shots_for',
    'avg_shots_on_target_for',
    'avg_shots_off_for',
    'avg_corners_for',
    'avg_fouls_for',
    'avg_offsides_for',
    'avg_yellow_cards_for',
    'avg_red_cards_for',
    'avg_saves_for',
    'avg_tackles_for',
    'avg_interceptions_for',
    'avg_throwins_for',
  ];
  if (!favorKeys.includes(key)) return false;
  const num = Number(v);
  // Soglia semplice: evidenzia se > media fissa
  // Nota: senza media di lega, usiamo cutoffs conservativi per non sovra-evidenziare
  if (key === 'avg_possession_pct') return (num <= 1 ? num * 100 : num) >= 55; // >=55%
  // Per le medie di conteggio, usa 60° percentile "fittizio" (valore moderato)
  return num >= 5; // esempio semplice: >=5 è considerato buono (tiri, parate, ecc.)
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: UI.colors.surface,
    borderRadius: UI.radii.md,
    padding: UI.spacing.md,
  },
  emptyText: { color: UI.colors.textMuted },
  emptyWrap: { padding: UI.spacing.md },
  label: { color: UI.colors.text },
  row: {
    alignItems: 'center',
    borderBottomColor: UI.colors.divider,
    borderBottomWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: UI.spacing.sm,
  },
  rowHighlight: { backgroundColor: UI.colors.background },
  section: { marginBottom: UI.spacing.md },
  sectionTitle: { color: UI.colors.textMuted, marginBottom: UI.spacing.xs },
  value: { color: UI.colors.text },
  valueHighlight: { color: UI.colors.highlight, fontWeight: '600' },
});
