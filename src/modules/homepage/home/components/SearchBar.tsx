// File: src/modules/homepage/home/components/SearchBar.tsx
// Descrizione: Barra di ricerca Home con risultati e recenti.

import { useRouter } from 'expo-router';
import { Search, X } from 'lucide-react-native';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Keyboard, View, useWindowDimensions } from 'react-native';
import type { ViewStyle } from 'react-native';
import { IconButton, Searchbar } from 'react-native-paper';

import { track } from '@/src/core/analytics';
import { isHomeSearchEnabled } from '@/src/core/flags';
import { logger } from '@/src/core/logger/logger';

import { SEARCH } from '../constants';
import { useHomeTokens } from '../hooks/useHomeTokens';
import { hh } from '../i18n/register';
import { addRecent, clearRecents, loadRecents } from '../lib/recents';
import type { SearchResult, SearchStatus } from '../types';

import { SearchBarOverlay, type SearchOverlayMode } from './SearchBarOverlay';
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
  const { width: screenWidth, height: screenHeight } = useWindowDimensions();
  const { inputStyle, searchBarStyle, themedStyles } = useSearchBarStyles(theme, layout);
  const [focused, setFocused] = useState(false);
  const [recents, setRecents] = useState<string[]>([]);
  const anchorRef = useRef<View | null>(null);
  const [anchor, setAnchor] = useState({ x: 0, y: 0, width: 0, height: 0 });

  const renderSearchIcon = () => (
    <Search size={layout.searchIconSize} color={theme.colors.searchPillText} />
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

  const measureAnchor = useCallback(() => {
    anchorRef.current?.measureInWindow((x, y, width, height) => {
      setAnchor({ x, y, width, height });
    });
  }, []);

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
      else if (item.type === 'referee') router.push(`/referee/${item.id}`);
      else router.push(`/player/${item.id}`);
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
      if (searchQuery.length === 0 || searching) return null;

      return (
        <IconButton
          icon={() => (
            <X size={Math.max(layout.searchIconSize + 6, 24)} color={theme.colors.searchPillText} />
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
      theme.colors.searchPillText,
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

  const overlayLeft = anchor.width > 0 ? anchor.x : layout.pagePadding;
  const overlayWidth =
    anchor.width > 0 ? anchor.width : Math.max(0, screenWidth - layout.pagePadding * 2);
  const overlayTop = anchor.height > 0 ? anchor.y + anchor.height + theme.spacing.sm : 0;
  const overlayBlurTop = Math.max(overlayTop - theme.spacing.sm, 0);
  const overlayMaxHeight = Math.max(
    0,
    Math.min(layout.searchResultsMaxHeight, screenHeight - overlayTop - theme.spacing.xl),
  );

  const overlayBlurStyle = useMemo<ViewStyle>(() => ({ top: overlayBlurTop }), [overlayBlurTop]);
  const overlayBackdropStyle = useMemo<ViewStyle>(
    () => ({ top: overlayBlurTop }),
    [overlayBlurTop],
  );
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

  const handleOverlayDismiss = useCallback(() => {
    Keyboard.dismiss();
    setFocused(false);
  }, []);

  return (
    <View>
      <View ref={anchorRef} style={themedStyles.row} onLayout={measureAnchor}>
        <Searchbar
          value={searchQuery}
          onChangeText={handleChangeText}
          placeholder={hh('search.placeholder', 'Cerca squadre, giocatori o arbitri')}
          placeholderTextColor={theme.colors.searchPillPlaceholder}
          loading={searching}
          icon={renderSearchIcon}
          right={renderRightAdornment}
          style={searchBarStyle}
          inputStyle={inputStyle}
          testID="home-search-input"
          accessibilityRole="search"
          accessibilityLabel={hh('search.accessibilityLabel', 'Cerca squadre, giocatori o arbitri')}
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

      {overlayMode ? (
        <SearchBarOverlay
          backdropStyle={[themedStyles.overlayBackdrop, overlayBackdropStyle]}
          blurStyle={overlayBlurStyle}
          containerStyle={[themedStyles.overlayContainer, overlayContainerStyle]}
          dismissStyle={overlayDismissStyle}
          errorMessage={searchErrorMessage}
          fillStyle={themedStyles.overlayFill}
          isSlow={isSlow}
          mode={overlayMode}
          onClearRecents={handleClearAll}
          onDismiss={handleOverlayDismiss}
          onRecentPress={handleRecentPress}
          onResultPress={handleResultPress}
          recents={recents}
          results={searchResults}
          rootStyle={themedStyles.overlayRoot}
          surfaceStyle={themedStyles.overlaySurface}
          tint={theme.mode === 'dark' ? 'dark' : 'light'}
        />
      ) : null}
    </View>
  );
};
