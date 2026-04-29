// File: src/modules/homepage/home/components/LeagueCarousel.tsx
// Descrizione: Carousel orizzontale per le leghe con effetto focus al centro.

import React, { memo, useMemo, useRef } from 'react';
import { Animated, View } from 'react-native';
import type { ViewStyle } from 'react-native';

import { useHomeTokens } from '../hooks/useHomeTokens';
import type { League } from '../types';

import { LeagueCard } from './LeagueCard';

interface LeagueCarouselProps {
  leagues: League[];
  testIDPrefix?: string;
}

const DEFAULT_TEST_ID_PREFIX = 'home.league.';

export const LeagueCarousel = memo(function LeagueCarousel({
  leagues,
  testIDPrefix = DEFAULT_TEST_ID_PREFIX,
}: LeagueCarouselProps) {
  const { layout } = useHomeTokens();
  const scrollX = useRef(new Animated.Value(0)).current;

  const styles = useMemo(() => {
    const next: { container: ViewStyle; item: ViewStyle } = {
      container: {
        paddingHorizontal: layout.pagePadding,
      },
      item: {
        marginRight: layout.cardSpacing,
        width: layout.cardSize,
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
            <LeagueCard
              id={String(item.id)}
              name={item.name ?? ''}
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
