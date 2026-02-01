// File: src/modules/match/upcoming/analysis/components/MatchCard.tsx
// Descrizione: Card riassuntiva per singola partita, mostra data, luogo (home/away), avversaria e valore statistico calcolato.
// Responsabilità: Presentare i dati di una partita e uno stato di evidenza (bordo) in base ai calcoli.
// Utilizzo: Usata nella lista partite delle colonne Home/Away della PreMatch Analysis.

import { Image } from 'expo-image';
import React, { memo, useMemo } from 'react';
import { View, Text, StyleSheet } from 'react-native';

import { useAppTheme } from '@/core/theme';

import { ta } from '../i18n/register';
import type { MatchData } from '../services/schemas';

function MatchCardBase({
  match,
  teamId,
  getValue,
  getBorderColor,
}: {
  match: MatchData;
  teamId: string;
  getValue: (m: MatchData, teamId: string) => number | string | null;
  getBorderColor: (m: MatchData, teamId: string) => string;
}) {
  const theme = useAppTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const matchDate = new Date(match.date ?? Date.now());
  const isHomeTeam = String(match.home_team_id) === String(teamId);
  const opponent = isHomeTeam ? match.away_team : match.home_team;
  const statValue = getValue(match, teamId);
  const borderColor = getBorderColor(match, teamId);
  const borderStyle =
    borderColor === 'transparent'
      ? null
      : borderColor === '#10b981'
        ? styles.borderGreen
        : borderColor === '#ef4444'
          ? styles.borderRed
          : borderColor === '#fbbf24'
            ? styles.borderYellow
            : null;

  return (
    <View
      style={[styles.card, borderStyle]}
      accessibilityRole="button"
      testID={`match-card-${match.id}`}
    >
      <View style={styles.row}>
        <Text style={styles.date}>
          {matchDate.toLocaleDateString('it-IT', {
            day: '2-digit',
            month: '2-digit',
            year: '2-digit',
          })}
        </Text>
        <Image
          source={{
            uri: isHomeTeam
              ? 'https://i.ibb.co/11ZTPsh/home-icon.png'
              : 'https://i.ibb.co/3mjvmxL5/away-icon.png',
          }}
          style={styles.icon}
        />
      </View>

      <Text
        style={styles.opponent}
        accessibilityLabel={`VS ${opponent?.name ?? ''}`}
        testID={`match-card-opponent-${match.id}`}
      >
        {ta('labels.vs', 'VS')} {opponent?.name ?? ''}
      </Text>

      <View style={styles.valueBox} testID={`match-card-value-${match.id}`}>
        <Text
          style={styles.value}
          accessibilityLabel={statValue !== null ? String(statValue) : ta('labels.na', 'N/A')}
        >
          {statValue !== null ? String(statValue) : ta('labels.na', 'N/A')}
        </Text>
      </View>
    </View>
  );
}

// Memoizzazione leggera: evita re-render se match/teamId non cambiano
export const MatchCard = memo(
  MatchCardBase,
  (prev, next) =>
    prev.teamId === next.teamId &&
    prev.match.id === next.match.id &&
    prev.match.date === next.match.date &&
    prev.match.home_team_id === next.match.home_team_id &&
    prev.match.away_team_id === next.match.away_team_id &&
    prev.getValue === next.getValue &&
    prev.getBorderColor === next.getBorderColor,
);

const BORDER_GREEN = '#10b981';
const BORDER_RED = '#ef4444';
const BORDER_YELLOW = '#fbbf24';
const BORDER_TRANSPARENT = 'transparent';

const createStyles = (theme: ReturnType<typeof useAppTheme>) =>
  StyleSheet.create({
    borderGreen: { borderColor: BORDER_GREEN },
    borderRed: { borderColor: BORDER_RED },
    borderYellow: { borderColor: BORDER_YELLOW },
    card: {
      backgroundColor: theme.colors.surface,
      borderColor: BORDER_TRANSPARENT,
      borderRadius: theme.radius.md,
      borderWidth: 2,
      elevation: 2,
      marginBottom: theme.spacing.md,
      padding: theme.spacing.lg,
      shadowColor: theme.colors.black,
      shadowOffset: { height: 2, width: 0 },
      shadowOpacity: 0.1,
      shadowRadius: 4,
    },
    date: {
      color: theme.colors.textSecondary,
      fontFamily: theme.fonts.medium,
      fontSize: theme.fontSizes.sm,
      marginRight: theme.spacing.sm,
    },
    icon: { height: 14, width: 14 },
    opponent: {
      color: theme.colors.textPrimary,
      fontFamily: theme.fonts.semibold,
      fontSize: theme.fontSizes.md,
      lineHeight: 20,
      marginBottom: theme.spacing.sm,
    },
    row: { alignItems: 'center', flexDirection: 'row', marginBottom: theme.spacing.sm },
    value: {
      color: theme.colors.textPrimary,
      fontFamily: theme.fonts.bold,
      fontSize: theme.fontSizes.md,
      textAlign: 'center',
    },
    valueBox: {
      alignItems: 'center',
      backgroundColor: theme.colors.surfaceAlt,
      borderRadius: theme.radius.sm,
      padding: theme.spacing.md,
    },
  });
