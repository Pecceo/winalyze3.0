// File: src/modules/homepage/home/components/CountryLeaguesAccordion.tsx
// Descrizione: Elenco nazioni collassabili con campionati e toggle preferiti.

import { useRouter } from 'expo-router';
import { ChevronDown, ChevronUp, Star } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import type { ImageStyle, TextStyle, ViewStyle } from 'react-native';

import { Text, useAppTheme } from '@/core/theme';
import { Image } from '@/shared/components/SafeImage';
import { leagueEntryHref } from '@/shared/navigation/detailRoutes';
import { getLocale } from '@/src/core/i18n';
import { translateCountryNameByLocale } from '@/src/shared/i18n/country';
import { filterVisibleLeagues } from '@/src/shared/utils/hiddenLeagues';
import { isHttpUrl } from '@/src/shared/utils/url';

import { HIT_SLOP } from '../constants';
import { hh } from '../i18n/register';
import type { League } from '../types';

type CountryGroup = {
  key: string;
  name: string;
  code?: string;
  flag?: string;
  leagues: League[];
};

function byLeagueNameAsc(a: League, b: League): number {
  const aName = (a.name ?? '').trim();
  const bName = (b.name ?? '').trim();
  if (aName && bName) {
    const cmp = aName.localeCompare(bName, undefined, { sensitivity: 'base' });
    if (cmp !== 0) return cmp;
  } else if (aName) {
    return -1;
  } else if (bName) {
    return 1;
  }

  return String(a.id).localeCompare(String(b.id));
}

function toCountryKey(league: League): string {
  if (typeof league.country_id === 'number') return `id:${league.country_id}`;
  const country = (league.country ?? '').trim();
  if (!country) return 'unknown';
  return `name:${country.toLowerCase()}`;
}

function sanitizeKeyForTestId(value: string): string {
  return value.replace(/[^a-zA-Z0-9_-]/g, '-');
}

export type CountryLeaguesAccordionProps = {
  leagues: League[];
  favoriteLeagueIds: string[];
  onToggleFavorite: (leagueId: string) => void;
};

