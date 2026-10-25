// File: src/modules/homepage/home/components/LeagueCarousel.tsx
// Descrizione: Carousel orizzontale per le leghe con effetto focus al centro.

import React, { memo, useMemo, useRef } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import type { ViewStyle } from 'react-native';

import { useHomeTokens } from '../hooks/useHomeTokens';
import tokens from '../lib/a2VisualTokens.json';
import type { League } from '../types';

import { LeagueCardA2 } from './LeagueCardA2';

interface LeagueCarouselProps {
  leagues: League[];
  testIDPrefix?: string;
}

const DEFAULT_TEST_ID_PREFIX = 'home.league.';

export const LeagueCarousel = memo(function LeagueCarousel({
  leagues,
  testIDPrefix = DEFAULT_TEST_ID_PREFIX,
}: LeagueCarouselProps) {
  const { layout: homeLayout } = useHomeTokens();
  // Native QA on the 320 dp phone exposed clipping below the approved 120 dp range.
  // Keep this minimum local to favorites; all other Home dimensions stay untouched.
  const layout = useMemo(() => {
    const cardSize = Math.max(120, homeLayout.cardSize);
    return { ...homeLayout, cardSize, snapInterval: cardSize + homeLayout.cardSpacing };
  }, [homeLayout]);
  const scrollX = useRef(new Animated.Value(0)).current;

  const styles = useMemo(() => {
    const next: { container: ViewStyle; item: ViewStyle } = {
      container: {
        paddingHorizontal: Math.max(
          layout.pagePadding,
          layout.cardSize * tokens.glow.outsetRatio + 2,
        ),
        paddingVertical: layout.cardSize * tokens.glow.outsetRatio + 2,
        overflow: 'visible',
      },
      item: {
        marginRight: layout.cardSpacing,
        width: layout.cardSize,
        overflow: 'visible',
      },
    };

    return next;
  }, [layout]);

  return (
    <Animated.FlatList
      data={leagues}
      keyExtractor={(item) => String(item.id)}
      horizontal
      showsHorizontalScrollIndicator={false}
      removeClippedSubviews={false}
      style={carouselStyles.viewport}
      contentContainerStyle={styles.container}
      snapToInterval={layout.snapInterval}
      snapToAlignment="start"
      decelerationRate="fast"
      scrollEventThrottle={16}
      onScroll={Animated.event([{ nativeEvent: { contentOffset: { x: scrollX } } }], {
        useNativeDriver: true,
      })}
      renderItem={({ item, index }) => {
        const inputRange = [
          (index - 1) * layout.snapInterval,
          index * layout.snapInterval,
          (index + 1) * layout.snapInterval,
        ];

        const scale = scrollX.interpolate({
          inputRange,
          outputRange: [0.92, 1, 0.92],
          extrapolate: 'clamp',
        });

        return (
          <Animated.View style={[styles.item, { transform: [{ scale }] }]}>
            <LeagueCardA2
              id={String(item.id)}
              name={item.name ?? ''}
              country={item.country}
              gradientStartColor={item.gradient_start_color}
              gradientEndColor={item.gradient_end_color}
              logoBackplateColor={item.logo_backplate_color}
              logoUrl={item.logo ?? ''}
              color={item.color}
              size={layout.cardSize}
              testID={`${testIDPrefix}${String(item.id)}`}
            />
          </Animated.View>
        );
      }}
      ItemSeparatorComponent={() => <View />}
    />
  );
});

const carouselStyles = StyleSheet.create({ viewport: { overflow: 'visible' } });
