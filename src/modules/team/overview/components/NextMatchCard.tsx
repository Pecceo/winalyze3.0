// File: src/modules/team/overview/components/NextMatchCard.tsx
// Import librerie di base
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Surface, TouchableRipple } from 'react-native-paper';

// Import helper/utilità
import { t } from '@/core/i18n';

// Import stili o tema
import { COLORS, RADII, SPACING, TYPO } from '../constants';
import { to } from '../i18n/register';
// Import tipi pubblici del modulo
import type { FixtureRow } from '../types';

// Costante locale di accento per il bordo sinistro della card
const ACCENT = '#3b82f6';

export function NextMatchCard({ match }: { match: FixtureRow }) {
  const router = useRouter();
  return (
    <View style={styles.wrapper}>
      <Surface style={styles.card} elevation={2}>
        <View style={styles.cardInner}>
          <TouchableRipple onPress={() => router.push(`/match/${match.id}`)} style={styles.touch}>
            <View style={styles.cardContent}>
              <View style={[styles.leftBorder, { backgroundColor: ACCENT }]} />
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

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADII.md,
    elevation: 2,
  },
  cardInner: {
    borderRadius: RADII.md,
    overflow: 'hidden',
  },
  cardContent: { padding: SPACING.md },
  centerCol: { alignItems: 'center', flex: 1 },
  content: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between' },
  date: { color: COLORS.text, fontSize: TYPO.small, fontWeight: '600' },
  leftBorder: {
    borderBottomLeftRadius: RADII.md,
    borderTopLeftRadius: RADII.md,
    bottom: 0,
    left: 0,
    position: 'absolute',
    top: 0,
    width: 4,
  },
  logo: { borderRadius: 14, height: 28, marginBottom: SPACING.xs, width: 28 },
  teamCol: { alignItems: 'center', flex: 2 },
  teamName: { color: COLORS.text, fontSize: TYPO.small, textAlign: 'center' },
  time: { color: COLORS.text, fontSize: TYPO.small, marginTop: 2 },
  title: {
    color: COLORS.text,
    fontSize: TYPO.heading,
    fontWeight: '600',
    marginBottom: SPACING.sm,
  },
  vs: { color: COLORS.text, fontSize: TYPO.lead, fontWeight: '500', marginTop: SPACING.xs },
  touch: { borderRadius: RADII.md },
  wrapper: { marginBottom: SPACING.md },
});
