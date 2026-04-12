// File: src/shared/list/VirtualList.tsx
// Description: Shared virtualized list abstraction backed by FlatList.
// Responsibility: Provide a single drop-in list component API while keeping a forward-compatible prop shape.

import React from 'react';
import { FlatList, type FlatListProps } from 'react-native';

export type RenderItemInfo<ItemT> = {
  item: ItemT;
  index: number;
};

export type VirtualListProps<ItemT> = {
  data: ReadonlyArray<ItemT> | null | undefined;
  renderItem: (info: RenderItemInfo<ItemT>) => React.ReactElement | null;
  keyExtractor?: (item: ItemT, index: number) => string;
  numColumns?: number;
  contentContainerStyle?: unknown;
  columnWrapperStyle?: unknown;
  showsVerticalScrollIndicator?: boolean;
  estimatedItemSize?: number;
  [key: string]: unknown;
};

export function VirtualList<ItemT>({
  data,
  renderItem,
  keyExtractor,
  numColumns,
  contentContainerStyle,
  columnWrapperStyle,
  estimatedItemSize: _estimatedItemSize,
  showsVerticalScrollIndicator = false,
  ...props
}: VirtualListProps<ItemT>) {
  return (
    <FlatList
      {...(props as unknown as FlatListProps<ItemT>)}
      columnWrapperStyle={columnWrapperStyle as FlatListProps<ItemT>['columnWrapperStyle']}
      contentContainerStyle={contentContainerStyle as FlatListProps<ItemT>['contentContainerStyle']}
      data={data as FlatListProps<ItemT>['data']}
      keyExtractor={keyExtractor}
      numColumns={numColumns}
      renderItem={({ item, index }) => renderItem({ item, index })}
      showsVerticalScrollIndicator={showsVerticalScrollIndicator}
    />
  );
}
