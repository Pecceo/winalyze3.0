// File: src/modules/match/upcoming/compare/components/SummaryTable.tsx
// Descrizione: Tabella riassuntiva dei Valori Attesi per card statistiche (Casa/Partita/Trasferta).
// Responsabilità: Calcolare e presentare i valori attesi aggregati per ogni statistica.
// Utilizzo: Sezione finale dello screen Compare Pre-Match.

// Import librerie di base
import { Image } from 'expo-image';
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

import {
  UI_COLORS,
  UI_ELEVATION,
  UI_FONT_SIZE,
  UI_RADIUS,
  UI_SHADOW,
  UI_SIZES,
  UI_SPACING,
} from '../constants/ui';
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
// Note tecniche: usa i18n per header e token per dimensioni/spaziature.
export function SummaryTable({ statCards, homeTeam, awayTeam }: Props) {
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
        const matchExpected = homeExpected + awayExpected;
        return (
          <View
            key={card.title}
            style={[styles.row, index < statCards.length - 1 && styles.rowDivider]}
          >
            <View style={styles.rowTitle}>
              <Text style={styles.rowTitleText}>{card.title}</Text>
            </View>
            <View style={styles.rowCell}>
              <Text style={styles.rowValue}>{toFixed1(homeExpected)}</Text>
            </View>
            <View style={styles.rowCell}>
              <Text style={styles.rowValue}>{toFixed1(matchExpected)}</Text>
            </View>
            <View style={styles.rowCell}>
              <Text style={styles.rowValue}>{toFixed1(awayExpected)}</Text>
            </View>
          </View>
        );
      })}
    </View>
  );
}

const COLORS = {
  bg: UI_COLORS.bg,
  border: UI_COLORS.border,
  shadow: UI_COLORS.shadow,
  text: UI_COLORS.text,
  track: UI_COLORS.track,
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.bg,
    borderRadius: UI_RADIUS.card,
    elevation: UI_ELEVATION.card,
    marginBottom: UI_SPACING.lg,
    padding: UI_SPACING.lg,
    shadowColor: COLORS.shadow,
    shadowOffset: { height: UI_SHADOW.offsetY, width: UI_SHADOW.offsetX },
    shadowOpacity: UI_SHADOW.opacity,
    shadowRadius: UI_SHADOW.radius,
  },
  headerCaption: { color: COLORS.text, fontSize: UI_FONT_SIZE.xs, textAlign: 'center' },
  headerColCenter: { alignItems: 'center', flex: 1 },
  headerColStat: { alignItems: 'flex-start', flex: 1.5 },
  headerLabel: { color: COLORS.text, fontSize: UI_FONT_SIZE.sm, fontWeight: '600' },
  headerRow: {
    borderBottomColor: COLORS.border,
    borderBottomWidth: UI_SIZES.summaryDivider,
    flexDirection: 'row',
    marginBottom: UI_SPACING.md,
    paddingBottom: UI_SPACING.md,
  },
  headerTitle: {
    color: COLORS.text,
    fontSize: UI_FONT_SIZE.xl,
    fontWeight: '600',
    marginBottom: UI_SPACING.xxl,
    textAlign: 'center',
  },
  miniLogosRow: { alignItems: 'center', flexDirection: 'row' },
  row: { flexDirection: 'row', paddingVertical: UI_SIZES.summaryRowPaddingV },
  rowCell: { alignItems: 'center', flex: 1 },
  rowDivider: { borderBottomColor: COLORS.track, borderBottomWidth: UI_SIZES.hairline },
  rowTitle: { alignItems: 'flex-start', flex: 1.5, justifyContent: 'center' },
  rowTitleText: { color: COLORS.text, fontSize: UI_FONT_SIZE.sm, fontWeight: '500' },
  rowValue: { color: COLORS.text, fontSize: UI_FONT_SIZE.md, fontWeight: '600' },
  teamLogo: { height: UI_SIZES.logo, width: UI_SIZES.logo },
  teamMiniLogoLeft: { height: UI_SIZES.miniLogo, marginRight: UI_SPACING.xxs, width: UI_SIZES.miniLogo },
  teamMiniLogoRight: { height: UI_SIZES.miniLogo, marginLeft: UI_SPACING.xxs, width: UI_SIZES.miniLogo },
});
