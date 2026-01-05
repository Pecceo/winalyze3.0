// File: src/modules/player/form/components/MatchCard.tsx
// Descrizione: Card UI per una singola partita nel form del giocatore.
// Responsabilità: Mostrare info opponent, data, rating e badge sidelined.
// Utilizzo: item renderer della `MatchesList`.

import { useNavigation } from '@react-navigation/native';
import { Image } from 'expo-image';
import React, { useCallback } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Surface, TouchableRipple } from 'react-native-paper';

import { t } from '@/core/i18n';

import { colors, spacing } from '../constants/ui';
import { pf } from '../i18n/register';
import type { TMatchItem } from '../services/schemas';
import { formatMatchDate } from '../utils/date';
import { getRatingColor, isPerfectRating } from '../utils/rating';

// TODO: usare EventIcon da src/shared quando disponibile
function SidelinedBadge({ sidelined }: { sidelined?: TMatchItem['sidelined'] }) {
  if (!sidelined) return null;
  const isRed = sidelined.isRedCard;
  const label =
    sidelined.reason ?? sidelined.category ?? pf('sidelinedDefault', 'Squalificato/Infortunato');
  return (
    <View style={[styles.badge, isRed ? styles.badgeRed : styles.badgeBlue]}>
      <Text style={styles.badgeText}>{label}</Text>
    </View>
  );
}

export function MatchCard({ item }: { item: TMatchItem }) {
  const { opponent, date, rating, isHomeTeam, sidelined } = item;
  const ratingColor = getRatingColor(rating ?? null);
  const perfect = isPerfectRating(rating ?? null);
  const navigation = useNavigation();
  const onPress = useCallback(() => {
    // Naviga al dettaglio match con l'id del match
    // Nota: aggiorna il nome della route se nel tuo navigator è diverso
    // @ts-expect-error: route name può essere stringa generica nel progetto
    navigation.navigate('MatchDetail', { matchId: item.id });
  }, [navigation, item.id]);

  return (
    <Surface style={styles.card} elevation={1}>
      <View style={styles.cardInner}>
        <TouchableRipple onPress={onPress} style={styles.touch}>
          <View style={styles.cardContent}>
            <Image
              source={opponent.logo ? { uri: opponent.logo } : null}
              style={styles.logo}
              contentFit="cover"
            />
            <View style={styles.content}>
              <View style={styles.row}>
                <Text style={styles.name}>
                  {opponent.name ?? t('common.unknown', 'Sconosciuto')}
                </Text>
                <Text style={[styles.rating, { color: ratingColor }]}>
                  {rating?.toFixed(1) ?? '-'}
                </Text>
                {perfect ? <Text style={styles.star}>★</Text> : null}
              </View>
              <View style={styles.row}>
                <Text style={styles.meta}>
                  {isHomeTeam ? t('common.home', 'Casa') : t('common.away', 'Trasferta')} •{' '}
                  {formatMatchDate(date)}
                </Text>
              </View>
              <SidelinedBadge sidelined={sidelined} />
            </View>
          </View>
        </TouchableRipple>
      </View>
    </Surface>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: 'flex-start',
    borderRadius: 6,
    marginTop: spacing.xs,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
  },
  badgeBlue: { backgroundColor: colors.badgeInfo },
  badgeRed: { backgroundColor: colors.badgeRed },
  badgeText: { color: colors.textSubtle, fontSize: 12 },
  card: {
    alignItems: 'center',
    backgroundColor: colors.card,
    borderRadius: 10,
  },
  cardInner: {
    borderRadius: 10,
    overflow: 'hidden',
  },
  cardContent: {
    alignItems: 'center',
    flexDirection: 'row',
    padding: spacing.md,
  },
  content: { flex: 1, marginLeft: spacing.md },
  logo: { backgroundColor: colors.placeholder, borderRadius: 18, height: 36, width: 36 },
  meta: { color: colors.textSubtle, fontSize: 12 },
  name: { color: colors.text, flex: 1, fontWeight: '600' },
  rating: { fontWeight: '700' },
  row: { alignItems: 'center', flexDirection: 'row', gap: spacing.sm },
  star: { color: colors.star, fontSize: 12, marginLeft: spacing.xs },
  touch: { borderRadius: 10 },
});
