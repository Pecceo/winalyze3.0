import { BlurView } from 'expo-blur';
import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';
import { Portal, Surface } from 'react-native-paper';

import { SEARCH } from '../constants';
import { hh } from '../i18n/register';
import type { SearchResult } from '../types';

import { RecentSearchesList } from './RecentSearchesList';
import { SearchResultsList } from './SearchResultsList';

export type SearchOverlayMode = 'results' | 'searching' | 'error' | 'empty' | 'hint' | 'recents';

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

function SearchOverlayContent({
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
  if (mode === 'results') {
    return <SearchResultsList items={results} onPressItem={onResultPress} />;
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

  return <SearchResultsList items={[]} onPressItem={() => undefined} emptyLabel={emptyLabel} />;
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
          <BlurView
            intensity={40}
            tint={tint}
            style={StyleSheet.absoluteFill}
            pointerEvents="none"
          />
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
