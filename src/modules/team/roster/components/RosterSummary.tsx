// File: src/modules/team/roster/components/RosterSummary.tsx
// Descrizione: Riepilogo rosa in cima alla tab: numero giocatori, ripartizione per reparto e nazionalità.
// Responsabilità: Render presentazionale derivato da summarizeRoster(players).
// Utilizzo: <RosterSummary players={rawData} />

import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { useAppTheme } from '@/core/theme';

import { tr } from '../i18n/register';
import type { Player } from '../types';
import { withAlpha } from '../utils/color';
import { ROLE_KEYS, roleKeyToI18n, summarizeRoster, type RoleAccentPalette } from '../utils/roster';

const SHORT_FALLBACK: Record<string, string> = {
  goalkeeper: 'P',
  defender: 'D',
  midfielder: 'C',
  attacker: 'A',
};

export function RosterSummary({ players }: { players: Player[] }) {
  const theme = useAppTheme();
  const summary = summarizeRoster(players);
  const palette: RoleAccentPalette = {
    GK: theme.colors.warning,
    DEF: theme.colors.info,
    MID: theme.colors.success,
    ATT: theme.colors.danger,
  };

  const styles = StyleSheet.create({
    card: {
      backgroundColor: theme.colors.transparent,
      borderColor: theme.colors.border,
      borderRadius: theme.radius.lg,
      borderWidth: StyleSheet.hairlineWidth,
      marginBottom: theme.spacing.lg,
      padding: theme.spacing.lg,
    },
    eyebrow: {
      color: theme.colors.textMuted,
      fontFamily: theme.fonts.semibold,
      fontSize: theme.fontSizes.xs,
      letterSpacing: 0.8,
      textTransform: 'uppercase',
    },
    natValue: {
      color: theme.colors.textPrimary,
      fontFamily: theme.fonts.bold,
      fontSize: theme.fontSizes.lg,
      textAlign: 'right',
    },
    natWrap: { alignItems: 'flex-end' },
    roleCount: { fontFamily: theme.fonts.bold, fontSize: theme.fontSizes.lg },
    roleLabel: {
      fontFamily: theme.fonts.semibold,
      fontSize: theme.fontSizes.xs,
      letterSpacing: 0.6,
      marginTop: 2,
      textTransform: 'uppercase',
    },
    roleStat: {
      alignItems: 'center',
      borderRadius: theme.radius.md,
      flex: 1,
      paddingVertical: theme.spacing.sm,
    },
    rolesRow: { flexDirection: 'row', gap: theme.spacing.sm, marginTop: theme.spacing.md },
    titleRow: {
      alignItems: 'flex-end',
      flexDirection: 'row',
      justifyContent: 'space-between',
    },
    totalRow: { alignItems: 'baseline', flexDirection: 'row', gap: theme.spacing.sm, marginTop: 2 },
    totalUnit: {
      color: theme.colors.textSecondary,
      fontFamily: theme.fonts.regular,
      fontSize: theme.fontSizes.sm,
    },
    totalValue: { color: theme.colors.textPrimary, fontFamily: theme.fonts.bold, fontSize: 30 },
  });

  return (
    <View style={styles.card} testID="team.roster.summary">
      <View style={styles.titleRow}>
        <View>
          <Text style={styles.eyebrow}>{tr('summary.title', 'Rosa')}</Text>
          <View style={styles.totalRow}>
            <Text style={styles.totalValue}>{summary.total}</Text>
            <Text style={styles.totalUnit}>{tr('summary.players', 'giocatori')}</Text>
          </View>
        </View>
        {summary.nationalities > 0 ? (
          <View style={styles.natWrap}>
            <Text style={styles.natValue}>{summary.nationalities}</Text>
            <Text style={styles.eyebrow}>{tr('summary.nationalities', 'Nazionalità')}</Text>
          </View>
        ) : null}
      </View>

      <View style={styles.rolesRow}>
        {ROLE_KEYS.map((key) => {
          const i18nKey = roleKeyToI18n(key);
          const accent = palette[key];
          return (
            <View key={key} style={[styles.roleStat, { backgroundColor: withAlpha(accent, 0.14) }]}>
              <Text style={[styles.roleCount, { color: accent }]}>{summary.byRole[key]}</Text>
              <Text style={[styles.roleLabel, { color: accent }]}>
                {tr(`roles.short.${i18nKey}`, SHORT_FALLBACK[i18nKey] ?? '')}
              </Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}
