import React, { useCallback } from 'react';
import { ActivityIndicator, FlatList, Pressable, View } from 'react-native';
import type { ListRenderItemInfo } from 'react-native';

import { Text, useAppTheme } from '@/core/theme';

import { FilterSlider } from '../components/FilterSlider';
import { lr } from '../i18n/register';

import type { ResearchScreenStyles } from './ResearchScreen.styles';
import {
  CATEGORIES,
  FILTERS_BY_CATEGORY,
  POSITION_OPTIONS,
  type CategoryId,
  type CategoryOption,
  type PositionId,
} from './useResearchScreenModel';

function CategoryTab({
  category,
  onSelect,
  selected,
  styles,
}: {
  category: CategoryOption;
  onSelect: (category: CategoryId) => void;
  selected: boolean;
  styles: ResearchScreenStyles;
}) {
  const label = lr(category.labelKey, category.fallback);
  const onPress = useCallback(() => onSelect(category.id), [category.id, onSelect]);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      accessibilityLabel={label}
      onPress={onPress}
      style={[styles.categoryTab, selected ? styles.categoryTabActive : null]}
      testID={`league.research.category.${category.id}`}
    >
      <Text
        style={[styles.categoryLabel, selected ? styles.categoryLabelActive : null]}
        numberOfLines={1}
      >
        {label}
      </Text>
    </Pressable>
  );
}

type Props = {
  activeFilters: Record<string, number>;
  activeLiveValues: Record<string, number>;
  canSearch: boolean;
  categoryId: CategoryId;
  descriptionText: string;
  hasResults: boolean;
  hasSearched: boolean;
  isError: boolean;
  isFetching: boolean;
  isLoading: boolean;
  onChangeFilter: (key: string, value: number) => void;
  onLiveValueChange: (key: string, value: number) => void;
  onSearch: () => void;
  onSelectCategory: (category: CategoryId) => void;
  onSelectPosition: (position: PositionId) => void;
  positionId: PositionId | null;
  resultsCount: number;
  setIsDraggingSlider: (value: boolean) => void;
  styles: ResearchScreenStyles;
};

export function ResearchFiltersHeader(props: Props) {
  const {
    activeFilters,
    activeLiveValues,
    canSearch,
    categoryId,
    descriptionText,
    hasResults,
    hasSearched,
    isError,
    isFetching,
    isLoading,
    onChangeFilter,
    onLiveValueChange,
    onSearch,
    onSelectCategory,
    onSelectPosition,
    positionId,
    resultsCount,
    setIsDraggingSlider,
    styles,
  } = props;
  const theme = useAppTheme();
  const renderCategory = useCallback(
    ({ item }: ListRenderItemInfo<CategoryOption>) => (
      <CategoryTab
        category={item}
        onSelect={onSelectCategory}
        selected={item.id === categoryId}
        styles={styles}
      />
    ),
    [categoryId, onSelectCategory, styles],
  );

  return (
    <View>
      <FlatList
        data={CATEGORIES}
        horizontal
        keyExtractor={(category) => category.id}
        renderItem={renderCategory}
        showsHorizontalScrollIndicator={false}
        style={styles.categoryScroll}
        contentContainerStyle={styles.categoryContent}
      />
      <Text style={styles.description}>{descriptionText}</Text>
      <View style={styles.card} testID="league.research.filters">
        <Text style={styles.filterLabel}>{lr('position.label', 'Posizione')}</Text>
        <View style={styles.positionRow}>
          {POSITION_OPTIONS.map((position) => {
            const selected = position.id === positionId;
            return (
              <Pressable
                key={position.id}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                onPress={() => onSelectPosition(position.id)}
                style={[styles.positionBtn, selected ? styles.positionBtnActive : null]}
                testID={`league.research.position.${position.id}`}
              >
                <Text style={[styles.positionText, selected ? styles.positionTextActive : null]}>
                  {lr(position.labelKey, position.fallback)}
                </Text>
              </Pressable>
            );
          })}
        </View>
        {FILTERS_BY_CATEGORY[categoryId].map((filter) => {
          const value = activeFilters[filter.key] ?? filter.options[0] ?? 0;
          const liveValue = activeLiveValues[filter.key] ?? value;
          const minimum = filter.options[0] ?? 0;
          const maximum = filter.options[filter.options.length - 1] ?? minimum;
          const unit = filter.unitKey ? lr(filter.unitKey, filter.unitFallback) : undefined;
          return (
            <View key={filter.key} style={styles.filterBlock}>
              <View style={styles.filterHeader}>
                <Text style={styles.filterLabel}>{lr(filter.labelKey, filter.fallback)}</Text>
                <Text style={styles.filterValue}>
                  {unit ? `${liveValue} ${unit}` : `${liveValue}`}
                </Text>
              </View>
              <FilterSlider
                min={minimum}
                max={maximum}
                value={value}
                onChange={(nextValue) => onChangeFilter(filter.key, nextValue)}
                onLiveValueChange={(nextValue) => onLiveValueChange(filter.key, nextValue)}
                onDragStateChange={setIsDraggingSlider}
                colors={{ accent: theme.colors.accent, border: theme.colors.border }}
                style={styles.slider}
              />
            </View>
          );
        })}
      </View>
      <Pressable
        accessibilityRole="button"
        disabled={!canSearch}
        onPress={onSearch}
        style={[styles.searchBtn, !canSearch ? styles.searchBtnDisabled : null]}
        testID="league.research.search"
      >
        {isFetching ? <ActivityIndicator size="small" color={theme.colors.accent} /> : null}
        <Text style={[styles.searchText, !canSearch ? styles.searchTextDisabled : null]}>
          {lr('searchButton', 'Ricerca')}
        </Text>
      </Pressable>
      {hasSearched && !isLoading && !isError && hasResults ? (
        <View style={styles.resultsHeader}>
          <Text style={styles.resultsTitle}>{lr('resultsTitle', 'Risultati')}</Text>
          <Text style={styles.resultsCount}>
            {lr('resultsCount', '{{count}} giocatori', { count: resultsCount })}
          </Text>
        </View>
      ) : null}
    </View>
  );
}
