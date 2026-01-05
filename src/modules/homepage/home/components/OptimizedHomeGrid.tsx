// File: src/modules/homepage/home/components/OptimizedHomeGrid.tsx
// Descrizione: Virtualized grid per schermata Home (legacy).

import React, { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { useAppTheme } from '@/core/theme';
import { VirtualList } from '@/src/shared/list/VirtualList';

import { useHomeTokens } from '../hooks/useHomeTokens';
import { League } from '../types';
import { LeagueCard as HomeLeagueCard } from './LeagueCard';

// fallback compat: usiamo Dimensions per reagire a rotazioni
// eslint-disable-next-line @typescript-eslint/no-var-requires
const { Dimensions } = require('react-native');

interface OptimizedHomeGridProps {
  leagues: League[];
  numColumns?: number;
}

export const OptimizedHomeGrid = memo(function OptimizedHomeGrid({
  leagues,
  numColumns = 2,
}: OptimizedHomeGridProps) {
  const theme = useAppTheme();
  const { layout } = useHomeTokens();
  const [width, setWidth] = useState(() => Dimensions.get('window').width as number);
  const throttleRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const handler = ({ window }: { window: { width: number } }) => {
      if (throttleRef.current) return;
      throttleRef.current = setTimeout(() => {
        setWidth(window.width);
        throttleRef.current && clearTimeout(throttleRef.current);
        throttleRef.current = null;
      }, 100);
    };
    const sub = Dimensions.addEventListener ? Dimensions.addEventListener('change', handler) : null;
    return () => {
      // RN < 0.65 non restituisce oggetto subscription con remove
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (sub as any)?.remove?.();
      if (throttleRef.current) {
        clearTimeout(throttleRef.current);
        throttleRef.current = null;
      }
    };
  }, []);

  const itemWidth = useMemo(
    () => Math.floor((width - layout.pagePadding * 2) / numColumns),
    [width, numColumns, layout.pagePadding],
  );

  const styles = useMemo(
    () =>
      StyleSheet.create({
        container: {
          paddingBottom: theme.spacing.xl,
          paddingHorizontal: layout.pagePadding,
          paddingTop: theme.spacing.md,
        },
        itemWrap: { paddingBottom: theme.spacing.md, paddingHorizontal: theme.spacing.sm },
        row: { justifyContent: 'space-between' },
      }),
    [theme, layout.pagePadding],
  );

  const renderItem = useCallback(
    ({ item }: { item: League }) => (
      <View style={[styles.itemWrap, { width: itemWidth }]}
      >
        <HomeLeagueCard
          id={String(item.id)}
          name={item.name ?? ''}
          logoUrl={item.logo ?? ''}
          color={item.color}
          size={Math.min(itemWidth, layout.cardSize)}
        />
      </View>
    ),
    [itemWidth, layout.cardSize, styles.itemWrap],
  );

  const keyExtractor = useCallback((i: League) => String(i.id), []);

  return (
    <VirtualList<League>
      data={leagues}
      keyExtractor={keyExtractor}
      renderItem={renderItem}
      numColumns={numColumns}
      contentContainerStyle={styles.container}
      columnWrapperStyle={styles.row}
      estimatedItemSize={220}
      showsVerticalScrollIndicator={false}
    />
  );
});
