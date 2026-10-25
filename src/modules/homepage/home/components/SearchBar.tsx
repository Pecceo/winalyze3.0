// File: src/modules/homepage/home/components/SearchBar.tsx
// Descrizione: Barra di ricerca Home con risultati e recenti.

import { useRouter } from 'expo-router';
import { ArrowLeft, Search, X } from 'lucide-react-native';
import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  View,
} from 'react-native';
import { IconButton, Searchbar } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { leagueEntryHref } from '@/shared/navigation/detailRoutes';
import { track } from '@/src/core/analytics';
import { isHomeSearchEnabled } from '@/src/core/flags';
import { logger } from '@/src/core/logger/logger';

import { SEARCH } from '../constants';
import { useHomeTokens } from '../hooks/useHomeTokens';
import { hh } from '../i18n/register';
import { addRecent, clearRecents, loadRecents } from '../lib/recents';
import type { SearchResult, SearchStatus } from '../types';

import { searchColors } from './searchAppearance';
import { SearchOverlayContent, type SearchOverlayMode } from './SearchBarOverlay';
import { useSearchBarStyles } from './useSearchBarStyles';

function resolveOverlayMode({
  enabled,
  focused,
  query,
  recentCount,
  resultCount,
  status,
}: {
  enabled: boolean;
  focused: boolean;
  query: string;
  recentCount: number;
  resultCount: number;
  status: SearchStatus;
}): SearchOverlayMode | null {
  if (!focused) return null;
  if (query.length === 0) return recentCount > 0 ? 'recents' : null;
  if (query.trim().length < SEARCH.MIN_CHARS) return 'hint';
  if (!enabled) return null;
  if (status === 'loading') return 'searching';
  if (status === 'error' && resultCount > 0) return 'results';
  if (status === 'error') return 'error';
  if (status === 'empty') return 'empty';
  if (status === 'success' && resultCount > 0) return 'results';
  return null;
}

interface SearchBarProps {
  searchQuery: string;
  onSearchChange: (text: string) => void;
  onSearch: (query: string) => void;
  searchResults: SearchResult[];
  searchStatus: SearchStatus;
  searchErrorMessage: string | null;
  searching: boolean;
  isSlow?: boolean;
  onClear: () => void;
}

