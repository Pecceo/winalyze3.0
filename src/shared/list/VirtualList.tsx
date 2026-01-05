// File: src/shared/list/VirtualList.tsx
// Description: Shared virtualized list abstraction. Prefers FlashList if available, with FlatList fallback.
// Responsibility: Provide a single drop-in list component API for modules without hard dependency on FlashList.

import React from 'react';

// Avoid TS type export issues in this workspace by requiring react-native at runtime
// eslint-disable-next-line @typescript-eslint/no-var-requires
const { FlatList } = require('react-native');

// Try dynamic require of FlashList. If not available, return null to use FlatList.
function tryGetFlashList() {
  try {
    // eslint-disable-next-line global-require, @typescript-eslint/no-var-requires
    const mod = require('@shopify/flash-list');
    return mod?.FlashList ?? null;
  } catch (err) {
    return null;
  }
}

const FlashListImpl = tryGetFlashList();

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
  // Allow additional props to flow through to the underlying list implementation
  [key: string]: unknown;
};

export function VirtualList<ItemT>(props: VirtualListProps<ItemT>) {
  if (FlashListImpl) {
    const FlashListComponent = FlashListImpl as unknown as React.ComponentType<
      VirtualListProps<ItemT>
    >;
    return (
      <FlashListComponent
        {...props}
        estimatedItemSize={props.estimatedItemSize ?? 120}
        showsVerticalScrollIndicator={props.showsVerticalScrollIndicator ?? false}
      />
    );
  }

  // Fallback to FlatList; extra props like estimatedItemSize are ignored gracefully
  // eslint-disable-next-line @typescript-eslint/ban-ts-comment
  // @ts-ignore - FlatList typing in this workspace is not aligned; rely on runtime props spreading
  return <FlatList {...(props as unknown)} />;
}