export function CountryLeaguesAccordion({
  leagues,
  favoriteLeagueIds,
  onToggleFavorite,
}: CountryLeaguesAccordionProps) {
  const theme = useAppTheme();
  const router = useRouter();
  const locale = getLocale();
  const [expandedCountries, setExpandedCountries] = useState<Set<string>>(new Set());
  const favoriteLeagueIdSet = useMemo(
    () => new Set(favoriteLeagueIds.map((id) => String(id))),
    [favoriteLeagueIds],
  );
  const visibleLeagues = useMemo(() => filterVisibleLeagues(leagues), [leagues]);
  const unknownCountry = hh('countries.unknown', 'Nazione sconosciuta');

  const countryGroups = useMemo(() => {
    const groups = new Map<string, CountryGroup>();

    visibleLeagues.forEach((league) => {
      const key = toCountryKey(league);
      const countryName = (league.country ?? '').trim() || unknownCountry;
      const countryCode = (league.country_code ?? '').trim().toUpperCase() || undefined;
      const flag = isHttpUrl(league.flag) ? league.flag : undefined;
      const existing = groups.get(key);

      if (!existing) {
        groups.set(key, {
          key,
          name: countryName,
          code: countryCode,
          flag,
          leagues: [league],
        });
        return;
      }

      existing.leagues.push(league);
      if (!existing.flag && flag) existing.flag = flag;
      if (!existing.code && countryCode) existing.code = countryCode;
    });

    return Array.from(groups.values())
      .map((group) => ({
        ...group,
        leagues: [...group.leagues].sort(byLeagueNameAsc),
      }))
      .sort((a, b) =>
        translateCountryNameByLocale(a.name, locale, a.code).localeCompare(
          translateCountryNameByLocale(b.name, locale, b.code),
          undefined,
          { sensitivity: 'base' },
        ),
      );
  }, [locale, unknownCountry, visibleLeagues]);

  const styles = useMemo(() => {
    const next: {
      countryContainer: ViewStyle;
      countryHeader: ViewStyle;
      countryHeaderLeft: ViewStyle;
      countryName: TextStyle;
      emptyLabel: TextStyle;
      flag: ImageStyle;
      leagueContainer: ViewStyle;
      leagueLogo: ImageStyle;
      leagueName: TextStyle;
      leagueRow: ViewStyle;
      leagueRowPressable: ViewStyle;
      leagueTextWrap: ViewStyle;
      starButton: ViewStyle;
    } = {
      countryContainer: {
        backgroundColor: theme.colors.transparent,
        borderColor: theme.colors.border,
        borderRadius: theme.radius.lg,
        borderWidth: StyleSheet.hairlineWidth,
        marginBottom: theme.spacing.md,
        overflow: 'hidden',
      },
      countryHeader: {
        alignItems: 'center',
        flexDirection: 'row',
        justifyContent: 'space-between',
        paddingHorizontal: theme.spacing.md,
        paddingVertical: theme.spacing.md,
      },
      countryHeaderLeft: {
        alignItems: 'center',
        flex: 1,
        flexDirection: 'row',
      },
      countryName: {
        color: theme.colors.textPrimary,
        fontFamily: theme.fonts.bold,
        fontSize: theme.fontSizes.md,
      },
      emptyLabel: {
        color: theme.colors.textSecondary,
        fontFamily: theme.fonts.regular,
        fontSize: theme.fontSizes.sm,
        paddingHorizontal: theme.spacing.sm,
      },
      flag: {
        borderColor: theme.colors.border,
        borderRadius: theme.radius.sm,
        borderWidth: StyleSheet.hairlineWidth,
        height: 24,
        marginRight: theme.spacing.sm,
        width: 24,
      },
      leagueContainer: {
        borderTopColor: theme.colors.border,
        borderTopWidth: StyleSheet.hairlineWidth,
      },
      leagueLogo: {
        borderRadius: theme.radius.sm,
        height: 28,
        marginRight: theme.spacing.sm,
        width: 28,
      },
      leagueName: {
        color: theme.colors.textPrimary,
        fontFamily: theme.fonts.medium,
        fontSize: theme.fontSizes.sm,
      },
      leagueRow: {
        alignItems: 'center',
        flexDirection: 'row',
        paddingLeft: theme.spacing.md,
      },
      leagueRowPressable: {
        alignItems: 'center',
        flex: 1,
        flexDirection: 'row',
        minHeight: 48,
        paddingVertical: theme.spacing.sm,
      },
      leagueTextWrap: {
        flex: 1,
        minWidth: 0,
      },
      starButton: {
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: theme.spacing.md,
      },
    };
    return next;
  }, [theme]);

  if (countryGroups.length === 0) {
    return (
      <View>
        <Text style={styles.emptyLabel}>{hh('empty.title', 'Nessun campionato disponibile')}</Text>
      </View>
    );
  }

  return (
    <View>
      {countryGroups.map((group) => {
        const expanded = expandedCountries.has(group.key);
        const CountryIcon = expanded ? ChevronUp : ChevronDown;
        const countryName = translateCountryNameByLocale(group.name, locale, group.code);

        return (
          <View key={group.key} style={styles.countryContainer}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${hh('countries.toggle', 'Apri o chiudi nazione')}: ${countryName}`}
              accessibilityState={{ expanded }}
              onPress={() => {
                setExpandedCountries((prev) => {
                  const next = new Set(prev);
                  if (next.has(group.key)) next.delete(group.key);
                  else next.add(group.key);
                  return next;
                });
              }}
              style={styles.countryHeader}
              testID={`country-header-${sanitizeKeyForTestId(group.key)}`}
            >
              <View style={styles.countryHeaderLeft}>
                {group.flag ? (
                  <Image source={{ uri: group.flag }} style={styles.flag} contentFit="cover" />
                ) : (
                  <View style={styles.flag} />
                )}
                <View style={styles.leagueTextWrap}>
                  <Text numberOfLines={1} style={styles.countryName}>
                    {countryName}
                  </Text>
                </View>
              </View>
              <CountryIcon size={18} color={theme.colors.textPrimary} />
            </Pressable>

            {expanded && (
              <View style={styles.leagueContainer}>
                {group.leagues.map((league) => {
                  const id = String(league.id);
                  const leagueName =
                    (league.name ?? '').trim() || hh('unknown.league', 'Campionato');
                  const isFavorite = favoriteLeagueIdSet.has(id);
                  const leagueLogo =
                    isHttpUrl(league.logo) && league.logo
                      ? league.logo
                      : `https://api.dicebear.com/7.x/initials/png?seed=${encodeURIComponent(
                          leagueName,
                        )}`;

                  return (
                    <View key={id} style={styles.leagueRow}>
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={`${hh('card.open', 'Apri campionato')}: ${leagueName}`}
                        onPress={() => router.push(leagueEntryHref(id))}
                        style={styles.leagueRowPressable}
                        testID={`country-league-row-${id}`}
                      >
                        <Image
                          source={{ uri: leagueLogo }}
                          style={styles.leagueLogo}
                          contentFit="contain"
                        />
                        <View style={styles.leagueTextWrap}>
                          <Text numberOfLines={1} style={styles.leagueName}>
                            {leagueName}
                          </Text>
                        </View>
                      </Pressable>
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={`${
                          isFavorite
                            ? hh('favorites.remove', 'Rimuovi dai preferiti')
                            : hh('favorites.add', 'Aggiungi ai preferiti')
                        }: ${leagueName}`}
                        hitSlop={HIT_SLOP.SMALL}
                        onPress={() => onToggleFavorite(id)}
                        style={styles.starButton}
                        testID={`favorite-toggle-${id}`}
                      >
                        <Star
                          size={18}
                          color={isFavorite ? theme.colors.accent : theme.colors.textSecondary}
                          fill={isFavorite ? theme.colors.accent : 'transparent'}
                        />
                      </Pressable>
                    </View>
                  );
                })}
              </View>
            )}
          </View>
        );
      })}
    </View>
  );
}
