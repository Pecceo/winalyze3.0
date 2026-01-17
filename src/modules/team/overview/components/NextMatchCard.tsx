// File: src/modules/team/overview/components/NextMatchCard.tsx
// Import librerie di base
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Surface, TouchableRipple } from 'react-native-paper';

// Import helper/utilità
import { t } from '@/core/i18n';
import { useAppTheme } from '@/core/theme';

import { to } from '../i18n/register';
// Import tipi pubblici del modulo
import type { FixtureRow } from '../types';

export function NextMatchCard({ match }: { match: FixtureRow }) {
  const router = useRouter();
  const theme = useAppTheme();
  const styles = StyleSheet.create({
    card: {
      backgroundColor: theme.colors.surface,
      borderRadius: theme.radius.md,
      elevation: 2,
    },
    cardContent: { padding: theme.spacing.md },
    cardInner: {
      borderRadius: theme.radius.md,
      overflow: 'hidden',
    },
    centerCol: { alignItems: 'center', flex: 1 },
    content: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between' },
    date: { color: theme.colors.textPrimary, fontSize: theme.fontSizes.sm, fontWeight: '600' },
    leftBorder: {
      borderBottomLeftRadius: theme.radius.md,
      borderTopLeftRadius: theme.radius.md,
      bottom: 0,
      left: 0,
      position: 'absolute',
      top: 0,
      width: 4,
    },
    logo: { borderRadius: 14, height: 28, marginBottom: theme.spacing.xs, width: 28 },
    teamCol: { alignItems: 'center', flex: 2 },
    teamName: {
      color: theme.colors.textPrimary,
      fontSize: theme.fontSizes.sm,
      textAlign: 'center',
    },
    time: { color: theme.colors.textPrimary, fontSize: theme.fontSizes.sm, marginTop: 2 },
    title: {
      color: theme.colors.textPrimary,
      fontSize: theme.fontSizes.lg,
      fontWeight: '600',
      marginBottom: theme.spacing.sm,
    },
    touch: { borderRadius: theme.radius.md },
    vs: {
      color: theme.colors.textPrimary,
      fontSize: theme.fontSizes.md,
      fontWeight: '500',
      marginTop: theme.spacing.xs,
    },
    wrapper: { marginBottom: theme.spacing.md },
  });
  const accent = theme.colors.info;
  return (
    <View style={styles.wrapper}>
      <Surface style={styles.card} elevation={2}>
        <View style={styles.cardInner}>
          <TouchableRipple onPress={() => router.push(`/match/${match.id}`)} style={styles.touch}>
            <View style={styles.cardContent}>
              <View style={[styles.leftBorder, { backgroundColor: accent }]} />
              <Text style={styles.title}>{to('next.title', 'Prossima Partita')}</Text>
              <View style={styles.content}>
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
                <View style={styles.centerCol}>
                  <Text style={styles.date}>
                    {new Date(match.date).toLocaleDateString('it-IT')}
                  </Text>
                  <Text style={styles.time}>
                    {new Date(match.date).toLocaleTimeString('it-IT', {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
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
      </Surface>
    </View>
  );
}
