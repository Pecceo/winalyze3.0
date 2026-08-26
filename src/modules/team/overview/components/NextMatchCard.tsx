// File: src/modules/team/overview/components/NextMatchCard.tsx
// Descrizione: Card "prossima partita" della squadra, tappabile verso il dettaglio match.

import { useRouter } from 'expo-router';
import { CalendarClock } from 'lucide-react-native';
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { TouchableRipple } from 'react-native-paper';

import { t } from '@/core/i18n';
import { Text, useAppTheme } from '@/core/theme';
import { Image } from '@/shared/components/SafeImage';
import { matchEntryHref } from '@/shared/navigation/detailRoutes';

import { to } from '../i18n/register';
import type { FixtureRow } from '../types';

export function NextMatchCard({ match }: { match: FixtureRow }) {
  const router = useRouter();
  const theme = useAppTheme();
  const styles = StyleSheet.create({
    card: {
      backgroundColor: theme.colors.transparent,
      borderRadius: theme.radius.lg,
      overflow: 'hidden',
    },
    content: { padding: theme.spacing.lg },
    date: { color: theme.colors.textMuted, fontSize: theme.fontSizes.xs, marginLeft: 'auto' },
    eyebrow: {
      color: theme.colors.textSecondary,
      fontFamily: theme.fonts.semibold,
      fontSize: theme.fontSizes.xs,
      letterSpacing: 0.8,
      textTransform: 'uppercase',
    },
    eyebrowRow: {
      alignItems: 'center',
      flexDirection: 'row',
      gap: theme.spacing.sm,
      marginBottom: theme.spacing.md,
    },
    iconChip: {
      alignItems: 'center',
      backgroundColor: theme.colors.accentSoft,
      borderRadius: theme.radius.sm,
      height: 28,
      justifyContent: 'center',
      width: 28,
    },
    logo: { borderRadius: theme.radius.sm, height: 34, marginBottom: theme.spacing.xs, width: 34 },
    teamCol: { alignItems: 'center', flex: 2, gap: 2 },
    teamName: {
      color: theme.colors.textPrimary,
      fontSize: theme.fontSizes.sm,
      textAlign: 'center',
    },
    teamsRow: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between' },
    time: {
      color: theme.colors.textPrimary,
      fontFamily: theme.fonts.bold,
      fontSize: theme.fontSizes.lg,
    },
    timeCol: { alignItems: 'center', flex: 1, gap: 2 },
    vs: { color: theme.colors.textMuted, fontSize: theme.fontSizes.xs, fontWeight: '600' },
    wrapper: { borderRadius: theme.radius.lg, marginBottom: theme.spacing.lg, overflow: 'hidden' },
  });

  const matchDate = new Date(match.date);

  return (
    <View style={styles.wrapper}>
      <TouchableRipple
        onPress={() => router.push(matchEntryHref(match.id, { status: match.status }))}
        accessibilityRole="button"
        style={styles.card}
      >
        <View style={styles.content}>
          <View style={styles.eyebrowRow}>
            <View style={styles.iconChip}>
              <CalendarClock color={theme.colors.accent} size={15} strokeWidth={2.4} />
            </View>
            <Text style={styles.eyebrow}>{to('next.title', 'Prossima partita')}</Text>
            <Text style={styles.date}>{matchDate.toLocaleDateString('it-IT')}</Text>
          </View>
          <View style={styles.teamsRow}>
            <View style={styles.teamCol}>
              <Image
                source={{ uri: match.home_team.logo }}
                style={styles.logo}
                contentFit="contain"
                cachePolicy="memory-disk"
              />
              <Text numberOfLines={2} style={styles.teamName}>
                {match.home_team.name}
              </Text>
            </View>
            <View style={styles.timeCol}>
              <Text style={styles.time}>
                {matchDate.toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' })}
              </Text>
              <Text style={styles.vs}>{t('common.vs', 'VS')}</Text>
            </View>
            <View style={styles.teamCol}>
              <Image
                source={{ uri: match.away_team.logo }}
                style={styles.logo}
                contentFit="contain"
                cachePolicy="memory-disk"
              />
              <Text numberOfLines={2} style={styles.teamName}>
                {match.away_team.name}
              </Text>
            </View>
          </View>
        </View>
      </TouchableRipple>
    </View>
  );
}
