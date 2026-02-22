import { ChevronsLeft, ChevronsRight } from 'lucide-react-native';
import React from 'react';
import { Pressable, ScrollView, View } from 'react-native';

import { Text, type AppTheme } from '@/core/theme';
import { mc } from '@/modules/match/upcoming/compare/i18n/register';

import type { ClassicCompareStyles } from '../styles';
import type { MarketOption } from '../types';

type Props = {
  styles: ClassicCompareStyles;
  theme: AppTheme;
  marketOptions: MarketOption[];
  selectedMarketIndex: number;
  selectedMarketTitle: string;
  onSelectMarket: (index: number) => void;
  onPrevMarket: () => void;
  onNextMarket: () => void;
};

export function ClassicMarketStories({
  styles,
  theme,
  marketOptions,
  selectedMarketIndex,
  selectedMarketTitle,
  onSelectMarket,
  onPrevMarket,
  onNextMarket,
}: Props) {
  return (
    <>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.storiesContent}
        style={styles.storiesRow}
      >
        {marketOptions.map((option, index) => {
          const selected = selectedMarketIndex === index;
          return (
            <Pressable
              key={option.key}
              onPress={() => onSelectMarket(index)}
              accessibilityRole="button"
              accessibilityLabel={option.title}
              accessibilityState={{ selected }}
              style={({ pressed }) => [
                styles.storyButton,
                selected && styles.storyButtonActive,
                pressed && styles.storyButtonPressed,
              ]}
            >
              <View style={styles.storyInner}>
                <Text
                  style={[styles.storyTextTop, selected && styles.storyTextTopActive]}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.72}
                >
                  {option.storyTop}
                </Text>
                {option.storyBottom ? (
                  <Text
                    style={[styles.storyTextBottom, selected && styles.storyTextBottomActive]}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    minimumFontScale={0.78}
                  >
                    {option.storyBottom}
                  </Text>
                ) : null}
              </View>
            </Pressable>
          );
        })}
      </ScrollView>

      <View style={styles.categoryHeaderRow}>
        <Pressable
          onPress={onPrevMarket}
          accessibilityRole="button"
          accessibilityLabel={mc('navigation.previous', 'Categoria precedente')}
          hitSlop={10}
        >
          <ChevronsLeft size={26} color={theme.colors.textSecondary} />
        </Pressable>

        <View style={styles.selectedWrap}>
          <Text style={styles.selectedLabel} numberOfLines={1} adjustsFontSizeToFit>
            {selectedMarketTitle}
          </Text>
          <View style={styles.selectedUnderline} />
        </View>

        <Pressable
          onPress={onNextMarket}
          accessibilityRole="button"
          accessibilityLabel={mc('navigation.next', 'Categoria successiva')}
          hitSlop={10}
        >
          <ChevronsRight size={26} color={theme.colors.textSecondary} />
        </Pressable>
      </View>
    </>
  );
}
