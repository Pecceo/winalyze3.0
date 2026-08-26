import { useRouter } from 'expo-router';
import { Search, X } from 'lucide-react-native';
import React from 'react';
import {
  ActivityIndicator,
  FlatList,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

import { Image } from '@/shared/components/SafeImage';

import type { SearchResult } from '../types';

const SEARCH_BAR_COLORS = {
  emptyText: '#E0E0E0',
  overlay: '#272C32',
  overlayShadow: '#000',
  primaryText: '#ffffff',
  resultDivider: 'rgba(255, 255, 255, 0.1)',
  searchFieldBg: 'rgba(255, 255, 255, 0.1)',
  searchFieldBorder: 'rgba(255, 255, 255, 0.2)',
  searchPlaceholder: 'rgba(255, 255, 255, 0.6)',
} as const;

const SEARCH_RESULTS_SHADOW_OFFSET = { width: 0, height: 2 } as const;

type SearchBarProps = {
  searchQuery: string;
  onSearchChange: (text: string) => void;
  onSearch: (query: string) => void;
  searchResults: SearchResult[];
  searching: boolean;
  onClear: () => void;
};

export const SearchBar = ({
  searchQuery,
  onSearchChange,
  onSearch,
  searchResults,
  searching,
  onClear,
}: SearchBarProps) => {
  const router = useRouter();

  const handleResultPress = (item: SearchResult) => {
    if (item.type === 'team') {
      router.push(`/team/${item.id}`);
    } else if (item.type === 'player') {
      router.push(`/player/${item.id}`);
    } else if (item.type === 'referee') {
      router.push(`/referee/${item.id}`);
    }
    onClear();
  };

  const renderResultType = (item: SearchResult) => {
    if (item.type === 'team') {
      return 'Squadra';
    }
    if (item.type === 'player') {
      return 'Giocatore';
    }
    return 'Arbitro';
  };

  return (
    <View>
      <View style={styles.controlsRow}>
        <View style={styles.searchInputContainer}>
          <Search size={20} color={SEARCH_BAR_COLORS.primaryText} />
          <TextInput
            style={styles.searchInput}
            placeholder="Cerca squadre, giocatori o arbitri..."
            placeholderTextColor={SEARCH_BAR_COLORS.searchPlaceholder}
            value={searchQuery}
            onChangeText={(text: string) => {
              onSearchChange(text);
              if (text.length >= 3) {
                onSearch(text);
              } else if (text.length === 0) {
                onClear();
              }
            }}
          />
          {searching ? (
            <ActivityIndicator
              size="small"
              color={SEARCH_BAR_COLORS.primaryText}
              style={styles.searchingIndicator}
            />
          ) : null}
          {searchQuery.length > 0 ? (
            <TouchableOpacity onPress={onClear} accessibilityLabel="Cancella ricerca">
              <X size={20} color={SEARCH_BAR_COLORS.primaryText} />
            </TouchableOpacity>
          ) : null}
        </View>

        <TouchableOpacity
          onPress={() => router.push('/compare')}
          style={styles.compareButton}
          accessibilityLabel="Confronta Squadre"
        >
          <Image
            source={{ uri: 'https://i.ibb.co/Z6VCmGG4/CONFRONTA-SQUADRE.png' }}
            style={styles.compareButtonImage}
            resizeMode="contain"
          />
        </TouchableOpacity>
      </View>

      {searchResults.length > 0 && searchQuery.length >= 3 ? (
        <View style={styles.resultsCard}>
          <FlatList
            data={searchResults}
            keyExtractor={(item: SearchResult) => `${item.type}-${item.id}`}
            renderItem={({ item, index }: { item: SearchResult; index: number }) => (
              <TouchableOpacity
                style={[
                  styles.resultRow,
                  index === searchResults.length - 1 ? styles.resultRowLast : null,
                ]}
                onPress={() => handleResultPress(item)}
              >
                <Image
                  source={{
                    uri:
                      item.image || `https://api.dicebear.com/7.x/avataaars/svg?seed=${item.name}`,
                  }}
                  style={styles.resultImage}
                  contentFit="contain"
                />
                <View style={styles.resultContent}>
                  <Text style={styles.resultName}>{item.name}</Text>
                  <Text style={styles.resultType}>{renderResultType(item)}</Text>
                </View>
              </TouchableOpacity>
            )}
          />
        </View>
      ) : null}

      {!searching && searchResults.length === 0 && searchQuery.length >= 3 ? (
        <View style={[styles.resultsCard, styles.emptyCard]}>
          <Text style={styles.emptyText}>Nessun risultato trovato</Text>
        </View>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  compareButton: {
    padding: 0,
  },
  compareButtonImage: {
    height: 36,
    width: 36,
  },
  controlsRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 12,
  },
  emptyCard: {
    padding: 16,
  },
  emptyText: {
    color: SEARCH_BAR_COLORS.emptyText,
    textAlign: 'center',
  },
  resultContent: {
    flex: 1,
    marginLeft: 12,
  },
  resultImage: {
    borderRadius: 20,
    height: 40,
    width: 40,
  },
  resultName: {
    color: SEARCH_BAR_COLORS.primaryText,
    fontSize: 16,
    fontWeight: 'bold',
  },
  resultRow: {
    alignItems: 'center',
    borderBottomColor: SEARCH_BAR_COLORS.resultDivider,
    borderBottomWidth: 1,
    flexDirection: 'row',
    padding: 12,
  },
  resultRowLast: {
    borderBottomWidth: 0,
  },
  resultType: {
    color: SEARCH_BAR_COLORS.emptyText,
    fontSize: 12,
    marginTop: 2,
  },
  resultsCard: {
    backgroundColor: SEARCH_BAR_COLORS.overlay,
    borderRadius: 8,
    elevation: 5,
    marginTop: 8,
    maxHeight: 320,
    shadowColor: SEARCH_BAR_COLORS.overlayShadow,
    shadowOffset: SEARCH_RESULTS_SHADOW_OFFSET,
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
  },
  searchInput: {
    color: SEARCH_BAR_COLORS.primaryText,
    flex: 1,
    fontSize: 16,
    marginLeft: 8,
  },
  searchInputContainer: {
    alignItems: 'center',
    backgroundColor: SEARCH_BAR_COLORS.searchFieldBg,
    borderColor: SEARCH_BAR_COLORS.searchFieldBorder,
    borderRadius: 25,
    borderWidth: 1,
    flex: 1,
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  searchingIndicator: {
    marginRight: 8,
  },
});
