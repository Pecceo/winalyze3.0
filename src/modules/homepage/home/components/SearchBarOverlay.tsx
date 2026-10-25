import { BlurView } from 'expo-blur';
import React, { useState } from 'react';
import { Pressable, StyleSheet, Text as NativeText, View } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';
import { Portal, Surface } from 'react-native-paper';

import { Box, Text, useAppTheme } from '@/core/theme';

import { SEARCH } from '../constants';
import { hh } from '../i18n/register';
import type { SearchResult } from '../types';

import { RecentSearchesList } from './RecentSearchesList';
import { searchColors } from './searchAppearance';
import { SearchResultsList } from './SearchResultsList';

export type SearchOverlayMode = 'results' | 'searching' | 'error' | 'empty' | 'hint' | 'recents';

const styles = StyleSheet.create({
  tab: { alignItems: 'center', borderWidth: 1, flex: 1, justifyContent: 'center', minHeight: 36 },
  tabLabel: { fontSize: 11 },
  tabRow: { flexDirection: 'row' },
});

type SearchBarOverlayProps = {
  backdropStyle: StyleProp<ViewStyle>;
  blurStyle: StyleProp<ViewStyle>;
  containerStyle: StyleProp<ViewStyle>;
  dismissStyle: StyleProp<ViewStyle>;
  errorMessage: string | null;
  fillStyle: StyleProp<ViewStyle>;
  isSlow?: boolean;
  mode: SearchOverlayMode;
  onClearRecents: () => void;
  onDismiss: () => void;
  onRecentPress: (query: string) => void;
  onResultPress: (item: SearchResult) => void;
  recents: string[];
  results: SearchResult[];
  rootStyle: StyleProp<ViewStyle>;
  surfaceStyle: StyleProp<ViewStyle>;
  tint: 'dark' | 'light';
};

export function SearchOverlayContent({
  errorMessage,
  isSlow,
  mode,
  onClearRecents,
  onRecentPress,
  onResultPress,
  recents,
  results,
}: Pick<
  SearchBarOverlayProps,
  | 'errorMessage'
  | 'isSlow'
  | 'mode'
  | 'onClearRecents'
  | 'onRecentPress'
  | 'onResultPress'
  | 'recents'
  | 'results'
>) {
  const theme = useAppTheme();
  const [filter, setFilter] = useState<'all' | 'league' | 'team' | 'player'>('all');
  const tabs = [
    { value: 'all' as const, label: hh('search.tabs.all', 'Tutti') },
    { value: 'league' as const, label: hh('search.tabs.leagues', 'Campionati') },
    { value: 'team' as const, label: hh('search.tabs.teams', 'Squadre') },
    { value: 'player' as const, label: hh('search.tabs.players', 'Giocatori') },
  ];
  const filteredResults =
    filter === 'all' ? results : results.filter((item) => item.type === filter);
  const filters = (
    <View style={[styles.tabRow, { padding: theme.spacing.sm, gap: theme.spacing.xs }]}>
      {tabs.map((tab) => (
        <Pressable
          key={tab.value}
          accessibilityRole="tab"
          accessibilityState={{ selected: filter === tab.value }}
          onPress={() => setFilter(tab.value)}
          style={[
            styles.tab,
            {
              borderRadius: theme.radius.pill,
              borderColor: filter === tab.value ? searchColors.neon : searchColors.border,
              backgroundColor: filter === tab.value ? searchColors.selected : searchColors.surface,
            },
          ]}
        >
          <NativeText
            maxFontSizeMultiplier={1.2}
            numberOfLines={1}
            adjustsFontSizeToFit
            style={[
              styles.tabLabel,
              {
                color: filter === tab.value ? searchColors.selectedText : searchColors.muted,
              },
            ]}
          >
            {tab.label}
          </NativeText>
        </Pressable>
      ))}
    </View>
  );
  if (mode === 'results') {
    return (
      <>
        {filters}
        {errorMessage ? (
          <Box padding="md">
            <Text variant="caption" accessibilityRole="alert">
              {errorMessage}
            </Text>
          </Box>
        ) : null}
        <SearchResultsList
          key={filter}
          items={filteredResults}
          onPressItem={onResultPress}
          emptyLabel={hh('search.noResults', 'Nessun risultato trovato')}
        />
      </>
    );
  }
  if (mode === 'recents') {
    return (
      <RecentSearchesList
        items={recents}
        onPressItem={onRecentPress}
        onClearAll={onClearRecents}
        headerLabel={hh('search.recents', 'Ricerche recenti')}
        clearLabel={hh('search.clearAll', 'Cancella tutto')}
      />
    );
  }

  const emptyLabel =
    mode === 'searching'
      ? isSlow
        ? hh('search.searchingSlow', 'Ricerca in corso, potrebbe volerci qualche secondo...')
        : hh('search.searching', 'Ricerca in corso...')
      : mode === 'error'
        ? (errorMessage ?? hh('search.error', 'Non siamo riusciti a completare la ricerca.'))
        : mode === 'empty'
          ? hh('search.noResults', 'Nessun risultato trovato')
          : `${hh('search.minChars', 'Minimo caratteri')}: ${SEARCH.MIN_CHARS}`;

  return (
    <>
      {filters}
      <SearchResultsList items={[]} onPressItem={() => undefined} emptyLabel={emptyLabel} />
    </>
  );
}

export function SearchBarOverlay({
  backdropStyle,
  blurStyle,
  containerStyle,
  dismissStyle,
  errorMessage,
  fillStyle,
  isSlow,
  mode,
  onClearRecents,
  onDismiss,
  onRecentPress,
  onResultPress,
  recents,
  results,
  rootStyle,
  surfaceStyle,
  tint,
}: SearchBarOverlayProps) {
  return (
    <Portal>
      <View style={rootStyle} pointerEvents="box-none">
        <BlurView
          intensity={18}
          tint={tint}
          style={[StyleSheet.absoluteFill, blurStyle]}
          pointerEvents="none"
        />
        <View style={backdropStyle} pointerEvents="none" />
        <Pressable style={[StyleSheet.absoluteFill, dismissStyle]} onPress={onDismiss} />
        <View style={containerStyle}>
          <View style={fillStyle} pointerEvents="none" />
          <Surface style={surfaceStyle}>
            <SearchOverlayContent
              errorMessage={errorMessage}
              isSlow={isSlow}
              mode={mode}
              onClearRecents={onClearRecents}
              onRecentPress={onRecentPress}
              onResultPress={onResultPress}
              recents={recents}
              results={results}
            />
          </Surface>
        </View>
      </View>
    </Portal>
  );
}
