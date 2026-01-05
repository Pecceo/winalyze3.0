Shared Virtual Lists

- VirtualList: prefers @shopify/flash-list when available, falls back to React Native FlatList.
- Purpose: unify performant list usage without hard dependency in modules.
- Usage:
  import { VirtualList } from '@/src/shared/list/VirtualList'
  <VirtualList data={items} renderItem={...} estimatedItemSize={220} />
