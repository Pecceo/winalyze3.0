import { useCallback, useRef, useState } from 'react';
import { useWindowDimensions } from 'react-native';
import type { FlatList, NativeScrollEvent, NativeSyntheticEvent } from 'react-native';

import type { TeamDirectoryRow } from '../hooks/useTeamsDirectory';

import { useTeamsCarouselStyles } from './useTeamsCarouselStyles';

type TeamsCarouselModelParams = {
  onTeamPress: (id: string) => void;
  rows: TeamDirectoryRow[];
};

export function useTeamsCarouselModel({ onTeamPress, rows }: TeamsCarouselModelParams) {
  const { width } = useWindowDimensions();
  const { largeInterval, smallItemWidth, styles } = useTeamsCarouselStyles(width);
  const [activeIndex, setActiveIndex] = useState(0);
  const largeListRef = useRef<FlatList<TeamDirectoryRow>>(null);
  const smallListRef = useRef<FlatList<TeamDirectoryRow>>(null);
  const dragStartOffsetRef = useRef(0);
  const dragStartIndexRef = useRef(0);
  const programmaticScrollRef = useRef(false);
  const resolvedActiveIndex = activeIndex < rows.length ? activeIndex : 0;

  if (activeIndex !== resolvedActiveIndex) setActiveIndex(resolvedActiveIndex);

  const getIndexFromOffset = useCallback(
    (offsetX: number) =>
      Math.max(0, Math.min(rows.length - 1, Math.round(offsetX / largeInterval))),
    [largeInterval, rows.length],
  );
  const getLargeItemLayout = useCallback(
    (_: ArrayLike<TeamDirectoryRow> | null | undefined, index: number) => ({
      index,
      length: largeInterval,
      offset: largeInterval * index,
    }),
    [largeInterval],
  );
  const getSmallItemLayout = useCallback(
    (_: ArrayLike<TeamDirectoryRow> | null | undefined, index: number) => ({
      index,
      length: smallItemWidth,
      offset: smallItemWidth * index,
    }),
    [smallItemWidth],
  );
  const syncSmallStrip = useCallback((index: number) => {
    smallListRef.current?.scrollToIndex({ animated: true, index, viewPosition: 0.5 });
  }, []);
  const settleLargeScroll = useCallback(
    (offsetX: number) => {
      const delta = offsetX - dragStartOffsetRef.current;
      const threshold = largeInterval * 0.2;
      const direction = delta > threshold ? 1 : delta < -threshold ? -1 : 0;
      const targetIndex = Math.max(
        0,
        Math.min(rows.length - 1, dragStartIndexRef.current + direction),
      );
      const currentIndex = getIndexFromOffset(offsetX);

      if (targetIndex !== currentIndex) {
        programmaticScrollRef.current = true;
        largeListRef.current?.scrollToIndex({
          animated: true,
          index: targetIndex,
          viewPosition: 0.5,
        });
      }

      dragStartIndexRef.current = targetIndex;
      setActiveIndex(targetIndex);
      syncSmallStrip(targetIndex);
    },
    [getIndexFromOffset, largeInterval, rows.length, syncSmallStrip],
  );
  const handleLargeBeginDrag = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      dragStartOffsetRef.current = event.nativeEvent.contentOffset.x;
      dragStartIndexRef.current = getIndexFromOffset(event.nativeEvent.contentOffset.x);
    },
    [getIndexFromOffset],
  );
  const handleLargeMomentumEnd = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      if (programmaticScrollRef.current) {
        programmaticScrollRef.current = false;
        return;
      }
      settleLargeScroll(event.nativeEvent.contentOffset.x);
    },
    [settleLargeScroll],
  );
  const handleLargeEndDrag = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      if (!programmaticScrollRef.current) settleLargeScroll(event.nativeEvent.contentOffset.x);
    },
    [settleLargeScroll],
  );
  const handleSmallPress = useCallback(
    (index: number) => {
      setActiveIndex(index);
      dragStartIndexRef.current = index;
      programmaticScrollRef.current = true;
      largeListRef.current?.scrollToIndex({ animated: true, index, viewPosition: 0.5 });
      syncSmallStrip(index);
    },
    [syncSmallStrip],
  );
  const handleLargeScrollFail = useCallback(
    (info: { index: number }) => {
      largeListRef.current?.scrollToOffset({
        animated: true,
        offset: info.index * largeInterval,
      });
    },
    [largeInterval],
  );
  const handleSmallScrollFail = useCallback((info: { index: number }) => {
    smallListRef.current?.scrollToIndex({ animated: true, index: info.index });
  }, []);

  return {
    activeTeam: rows[resolvedActiveIndex],
    getLargeItemLayout,
    getSmallItemLayout,
    handleLargeBeginDrag,
    handleLargeEndDrag,
    handleLargeMomentumEnd,
    handleLargeScrollFail,
    handleSmallPress,
    handleSmallScrollFail,
    largeInterval,
    largeListRef,
    onTeamPress,
    resolvedActiveIndex,
    smallListRef,
    styles,
  };
}

export type TeamsCarouselModel = ReturnType<typeof useTeamsCarouselModel>;
