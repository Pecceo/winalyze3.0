// File: src/modules/match/upcoming/compare/components/SummaryTable.tsx
// Descrizione: Tabella riassuntiva dei Valori Attesi per card statistiche (Casa/Partita/Trasferta).
// Responsabilità: Calcolare e presentare i valori attesi aggregati per ogni statistica.
// Utilizzo: Sezione finale dello screen Compare Pre-Match.

// Import librerie di base
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

import { useAppTheme } from '@/core/theme';
import { Image } from '@/shared/components/SafeImage';
import { withAlpha } from '@/shared/theme/color';

import type { StatCard as StatCardModel } from '../hooks/usePreMatchCompare';
// Import helper/utilità
import { mc } from '../i18n/register';
import { expected } from '../utils/expected';
import { toFixed1 } from '../utils/format';

type Props = {
  statCards: StatCardModel[];
  homeTeam: { name: string; logo: string };
  awayTeam: { name: string; logo: string };
};

// Nome e ruolo: SummaryTable — tabella dei valori attesi aggregati.
// Quando viene usata: chiude lo screen, sotto le card statistiche.
// Note tecniche: usa i18n per header e theme per dimensioni/spaziature.
export function SummaryTable({ statCards, homeTeam, awayTeam }: Props) {
  const theme = useAppTheme();
  const styles = StyleSheet.create({
    card: {
      backgroundColor: theme.colors.surface,
      borderRadius: theme.radius.lg,
      boxShadow: [
        {
          blurRadius: 4,
          color: withAlpha(theme.colors.black, 0.1),
          offsetX: 0,
          offsetY: 2,
        },
      ],
      marginBottom: theme.spacing.lg,
      padding: theme.spacing.lg,
    },
    headerCaption: {
      color: theme.colors.textSecondary,
      fontSize: theme.fontSizes.xs,
      textAlign: 'center',
    },
    headerColCenter: { alignItems: 'center', flex: 1 },
    headerColStat: { alignItems: 'flex-start', flex: 1.5 },
    headerLabel: {
      color: theme.colors.textPrimary,
      fontFamily: theme.fonts.semibold,
      fontSize: theme.fontSizes.sm,
    },
    headerRow: {
      borderBottomColor: theme.colors.border,
      borderBottomWidth: Math.max(1, Math.round(theme.spacing.xs / 4)),
      flexDirection: 'row',
      marginBottom: theme.spacing.md,
      paddingBottom: theme.spacing.md,
    },
    headerTitle: {
      color: theme.colors.textPrimary,
      fontFamily: theme.fonts.semibold,
      fontSize: theme.fontSizes.xl,
      marginBottom: theme.spacing.xxl,
      textAlign: 'center',
    },
    miniLogosRow: { alignItems: 'center', flexDirection: 'row' },
    row: { flexDirection: 'row', paddingVertical: theme.spacing.sm },
    rowCell: { alignItems: 'center', flex: 1 },
    rowDivider: {
      borderBottomColor: theme.colors.surfaceAlt,
      borderBottomWidth: StyleSheet.hairlineWidth,
    },
    rowTitle: { alignItems: 'flex-start', flex: 1.5, justifyContent: 'center' },
    rowTitleText: {
      color: theme.colors.textPrimary,
      fontFamily: theme.fonts.medium,
      fontSize: theme.fontSizes.sm,
    },
    rowValue: {
      color: theme.colors.textPrimary,
      fontFamily: theme.fonts.semibold,
      fontSize: theme.fontSizes.md,
    },
    teamLogo: {
      height: Math.round(theme.spacing.xl),
      width: Math.round(theme.spacing.xl),
    },
    teamMiniLogoLeft: {
      height: Math.round(theme.spacing.sm),
      marginRight: Math.max(2, Math.round(theme.spacing.xs / 2)),
      width: Math.round(theme.spacing.sm),
    },
    teamMiniLogoRight: {
      height: Math.round(theme.spacing.sm),
      marginLeft: Math.max(2, Math.round(theme.spacing.xs / 2)),
      width: Math.round(theme.spacing.sm),
    },
  });
  if (!statCards.length) return null;
  return (
    <View style={styles.card}>
      <Text style={styles.headerTitle}>
        {mc('summary.title', 'Tabella Riassuntiva Valori Attesi')}
      </Text>

      {/* Header */}
      <View style={styles.headerRow}>
        <View style={styles.headerColStat}>
          <Text style={styles.headerLabel}>{mc('summary.stat', 'Statistica')}</Text>
        </View>
        <View style={styles.headerColCenter}>
          <Image
            source={{ uri: homeTeam.logo }}
            style={styles.teamLogo}
            contentFit="contain"
            cachePolicy="memory-disk"
          />
          <Text style={styles.headerCaption}>{mc('labels.home', 'Casa')}</Text>
        </View>
        <View style={styles.headerColCenter}>
          <View style={styles.miniLogosRow}>
            <Image
              source={{ uri: homeTeam.logo }}
              style={styles.teamMiniLogoLeft}
              contentFit="contain"
              cachePolicy="memory-disk"
            />
            <Image
              source={{ uri: awayTeam.logo }}
              style={styles.teamMiniLogoRight}
              contentFit="contain"
              cachePolicy="memory-disk"
            />
          </View>
          <Text style={styles.headerCaption}>{mc('labels.match', 'Partita')}</Text>
        </View>
        <View style={styles.headerColCenter}>
          <Image
            source={{ uri: awayTeam.logo }}
            style={styles.teamLogo}
            contentFit="contain"
            cachePolicy="memory-disk"
          />
          <Text style={styles.headerCaption}>{mc('labels.away', 'Trasferta')}</Text>
        </View>
      </View>

      {/* Rows */}
      {statCards.map((card, index) => {
        const homeExpected = expected(card.homeFor, card.awayAgainst);
        const awayExpected = expected(card.awayFor, card.homeAgainst);
        const matchExpected =
          homeExpected === null || awayExpected === null ? null : homeExpected + awayExpected;
        return (
          <View
            key={card.title}
            style={[styles.row, index < statCards.length - 1 && styles.rowDivider]}
          >
            <View style={styles.rowTitle}>
              <Text style={styles.rowTitleText}>{card.title}</Text>
            </View>
            <View style={styles.rowCell}>
              <Text style={styles.rowValue}>
                {homeExpected === null ? '—' : toFixed1(homeExpected)}
              </Text>
            </View>
            <View style={styles.rowCell}>
              <Text style={styles.rowValue}>
                {matchExpected === null ? '—' : toFixed1(matchExpected)}
              </Text>
            </View>
            <View style={styles.rowCell}>
              <Text style={styles.rowValue}>
                {awayExpected === null ? '—' : toFixed1(awayExpected)}
              </Text>
            </View>
          </View>
        );
      })}
    </View>
  );
}
