// File: src/modules/homepage/home/components/SearchBar.tsx
// Descrizione: Barra di ricerca Home con risultati e recenti.

import { BlurView } from 'expo-blur';
import { useRouter } from 'expo-router';
import { Search, X } from 'lucide-react-native';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Keyboard, Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import type { TextStyle, ViewStyle } from 'react-native';
import { Portal, Searchbar, Surface } from 'react-native-paper';

import { track } from '@/src/core/analytics';
import { isHomeSearchEnabled } from '@/src/core/flags';
import { logger } from '@/src/core/logger/logger';

import { SEARCH } from '../constants';
import { useHomeTokens } from '../hooks/useHomeTokens';
import { hh } from '../i18n/register';
import { addRecent, clearRecents, loadRecents } from '../lib/recents';
import type { SearchResult } from '../types';

import { RecentSearchesList } from './RecentSearchesList';
import { SearchResultsList } from './SearchResultsList';

interface SearchBarProps {
  searchQuery: string;
  onSearchChange: (text: string) => void;
  onSearch: (query: string) => void;
  searchResults: SearchResult[];
  searching: boolean;
  isSlow?: boolean;
  onClear: () => void;
}

export const SearchBar = ({
  searchQuery,
  onSearchChange,
  onSearch,
  searchResults,
  searching,
  isSlow,
  onClear,
}: SearchBarProps) => {
  const router = useRouter();
  const { theme, layout } = useHomeTokens();
  const { width: screenWidth, height: screenHeight } = useWindowDimensions();
  const [focused, setFocused] = useState(false);
  const [recents, setRecents] = useState<string[]>([]);
  const anchorRef = useRef<View | null>(null);
  const [anchor, setAnchor] = useState({ x: 0, y: 0, width: 0, height: 0 });

  const renderSearchIcon = () => (
    <Search size={layout.searchIconSize} color={theme.colors.searchPillText} />
  );
  const renderClearIcon = () => <X size={layout.searchIconSize} color={theme.colors.searchPillText} />;

  useEffect(() => {
    if (focused && searchQuery.length === 0) {
      loadRecents()
        .then(setRecents)
        .catch(() => setRecents([]));
    }
  }, [focused, searchQuery]);

  const measureAnchor = useCallback(() => {
    anchorRef.current?.measureInWindow((x, y, width, height) => {
      setAnchor({ x, y, width, height });
    });
  }, []);

  useEffect(() => {
    if (focused) {
      requestAnimationFrame(measureAnchor);
    }
  }, [focused, measureAnchor]);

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
      if (item.type === 'team') router.push(`/team/${item.id}`);
      else if (item.type === 'player') router.push(`/player/${item.id}`);
      else if (item.type === 'referee') router.push(`/referee/${item.id}`);
      onClear();
      setFocused(false);
    },
    [router, onClear, searchQuery],
  );

  const handleChangeText = useCallback(
    (text: string) => {
      onSearchChange(text);
      if (text.length >= SEARCH.MIN_CHARS) {
        if (isHomeSearchEnabled()) {
          logger.info('homepage.home', 'search:submitted', { queryLength: text.length });
          track('Homepage.Home.Search.Submitted', { queryLength: text.length });
          onSearch(text);
        } else {
          logger.warn('homepage.home', 'search:disabled');
        }
      } else if (text.length === 0) {
        onClear();
      }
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

  const themedStyles = useMemo(() => {
    const next: {
      input: TextStyle;
      overlayBackdrop: ViewStyle;
      overlayContainer: ViewStyle;
      overlayFill: ViewStyle;
      overlayRoot: ViewStyle;
      overlaySurface: ViewStyle;
      row: ViewStyle;
      searchbar: ViewStyle;
    } = {
      input: {
        paddingLeft: 0,
        paddingVertical: 0,
      },
      overlayBackdrop: {
        backgroundColor: theme.colors.black,
        opacity: 0.2,
        ...StyleSheet.absoluteFillObject,
      },
      overlayContainer: {
        borderColor: theme.colors.glassBorder,
        borderRadius: theme.radius.lg,
        borderWidth: StyleSheet.hairlineWidth,
        overflow: 'hidden',
        position: 'absolute',
        zIndex: 2,
      },
      overlayFill: {
        backgroundColor: theme.colors.glassOverlay,
        borderRadius: theme.radius.lg,
        ...StyleSheet.absoluteFillObject,
      },
      overlayRoot: {
        ...StyleSheet.absoluteFillObject,
      },
      overlaySurface: { backgroundColor: theme.colors.transparent },
      row: { alignItems: 'center', flexDirection: 'row' },
      searchbar: {
        flex: 1,
      },
    };

    return next;
  }, [theme]);

  const searchBarStyle = useMemo(
    () => [
      themedStyles.searchbar,
      {
        backgroundColor: theme.colors.searchPill,
        borderRadius: theme.radius.pill,
        height: layout.searchHeight,
        minHeight: layout.searchHeight,
      },
    ],
    [themedStyles, theme.colors.searchPill, theme.radius.pill, layout.searchHeight],
  );

  const inputStyle = useMemo(() => {
    const textStyle: TextStyle = {
      color: theme.colors.searchPillText,
      fontFamily: theme.textVariants.search.fontFamily,
      fontSize: theme.textVariants.search.fontSize,
      height: layout.searchHeight,
      includeFontPadding: false,
      textAlignVertical: 'center',
    };
    return [themedStyles.input, textStyle];
  }, [themedStyles, theme, layout.searchHeight]);

  const showResults =
    searchResults.length > 0 &&
    searchQuery.length >= SEARCH.MIN_CHARS &&
    isHomeSearchEnabled();
  const showSearching =
    searching &&
    searchResults.length === 0 &&
    searchQuery.length >= SEARCH.MIN_CHARS &&
    isHomeSearchEnabled();
  const showNoResults =
    !searching &&
    searchResults.length === 0 &&
    searchQuery.length >= SEARCH.MIN_CHARS &&
    isHomeSearchEnabled();
  const showHint = searchQuery.length > 0 && searchQuery.length < SEARCH.MIN_CHARS;
  const showRecents = focused && searchQuery.length === 0 && recents.length > 0;
  const showOverlay = focused && (showResults || showSearching || showNoResults || showHint || showRecents);

  const overlayLeft = anchor.width > 0 ? anchor.x : layout.pagePadding;
  const overlayWidth =
    anchor.width > 0 ? anchor.width : Math.max(0, screenWidth - layout.pagePadding * 2);
  const overlayTop =
    anchor.height > 0 ? anchor.y + anchor.height + theme.spacing.sm : 0;
  const overlayBlurTop = Math.max(overlayTop - theme.spacing.sm, 0);
  const overlayMaxHeight = Math.max(
    0,
    Math.min(layout.searchResultsMaxHeight, screenHeight - overlayTop - theme.spacing.xl),
  );

  const overlayBlurStyle = useMemo<ViewStyle>(() => ({ top: overlayBlurTop }), [overlayBlurTop]);
  const overlayBackdropStyle = useMemo<ViewStyle>(() => ({ top: overlayBlurTop }), [overlayBlurTop]);
  const overlayDismissStyle = useMemo<ViewStyle>(
    () => ({
      top: overlayBlurTop,
      zIndex: 1,
    }),
    [overlayBlurTop],
  );
  const overlayContainerStyle = useMemo<ViewStyle>(
    () => ({
      left: overlayLeft,
      maxHeight: overlayMaxHeight,
      top: overlayTop,
      width: overlayWidth,
    }),
    [overlayLeft, overlayMaxHeight, overlayTop, overlayWidth],
  );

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

  return (
    <View>
      <View
        ref={anchorRef}
        style={themedStyles.row}
        onLayout={measureAnchor}
      >
        <Searchbar
          value={searchQuery}
          onChangeText={handleChangeText}
          placeholder={hh('search.placeholder', 'Cerca squadre, giocatori...')}
          placeholderTextColor={theme.colors.searchPillPlaceholder}
          loading={searching}
          icon={renderSearchIcon}
          clearIcon={searchQuery.length > 0 ? renderClearIcon : undefined}
          onClearIconPress={searchQuery.length > 0 ? onClear : undefined}
          style={searchBarStyle}
          inputStyle={inputStyle}
          testID="home-search-input"
          accessibilityRole="search"
          accessibilityLabel={hh('search.accessibilityLabel', 'Cerca squadre, giocatori')}
          maxLength={SEARCH.QUERY_MAX_LEN}
          returnKeyType="search"
          onSubmitEditing={handleSubmit}
          onFocus={() => {
            setFocused(true);
            requestAnimationFrame(measureAnchor);
          }}
          onBlur={() => setFocused(false)}
          elevation={0}
        />
      </View>

      {showOverlay && (
        <Portal>
          <View style={themedStyles.overlayRoot} pointerEvents="box-none">
            <BlurView
              intensity={18}
              tint={theme.mode === 'dark' ? 'dark' : 'light'}
              style={[StyleSheet.absoluteFill, overlayBlurStyle]}
              pointerEvents="none"
            />
            <View
              style={[themedStyles.overlayBackdrop, overlayBackdropStyle]}
              pointerEvents="none"
            />
            <Pressable
              style={[StyleSheet.absoluteFill, overlayDismissStyle]}
              onPress={() => {
                Keyboard.dismiss();
                setFocused(false);
              }}
            />
            <View
              style={[themedStyles.overlayContainer, overlayContainerStyle]}
            >
              <BlurView
                intensity={40}
                tint={theme.mode === 'dark' ? 'dark' : 'light'}
                style={StyleSheet.absoluteFill}
                pointerEvents="none"
              />
              <View style={themedStyles.overlayFill} pointerEvents="none" />
              <Surface style={themedStyles.overlaySurface}>
                {showResults && (
                  <SearchResultsList items={searchResults} onPressItem={handleResultPress} />
                )}
                {showSearching && (
                  <SearchResultsList
                    items={[]}
                    onPressItem={() => undefined}
                    emptyLabel={
                      isSlow
                        ? hh(
                            'search.searchingSlow',
                            'Ricerca in corso, potrebbe volerci qualche secondo...',
                          )
                        : hh('search.searching', 'Ricerca in corso...')
                    }
                  />
                )}
                {showNoResults && (
                  <SearchResultsList
                    items={[]}
                    onPressItem={() => undefined}
                    emptyLabel={hh('search.noResults', 'Nessun risultato trovato')}
                  />
                )}
                {showHint && (
                  <SearchResultsList
                    items={[]}
                    onPressItem={() => undefined}
                    emptyLabel={`${hh('search.minChars', 'Minimo caratteri')}: ${SEARCH.MIN_CHARS}`}
                  />
                )}
                {showRecents && (
                  <RecentSearchesList
                    items={recents}
                    onPressItem={handleRecentPress}
                    onClearAll={handleClearAll}
                    headerLabel={hh('search.recents', 'Ricerche recenti')}
                    clearLabel={hh('search.clearAll', 'Cancella tutto')}
                  />
                )}
              </Surface>
            </View>
          </View>
        </Portal>
      )}
    </View>
  );
};
