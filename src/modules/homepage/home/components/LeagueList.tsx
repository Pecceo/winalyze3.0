import { useRouter } from 'expo-router';
import { Info, Star, Trophy } from 'lucide-react-native';
import React, { useMemo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import type { ImageStyle, TextStyle, ViewStyle } from 'react-native';
import ListLogoSvg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';

import { Text, useAppTheme } from '@/core/theme';
import { Image } from '@/shared/components/SafeImage';
import { leagueEntryHref } from '@/shared/navigation/detailRoutes';
import { getLocale } from '@/src/core/i18n';
import { translateCountryNameByLocale } from '@/src/shared/i18n/country';
import { filterVisibleLeagues } from '@/src/shared/utils/hiddenLeagues';
import { isHttpUrl } from '@/src/shared/utils/url';

import { HIT_SLOP } from '../constants';
import { hh } from '../i18n/register';
import { LEAGUE_LOGO_CACHE_POLICY } from '../lib/leagueLogo';
import { sortHomeLeagues } from '../lib/sortLeagues';
import type { League } from '../types';

export type LeagueListProps = {
  leagues: League[];
  favoriteLeagueIds: string[];
  onToggleFavorite: (leagueId: string) => void;
};

export function LeagueList({ leagues, favoriteLeagueIds, onToggleFavorite }: LeagueListProps) {
  const theme = useAppTheme();
  const router = useRouter();
  const locale = getLocale();
  const favoriteLeagueIdSet = useMemo(
    () => new Set(favoriteLeagueIds.map((id) => String(id))),
    [favoriteLeagueIds],
  );
  const orderedLeagues = useMemo(() => sortHomeLeagues(filterVisibleLeagues(leagues)), [leagues]);

  const styles = useMemo(() => {
    const next: {
      actionButton: ViewStyle;
      countryFlag: ImageStyle;
      countryFallback: ViewStyle;
      countryFallbackText: TextStyle;
      countryName: TextStyle;
      emptyLabel: TextStyle;
      leagueLogo: ImageStyle;
      leagueLogoHalo: ViewStyle;
      leagueLogoSlot: ViewStyle;
      leagueName: TextStyle;
      leagueRow: ViewStyle;
      leagueRowPressable: ViewStyle;
      leagueText: ViewStyle;
      list: ViewStyle;
      metaRow: ViewStyle;
    } = {
      actionButton: {
        alignItems: 'center',
        justifyContent: 'center',
        height: 48,
        width: 48,
      },
      countryFlag: {
        borderRadius: 3,
        height: 14,
        width: 20,
      },
      countryFallback: {
        alignItems: 'center',
        backgroundColor: theme.colors.surfaceElevated,
        borderColor: theme.colors.borderStrong,
        borderRadius: 3,
        borderWidth: StyleSheet.hairlineWidth,
        height: 14,
        justifyContent: 'center',
        minWidth: 20,
        paddingHorizontal: 2,
      },
      countryFallbackText: {
        color: theme.colors.textMuted,
        fontFamily: theme.fonts.bold,
        fontSize: 8,
      },
      countryName: {
        color: theme.colors.textSecondary,
        flexShrink: 1,
        fontFamily: theme.fonts.regular,
        fontSize: theme.fontSizes.xs,
      },
      emptyLabel: {
        color: theme.colors.textSecondary,
        fontFamily: theme.fonts.regular,
        fontSize: theme.fontSizes.sm,
      },
      leagueLogo: {
        height: 34,
        width: 34,
      },
      leagueLogoHalo: {
        position: 'absolute',
        left: -9,
        top: -9,
      },
      leagueLogoSlot: {
        alignItems: 'center',
        borderRadius: theme.radius.sm,
        height: 46,
        justifyContent: 'center',
        marginRight: theme.spacing.md,
        width: 46,
      },
      leagueName: {
        color: theme.colors.textPrimary,
        fontFamily: theme.fonts.semibold,
        fontSize: theme.fontSizes.sm,
      },
      leagueRow: {
        alignItems: 'center',
        backgroundColor:
          theme.mode === 'dark' ? 'rgba(7, 20, 31, 0.72)' : 'rgba(255, 255, 255, 0.78)',
        borderBottomColor: theme.colors.divider,
        borderBottomWidth: StyleSheet.hairlineWidth,
        flexDirection: 'row',
        minHeight: 68,
      },
      leagueRowPressable: {
        alignItems: 'center',
        flex: 1,
        flexDirection: 'row',
        minHeight: 68,
        paddingLeft: theme.spacing.md,
        paddingRight: theme.spacing.xs,
        paddingVertical: theme.spacing.sm,
      },
      leagueText: {
        flex: 1,
        minWidth: 0,
      },
      list: {
        borderColor: theme.colors.borderStrong,
        borderRadius: theme.radius.lg,
        borderWidth: StyleSheet.hairlineWidth,
        overflow: 'hidden',
      },
      metaRow: {
        alignItems: 'center',
        flexDirection: 'row',
        gap: theme.spacing.xs,
        marginTop: 3,
      },
    };

    return next;
  }, [theme]);

  if (orderedLeagues.length === 0) {
    return (
      <Text style={styles.emptyLabel}>{hh('empty.title', 'Nessun campionato disponibile')}</Text>
    );
  }

  return (
    <View style={styles.list} testID="home.leagueList">
      {orderedLeagues.map((league) => {
        const id = String(league.id);
        const leagueName = (league.name ?? '').trim() || hh('unknown.league', 'Campionato');
        const countryName = translateCountryNameByLocale(
          (league.country ?? '').trim() || hh('countries.unknown', 'Nazione sconosciuta'),
          locale,
          league.country_code,
        );
        const countryCode = (league.country_code ?? '').trim().toUpperCase();
        const leagueLogo = isHttpUrl(league.logo) ? league.logo : undefined;
        const countryFlag = isHttpUrl(league.flag) ? league.flag : undefined;
        const isFavorite = favoriteLeagueIdSet.has(id);

        return (
          <View key={id} style={styles.leagueRow} testID={`league-list-item-${id}`}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${hh('card.open', 'Apri campionato')}: ${leagueName}`}
              onPress={() => router.push(leagueEntryHref(id))}
              style={styles.leagueRowPressable}
              testID={`league-row-${id}`}
            >
              <View style={styles.leagueLogoSlot} testID={`league-logo-slot-${id}`}>
                {leagueLogo && theme.mode === 'dark' ? (
                  <ListLogoSvg
                    width={64}
                    height={64}
                    viewBox="0 0 64 64"
                    style={styles.leagueLogoHalo}
                    pointerEvents="none"
                    accessible={false}
                    testID={`league-logo-halo-${id}`}
                  >
                    <Defs>
                      <RadialGradient id={`list-logo-halo-${id}`} cx="50%" cy="50%" r="50%">
                        <Stop offset={0} stopColor="#EFE6FF" stopOpacity={0.78} />
                        <Stop offset={0.38} stopColor="#E7DDF7" stopOpacity={0.6} />
                        <Stop offset={0.68} stopColor="#D8CEEB" stopOpacity={0.18} />
                        <Stop offset={1} stopColor="#D8CEEB" stopOpacity={0} />
                      </RadialGradient>
                    </Defs>
                    <Rect width={64} height={64} fill={`url(#list-logo-halo-${id})`} />
                  </ListLogoSvg>
                ) : null}
                {leagueLogo ? (
                  <Image
                    source={{ uri: leagueLogo }}
                    style={styles.leagueLogo}
                    contentFit="contain"
                    cachePolicy={LEAGUE_LOGO_CACHE_POLICY}
                    testID={`league-logo-${id}`}
                  />
                ) : (
                  <Trophy size={24} color={theme.colors.accent} />
                )}
              </View>
              <View style={styles.leagueText}>
                <Text numberOfLines={2} style={styles.leagueName}>
                  {leagueName}
                </Text>
                <View style={styles.metaRow}>
                  {countryFlag ? (
                    <Image
                      source={{ uri: countryFlag }}
                      style={styles.countryFlag}
                      contentFit="cover"
                    />
                  ) : countryCode ? (
                    <View style={styles.countryFallback}>
                      <Text style={styles.countryFallbackText}>{countryCode}</Text>
                    </View>
                  ) : null}
                  <Text numberOfLines={1} style={styles.countryName}>
                    {countryName}
                  </Text>
                </View>
              </View>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Informazioni: ${leagueName}`}
              onPress={() => router.push(`/league-info/${id}`)}
              style={styles.actionButton}
              testID={`league-info-${id}`}
            >
              <Info size={17} color={theme.colors.textMuted} />
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${
                isFavorite
                  ? hh('favorites.remove', 'Rimuovi dai preferiti')
                  : hh('favorites.add', 'Aggiungi ai preferiti')
              }: ${leagueName}`}
              accessibilityState={{ selected: isFavorite }}
              hitSlop={HIT_SLOP.SMALL}
              onPress={() => onToggleFavorite(id)}
              style={styles.actionButton}
              testID={`favorite-toggle-${id}`}
            >
              <Star
                size={21}
                color={isFavorite ? theme.colors.accent : theme.colors.textSecondary}
                fill={isFavorite ? theme.colors.accent : 'transparent'}
              />
            </Pressable>
          </View>
        );
      })}
    </View>
  );
}
