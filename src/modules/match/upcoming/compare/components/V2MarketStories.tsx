import { ChevronsLeft, ChevronsRight } from 'lucide-react-native';
import React from 'react';
import { FlatList, type ListRenderItemInfo, Pressable, StyleSheet, View } from 'react-native';

import { Text, useAppTheme } from '@/core/theme';
import { Image } from '@/shared/components/SafeImage';

import { mc } from '../i18n/register';

export type V2MarketStory<T extends string> = {
  key: T;
  title: string;
  storyTop: string;
  storyBottom?: string;
  image?: number;
};

type Props<T extends string> = {
  options: readonly V2MarketStory<T>[];
  selected: T;
  onSelect: (value: T) => void;
  testID: string;
};

export function V2MarketStories<T extends string>({
  options,
  selected,
  onSelect,
  testID,
}: Props<T>) {
  const theme = useAppTheme();
  const selectedIndex = Math.max(
    0,
    options.findIndex((option) => option.key === selected),
  );
  const selectedOption = options[selectedIndex] ?? options[0];
  const storySize = Math.round(theme.spacing['6xl']);
  const imageSize = Math.round(storySize * 0.82);
  const styles = StyleSheet.create({
    header: {
      alignItems: 'center',
      flexDirection: 'row',
      justifyContent: 'space-between',
      marginTop: theme.spacing.sm,
    },
    image: { height: imageSize, width: imageSize },
    selectedLabel: {
      color: theme.colors.textPrimary,
      fontFamily: theme.fonts.bold,
      fontSize: theme.fontSizes.lg,
      letterSpacing: 1.2,
      textAlign: 'center',
      textTransform: 'uppercase',
      width: 190,
    },
    selectedUnderline: {
      backgroundColor: theme.colors.accent,
      borderRadius: 999,
      height: 2,
      marginTop: theme.spacing.xs,
      width: '35%',
    },
    selectedWrap: { alignItems: 'center', justifyContent: 'center' },
    storiesContent: {
      alignItems: 'center',
      gap: theme.spacing.sm,
      paddingHorizontal: theme.spacing.sm,
    },
    storiesRow: { marginBottom: theme.spacing.sm },
    storyButton: {
      alignItems: 'center',
      borderColor: theme.colors.white,
      borderRadius: storySize / 2,
      borderWidth: 2,
      height: storySize,
      justifyContent: 'center',
      width: storySize,
    },
    storyButtonActive: { borderColor: theme.colors.accent },
    storyButtonPressed: { opacity: 0.8 },
    storyInner: {
      alignItems: 'center',
      backgroundColor: theme.colors.transparent,
      borderRadius: (storySize - 8) / 2,
      height: storySize - 8,
      justifyContent: 'center',
      width: storySize - 8,
    },
    storyTextBottom: {
      color: theme.colors.textMuted,
      fontFamily: theme.fonts.medium,
      fontSize: Math.max(10, theme.fontSizes.xs - 1),
      textAlign: 'center',
      width: 50,
    },
    storyTextBottomActive: { color: theme.colors.textSecondary },
    storyTextTop: {
      color: theme.colors.textSecondary,
      fontFamily: theme.fonts.semibold,
      fontSize: theme.fontSizes.xs,
      textAlign: 'center',
      width: 60,
    },
    storyTextTopActive: {
      color: theme.colors.textPrimary,
      fontFamily: theme.fonts.bold,
    },
  });

  const selectOffset = (offset: number) => {
    if (options.length === 0) return;
    const nextIndex = (selectedIndex + offset + options.length) % options.length;
    const next = options[nextIndex];
    if (next) onSelect(next.key);
  };

  const renderStory = ({ item: option }: ListRenderItemInfo<V2MarketStory<T>>) => {
    const active = option.key === selected;
    return (
      <Pressable
        key={option.key}
        onPress={() => onSelect(option.key)}
        accessibilityRole="button"
        accessibilityLabel={option.title}
        accessibilityState={{ selected: active }}
        testID={`compare.v2.market.${option.key}`}
        style={({ pressed }) => [
          styles.storyButton,
          active && styles.storyButtonActive,
          pressed && styles.storyButtonPressed,
        ]}
      >
        <View style={styles.storyInner}>
          {option.image ? (
            <Image source={option.image} style={styles.image} contentFit="contain" />
          ) : (
            <>
              <Text
                style={[styles.storyTextTop, active && styles.storyTextTopActive]}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.72}
              >
                {option.storyTop}
              </Text>
              {option.storyBottom ? (
                <Text
                  style={[styles.storyTextBottom, active && styles.storyTextBottomActive]}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.78}
                >
                  {option.storyBottom}
                </Text>
              ) : null}
            </>
          )}
        </View>
      </Pressable>
    );
  };

  if (!selectedOption) return null;

  return (
    <View testID={testID}>
      <FlatList
        horizontal
        testID={`${testID}.list`}
        data={options}
        extraData={selected}
        keyExtractor={storyKey}
        renderItem={renderStory}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.storiesContent}
        style={styles.storiesRow}
      />

      <View style={styles.header}>
        <Pressable
          onPress={() => selectOffset(-1)}
          accessibilityRole="button"
          accessibilityLabel={mc('navigation.previous', 'Categoria precedente')}
          hitSlop={10}
          testID="compare.v2.market.previous"
        >
          <ChevronsLeft size={26} color={theme.colors.textSecondary} />
        </Pressable>

        <View style={styles.selectedWrap}>
          <Text style={styles.selectedLabel} numberOfLines={1} adjustsFontSizeToFit>
            {selectedOption.title}
          </Text>
          <View style={styles.selectedUnderline} />
        </View>

        <Pressable
          onPress={() => selectOffset(1)}
          accessibilityRole="button"
          accessibilityLabel={mc('navigation.next', 'Categoria successiva')}
          hitSlop={10}
          testID="compare.v2.market.next"
        >
          <ChevronsRight size={26} color={theme.colors.textSecondary} />
        </Pressable>
      </View>
    </View>
  );
}

const storyKey = (story: V2MarketStory<string>) => story.key;
