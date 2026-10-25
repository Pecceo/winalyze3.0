import { ChevronRight, Shield, Trophy, UserRound } from 'lucide-react-native';
import React from 'react';
import { Keyboard, Pressable, SectionList, StyleSheet, Text, View } from 'react-native';

import { Image } from '@/shared/components/SafeImage';
import { getLocale } from '@/src/core/i18n';
import { translateCountryNameByLocale } from '@/src/shared/i18n/country';
import { isHttpUrl } from '@/src/shared/utils/url';

import { hh } from '../i18n/register';
import type { SearchResult } from '../types';

import { searchColors } from './searchAppearance';

interface Props {
  items: SearchResult[];
  onPressItem: (item: SearchResult) => void;
  emptyLabel?: string;
}

export function SearchResultsList({ items, onPressItem, emptyLabel }: Props) {
  const categories = [
    { type: 'league', label: hh('search.tabs.leagues', 'Campionati') },
    { type: 'team', label: hh('search.tabs.teams', 'Squadre') },
    { type: 'player', label: hh('search.tabs.players', 'Giocatori') },
  ];
  const sections = categories
    .map((category) => ({
      title: category.label,
      data: items.filter((item) => item.type === category.type),
    }))
    .filter((section) => section.data.length);
  return (
    <SectionList
      style={styles.list}
      sections={sections}
      keyExtractor={(item) => `${item.type}-${item.id}`}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      onScrollBeginDrag={Keyboard.dismiss}
      stickySectionHeadersEnabled={false}
      contentContainerStyle={styles.content}
      ListEmptyComponent={
        <Text style={styles.empty}>
          {emptyLabel ?? hh('search.noResults', 'Nessun risultato trovato')}
        </Text>
      }
      renderSectionHeader={({ section }) => (
        <Text style={styles.heading}>
          {section.title} ({section.data.length})
        </Text>
      )}
      renderItem={({ item }) => (
        <Pressable
          accessibilityRole="button"
          onPress={() => onPressItem(item)}
          testID={`home.searchResult.${item.type}.${item.id}`}
          style={styles.row}
        >
          {isHttpUrl(item.image) ? (
            <Image
              source={{ uri: item.image }}
              style={
                item.type === 'player'
                  ? styles.portrait
                  : item.type === 'team'
                    ? styles.teamLogo
                    : styles.logo
              }
              contentFit="contain"
            />
          ) : (
            <View style={styles.fallback}>
              {item.type === 'league' ? (
                <Trophy size={24} color={searchColors.accent} />
              ) : item.type === 'team' ? (
                <Shield size={24} color={searchColors.accent} />
              ) : (
                <UserRound size={24} color={searchColors.accent} />
              )}
            </View>
          )}
          <View style={styles.copy}>
            <Text style={styles.name} numberOfLines={1}>
              {item.name}
            </Text>
            <View style={styles.subtitle}>
              {isHttpUrl(item.countryFlag) ? (
                <Image source={{ uri: item.countryFlag }} style={styles.flag} contentFit="cover" />
              ) : null}
              <Text style={styles.detail} numberOfLines={1}>
                {item.type === 'player'
                  ? item.teamName
                  : translateCountryNameByLocale(
                      item.countryName ?? hh('countries.unknown', 'Nazione sconosciuta'),
                      getLocale(),
                    )}
              </Text>
            </View>
          </View>
          <ChevronRight size={18} color={searchColors.chevron} />
        </Pressable>
      )}
    />
  );
}

const styles = StyleSheet.create({
  content: { paddingBottom: 24, paddingHorizontal: 16 },
  copy: { flex: 1, gap: 4 },
  detail: { color: searchColors.muted, flex: 1, fontSize: 12 },
  empty: { color: searchColors.muted, fontSize: 13, padding: 20, textAlign: 'center' },
  fallback: { alignItems: 'center', height: 36, justifyContent: 'center', width: 36 },
  flag: { borderRadius: 3, height: 12, width: 18 },
  heading: {
    color: searchColors.heading,
    fontSize: 14,
    fontWeight: '600',
    paddingBottom: 8,
    paddingTop: 16,
  },
  list: { flex: 1 },
  logo: { backgroundColor: searchColors.text, borderRadius: 8, height: 36, width: 36 },
  name: { color: searchColors.text, fontSize: 14, fontWeight: '600' },
  portrait: { borderRadius: 18, height: 36, width: 36 },
  row: {
    alignItems: 'center',
    backgroundColor: searchColors.surface,
    borderColor: searchColors.border,
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 12,
    marginBottom: 4,
    minHeight: 62,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  subtitle: { alignItems: 'center', flexDirection: 'row', gap: 6 },
  teamLogo: { borderRadius: 8, height: 36, width: 36 },
});