export const SearchBar = ({
  searchQuery,
  onSearchChange,
  onSearch,
  searchResults,
  searchStatus,
  searchErrorMessage,
  searching,
  isSlow,
  onClear,
}: SearchBarProps) => {
  const router = useRouter();
  const { theme, layout } = useHomeTokens();
  const insets = useSafeAreaInsets();
  const [focused, setFocused] = useState(false);
  const { inputStyle, searchBarStyle, themedStyles } = useSearchBarStyles(theme, layout, focused);
  const [recents, setRecents] = useState<string[]>([]);

  const renderSearchIcon = () => (
    <Search size={layout.searchIconSize} color={theme.colors.textSecondary} />
  );

  useEffect(() => {
    if (!focused || searchQuery.length > 0) {
      return;
    }

    let active = true;
    void (async () => {
      const nextRecents = await loadRecents();
      if (active) {
        setRecents(nextRecents);
      }
    })();

    return () => {
      active = false;
    };
  }, [focused, searchQuery]);

  const handleResultPress = useCallback(
    (item: SearchResult) => {
      logger.info('homepage.home', 'search:result:pressed', { type: item.type, id: item.id });
      track('Homepage.Home.Search.ResultPressed', { type: item.type, id: item.id });
      const query = searchQuery.trim();
      if (query.length >= SEARCH.MIN_CHARS) {
        void addRecent(query);
        setRecents((prev) =>
          [query, ...prev.filter((x) => x.toLowerCase() !== query.toLowerCase())].slice(
            0,
            SEARCH.RECENTS_MAX,
          ),
        );
      }
      if (item.type === 'league') router.push(leagueEntryHref(item.id));
      else if (item.type === 'team') router.push(`/team/${item.id}`);
      else if (item.type === 'player') router.push(`/player/${item.id}`);
      onClear();
      setFocused(false);
    },
    [router, onClear, searchQuery],
  );

  const handleChangeText = useCallback(
    (text: string) => {
      onSearchChange(text);
      if (text.length === 0) {
        onClear();
        return;
      }

      if (!isHomeSearchEnabled()) {
        logger.warn('homepage.home', 'search:disabled');
        return;
      }

      const normalizedLength = text.trim().length;
      if (normalizedLength >= SEARCH.MIN_CHARS) {
        logger.info('homepage.home', 'search:submitted', { queryLength: normalizedLength });
        track('Homepage.Home.Search.Submitted', { queryLength: normalizedLength });
      }

      onSearch(text);
    },
    [onSearchChange, onSearch, onClear],
  );

  const handleSubmit = useCallback(() => {
    const query = searchQuery.trim();
    if (query.length < SEARCH.MIN_CHARS) return;
    if (!isHomeSearchEnabled()) {
      logger.warn('homepage.home', 'search:disabled');
      return;
    }
    void addRecent(query);
    setRecents((prev) =>
      [query, ...prev.filter((x) => x.toLowerCase() !== query.toLowerCase())].slice(
        0,
        SEARCH.RECENTS_MAX,
      ),
    );
    onSearch(query);
  }, [onSearch, searchQuery]);

  const renderRightAdornment = useCallback(
    ({ style, testID }: { color: string; style: { marginRight: number }; testID: string }) => {
      if (searching)
        return (
          <ActivityIndicator
            size={20}
            color={searchColors.neon}
            style={style}
            testID="home-search-loading"
          />
        );
      if (searchQuery.length === 0) return null;

      return (
        <IconButton
          icon={() => (
            <X size={Math.max(layout.searchIconSize + 6, 24)} color={theme.colors.textSecondary} />
          )}
          onPress={onClear}
          accessibilityLabel={hh('search.clearLabel', 'Cancella ricerca')}
          testID={`${testID}-clear`}
          style={[style, themedStyles.clearButton]}
          rippleColor={theme.colors.glassOverlay}
        />
      );
    },
    [
      layout.searchIconSize,
      onClear,
      searchQuery.length,
      searching,
      theme.colors.glassOverlay,
      theme.colors.textSecondary,
      themedStyles.clearButton,
    ],
  );

  const overlayMode = resolveOverlayMode({
    enabled: isHomeSearchEnabled(),
    focused,
    query: searchQuery,
    recentCount: recents.length,
    resultCount: searchResults.length,
    status: searchStatus,
  });

  const handleClearAll = useCallback(() => {
    void clearRecents();
    setRecents([]);
  }, []);

  const handleRecentPress = useCallback(
    (q: string) => {
      onSearchChange(q);
      if (isHomeSearchEnabled()) {
        track('Homepage.Home.Search.RecentSelected', { queryLength: q.length });
        void addRecent(q);
        setRecents((prev) =>
          [q, ...prev.filter((x) => x.toLowerCase() !== q.toLowerCase())].slice(
            0,
            SEARCH.RECENTS_MAX,
          ),
        );
        onSearch(q);
      }
    },
    [onSearchChange, onSearch],
  );

  const handleOverlayDismiss = useCallback(() => {
    Keyboard.dismiss();
    setFocused(false);
  }, []);

  const placeholder = hh('search.placeholder', 'Cerca campionati, squadre, giocatori…');

  const input = (inPage: boolean) => (
    <Searchbar
      value={searchQuery}
      onChangeText={handleChangeText}
      placeholder={placeholder}
      placeholderTextColor={theme.colors.textMuted}
      loading={false}
      icon={renderSearchIcon}
      right={inPage || !focused ? renderRightAdornment : () => null}
      style={inPage ? pageStyles.search : searchBarStyle}
      inputStyle={inPage ? pageStyles.input : inputStyle}
      autoFocus={inPage}
      onTouchStart={(event) => event.stopPropagation()}
      multiline={false}
      maxFontSizeMultiplier={1.2}
      testID="home-search-input"
      accessibilityRole="search"
      accessibilityLabel={hh('search.accessibilityLabel', 'Cerca campionati, squadre e giocatori')}
      maxLength={SEARCH.QUERY_MAX_LEN}
      returnKeyType="search"
      onSubmitEditing={handleSubmit}
      onFocus={() => setFocused(true)}
      onPressIn={() => setFocused(true)}
      elevation={0}
    />
  );
  return (
    <View>
      <View style={themedStyles.row}>{input(false)}</View>
      <Modal visible={focused} animationType="slide" onRequestClose={handleOverlayDismiss}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={[pageStyles.page, { paddingTop: insets.top, paddingBottom: insets.bottom }]}
          onTouchStart={Keyboard.dismiss}
        >
          <View style={pageStyles.header}>
            <Pressable
              onPress={handleOverlayDismiss}
              accessibilityRole="button"
              accessibilityLabel={hh('search.back', 'Indietro')}
              style={pageStyles.back}
            >
              <ArrowLeft size={24} color={searchColors.text} />
            </Pressable>
            {input(true)}
          </View>
          <SearchOverlayContent
            errorMessage={searchErrorMessage}
            isSlow={isSlow}
            mode={overlayMode ?? 'recents'}
            onClearRecents={handleClearAll}
            onRecentPress={handleRecentPress}
            onResultPress={handleResultPress}
            recents={recents}
            results={searchResults}
          />
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
};

const pageStyles = StyleSheet.create({
  back: { alignItems: 'center', height: 44, justifyContent: 'center', width: 36 },
  header: { alignItems: 'center', flexDirection: 'row', gap: 4, padding: 12 },
  input: { color: searchColors.text, fontSize: 13, minHeight: 44, paddingVertical: 0 },
  page: { backgroundColor: searchColors.background, flex: 1 },
  search: {
    backgroundColor: searchColors.input,
    borderColor: searchColors.inputBorder,
    borderRadius: 24,
    borderWidth: 1,
    flex: 1,
    height: 44,
  },
});
