// File: src/modules/homepage/home/components/LeaguesHeader.tsx
// Descrizione: Header riusabile con SearchBar per schermata Home (legacy).

import React, { memo } from 'react';
import { View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { isHomeSearchEnabled } from '@/src/core/flags';

import { useHomeTokens } from '../hooks/useHomeTokens';
import type { SearchResult, SearchStatus } from '../types';

import { SearchBar } from './SearchBar';

interface LeaguesHeaderProps {
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  performSearch: (q: string) => void;
  searchResults: SearchResult[];
  searchStatus: SearchStatus;
  searchErrorMessage: string | null;
  searching: boolean;
  isSlow?: boolean;
  clearSearch: () => void;
}

export const LeaguesHeader = memo(function LeaguesHeader({
  searchQuery,
  setSearchQuery,
  performSearch,
  searchResults,
  searchStatus,
  searchErrorMessage,
  searching,
  isSlow,
  clearSearch,
}: LeaguesHeaderProps) {
  const { layout } = useHomeTokens();
  const headerContainerStyle = {
    paddingHorizontal: layout.pagePadding,
    paddingVertical: layout.headerGap,
  } as const;

  return (
    <View accessibilityRole="header" testID="home-header">
      <SafeAreaView edges={['top']}>
        <View style={headerContainerStyle}>
          {isHomeSearchEnabled() && (
            <SearchBar
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              onSearch={performSearch}
              searchResults={searchResults}
              searchStatus={searchStatus}
              searchErrorMessage={searchErrorMessage}
              searching={searching}
              isSlow={isSlow}
              onClear={clearSearch}
            />
          )}
        </View>
      </SafeAreaView>
    </View>
  );
});
