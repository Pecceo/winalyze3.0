import { useRouter } from 'expo-router';
import React from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { HOMEPAGE_UI_TOKENS } from '@/modules/homepage/shared';
import { SearchBar } from '@/modules/homepage/shared/search-bar/components/SearchBar';
import { useSearch } from '@/modules/homepage/shared/search-bar/hooks/useSearch';
import { Image } from '@/shared/components/SafeImage';

interface HeaderProps {
  showSearchBar?: boolean;
}

const Header = ({ showSearchBar = true }: HeaderProps) => {
  const router = useRouter();

  const { searchQuery, setSearchQuery, searchResults, searching, performSearch, clearSearch } =
    useSearch();

  return (
    <View>
      <SafeAreaView edges={['top']}>
        <View
          style={[
            styles.container,
            showSearchBar ? styles.containerWithSearch : styles.containerNoSearch,
          ]}
        >
          {/* Account Button - Top Right */}
          {showSearchBar && (
            <TouchableOpacity
              onPress={() => router.push('/homepage/account')}
              style={styles.accountButton}
            >
              <Image
                source={{ uri: HOMEPAGE_UI_TOKENS.icons.header.account }}
                style={styles.accountIcon}
                contentFit="contain"
              />
            </TouchableOpacity>
          )}

          {/* Logo */}
          <View style={styles.logoContainer}>
            <Image
              source={{ uri: HOMEPAGE_UI_TOKENS.icons.header.logo }}
              style={styles.logoImage}
              contentFit="contain"
            />
          </View>

          {/* Search Bar */}
          {showSearchBar && (
            <View style={styles.searchWrapper}>
              <SearchBar
                searchQuery={searchQuery}
                onSearchChange={setSearchQuery}
                onSearch={performSearch}
                searchResults={searchResults}
                searching={searching}
                onClear={clearSearch}
              />
            </View>
          )}
        </View>
      </SafeAreaView>
    </View>
  );
};

export default Header;

// Styles estratti per ridurre lint su inline styles
const COLORS = HOMEPAGE_UI_TOKENS.colors;
const styles = StyleSheet.create({
  accountButton: {
    backgroundColor: COLORS.header.accountButtonBgOverlay,
    borderColor: COLORS.header.accountButtonBorder,
    borderRadius: 20,
    borderWidth: 1,
    padding: 0,
    position: 'absolute',
    right: 16,
    top: 15,
    zIndex: 10,
  },
  accountIcon: { height: 32, tintColor: COLORS.header.iconTint, width: 32 },
  container: { paddingTop: 10, position: 'relative' },
  containerNoSearch: { paddingBottom: 16 },
  containerWithSearch: { paddingBottom: 24 },
  logoContainer: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'center',
    marginBottom: 24,
    paddingHorizontal: 16,
  },
  logoImage: { height: 100, width: 230 },
  searchWrapper: { paddingHorizontal: 16 },
});

/**
 * NOTA
 * Questo file definisce l’header “legacy” usato dalle schermate in `app/**` (Expo Router).
 *
 * Responsabilità:
 * - Mostra il logo (icona/URI presi da `HOMEPAGE_UI_TOKENS`).
 * - (Opzionale) mostra il bottone account in alto a destra e naviga a `/account`.
 * - (Opzionale) mostra la barra di ricerca e gestisce lo stato di ricerca tramite `useSearch()`.
 *
 * Dipendenze principali:
 * - Routing: `useRouter()` da `expo-router`.
 * - UI tokens: `HOMEPAGE_UI_TOKENS` da `@/modules/homepage/shared`.
 * - Search: `SearchBar` e `useSearch` in `src/modules/homepage/shared/search-bar/**`.
 *
 * Configurazione:
 * - `showSearchBar` (default: true) abilita/disabilita bottone account + search bar e adatta i padding.
 *
 * Dove viene usato:
 * - Tipicamente importato da pagine come `app/homepage/index.tsx`.
 */
