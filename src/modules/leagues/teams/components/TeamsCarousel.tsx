// File: src/modules/leagues/teams/components/TeamsCarousel.tsx
// Descrizione: Carousel doppio con hero centrale e strip inferiore dei loghi.

import { Image } from 'expo-image';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  FlatList,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Pressable,
  View,
  useWindowDimensions,
} from 'react-native';
import type { ImageStyle, TextStyle, ViewStyle } from 'react-native';
import { SvgUri } from 'react-native-svg';

import { Text, useAppTheme } from '@/core/theme';

import type { Team } from '../services/schemas';

type TeamsCarouselProps = {
  teams: Team[];
  onTeamPress: (id: string) => void;
};

type TeamLogoArtProps = {
  logo: string | null | undefined;
  name: string;
  style: ImageStyle;
  placeholderStyle: ViewStyle;
  placeholderTextStyle: TextStyle;
};

const SVG_LOGO_RE = /\.svg(?:$|[?#])/i;

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);

function TeamLogoArt({
  logo,
  name,
  style,
  placeholderStyle,
  placeholderTextStyle,
}: TeamLogoArtProps) {
  const uri = typeof logo === 'string' ? logo.trim() : '';

  if (uri) {
    if (SVG_LOGO_RE.test(uri) || uri.startsWith('data:image/svg+xml')) {
      return (
        <View style={style}>
          <SvgUri height="100%" uri={uri} width="100%" />
        </View>
      );
    }

    return <Image contentFit="contain" source={{ uri }} style={style} />;
  }

  return (
    <View style={placeholderStyle}>
      <Text style={placeholderTextStyle}>{name.charAt(0).toUpperCase()}</Text>
    </View>
  );
}

export function TeamsCarousel({ teams, onTeamPress }: TeamsCarouselProps) {
  const theme = useAppTheme();
  const { width } = useWindowDimensions();
  const largeLogoSize = Math.round(clamp(width * 0.46, 140, 210));
  const pageWidth = width;
  const largeItemWidth = pageWidth;
  const largeInterval = pageWidth;
  const smallLogoSize = Math.round(clamp(width * 0.16, 44, 64));
  const smallItemGap = theme.spacing.sm;
  const sidePadding = 0;
  const largeAreaHeight = largeLogoSize + theme.spacing['6xl'];
  const smallItemWidth = smallLogoSize + smallItemGap;

  const [activeIndex, setActiveIndex] = useState(0);
  const largeListRef = useRef<FlatList<Team>>(null);
  const smallListRef = useRef<FlatList<Team>>(null);
  const dragStartOffsetRef = useRef(0);
  const dragStartIndexRef = useRef(0);
  const programmaticScrollRef = useRef(false);

  useEffect(() => {
    if (activeIndex >= teams.length) setActiveIndex(0);
  }, [activeIndex, teams.length]);

  const activeTeam = teams[activeIndex];

  const styles = useMemo(() => {
    const next: {
      container: ViewStyle;
      heroWrap: ViewStyle;
      largeArea: ViewStyle;
      largeItem: ViewStyle;
      largeItemActive: ViewStyle;
      largeItemInactive: ViewStyle;
      largeList: ViewStyle;
      largeListContent: ViewStyle;
      largeLogo: ImageStyle;
      largeLogoPlaceholder: ViewStyle;
      largeLogoText: TextStyle;
      teamName: TextStyle;
      thumbItem: ViewStyle;
      thumbItemActive: ViewStyle;
      thumbItemInactive: ViewStyle;
      thumbList: ViewStyle;
      thumbListContent: ViewStyle;
      thumbLogo: ImageStyle;
      thumbLogoPlaceholder: ViewStyle;
      thumbLogoText: TextStyle;
      thumbSeparator: ViewStyle;
    } = {
      container: {
        flex: 1,
        paddingBottom: theme.spacing.xl,
      },
      heroWrap: {
        alignItems: 'center',
        flex: 1,
        justifyContent: 'center',
      },
      largeArea: {
        alignItems: 'center',
        height: largeAreaHeight,
        justifyContent: 'center',
        width: '100%',
      },
      largeItem: {
        alignItems: 'center',
        justifyContent: 'center',
        width: largeItemWidth,
      },
      largeItemActive: { opacity: 1, transform: [{ scale: 1 }] },
      largeItemInactive: { opacity: 0.4, transform: [{ scale: 0.82 }] },
      largeList: { flexGrow: 0, width: '100%' },
      largeListContent: { paddingHorizontal: sidePadding },
      largeLogo: {
        height: largeLogoSize,
        width: largeLogoSize,
      },
      largeLogoPlaceholder: {
        alignItems: 'center',
        backgroundColor: theme.colors.glassOverlay,
        borderColor: theme.colors.glassBorder,
        borderRadius: theme.radius.lg,
        borderWidth: 1,
        height: largeLogoSize,
        justifyContent: 'center',
        width: largeLogoSize,
      },
      largeLogoText: {
        color: theme.colors.textPrimary,
        fontFamily: theme.textVariants.header.fontFamily,
        fontSize: theme.fontSizes['2xl'],
      },
      teamName: {
        color: theme.colors.textPrimary,
        fontFamily: theme.textVariants.sectionTitle.fontFamily,
        fontSize: theme.fontSizes.xl,
        marginTop: theme.spacing.md,
        textAlign: 'center',
      },
      thumbItem: {
        alignItems: 'center',
        borderRadius: theme.radius.md,
        height: smallLogoSize,
        justifyContent: 'center',
        width: smallLogoSize,
      },
      thumbItemActive: {
        backgroundColor: theme.colors.transparent,
        borderColor: theme.colors.accent,
        borderWidth: 1.5,
      },
      thumbItemInactive: {
        backgroundColor: theme.colors.transparent,
        borderColor: theme.colors.transparent,
        borderWidth: 1,
      },
      thumbList: {
        flexGrow: 0,
        marginTop: theme.spacing['3xl'],
      },
      thumbListContent: { paddingHorizontal: theme.spacing.lg },
      thumbLogo: {
        height: smallLogoSize * 0.78,
        width: smallLogoSize * 0.78,
      },
      thumbLogoPlaceholder: {
        alignItems: 'center',
        backgroundColor: theme.colors.surfaceAlt,
        borderRadius: theme.radius.sm,
        height: smallLogoSize * 0.78,
        justifyContent: 'center',
        width: smallLogoSize * 0.78,
      },
      thumbLogoText: {
        color: theme.colors.textMuted,
        fontFamily: theme.textVariants.label.fontFamily,
        fontSize: theme.fontSizes.xs,
      },
      thumbSeparator: { width: smallItemGap },
    };

    return next;
  }, [
    largeAreaHeight,
    largeItemWidth,
    largeLogoSize,
    sidePadding,
    smallItemGap,
    smallLogoSize,
    theme,
  ]);

  const getIndexFromOffset = useCallback(
    (offsetX: number) =>
      Math.max(0, Math.min(teams.length - 1, Math.round(offsetX / largeInterval))),
    [largeInterval, teams.length],
  );

  const getLargeItemLayout = useCallback(
    (_: ArrayLike<Team> | null | undefined, index: number) => ({
      index,
      length: largeInterval,
      offset: largeInterval * index,
    }),
    [largeInterval],
  );

  const getSmallItemLayout = useCallback(
    (_: ArrayLike<Team> | null | undefined, index: number) => ({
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
        Math.min(teams.length - 1, dragStartIndexRef.current + direction),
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
    [getIndexFromOffset, largeInterval, syncSmallStrip, teams.length],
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
      if (programmaticScrollRef.current) return;
      settleLargeScroll(event.nativeEvent.contentOffset.x);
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

  const renderLargeItem = useCallback(
    ({ item, index }: { item: Team; index: number }) => {
      const isActive = index === activeIndex;

      return (
        <Pressable
          accessibilityLabel={item.name}
          accessibilityRole="button"
          onPress={() => onTeamPress(item.id)}
          style={[styles.largeItem, isActive ? styles.largeItemActive : styles.largeItemInactive]}
          testID={`team-hero-${item.id}`}
        >
          <TeamLogoArt
            logo={item.logo}
            name={item.name}
            placeholderStyle={styles.largeLogoPlaceholder}
            placeholderTextStyle={styles.largeLogoText}
            style={styles.largeLogo}
          />
        </Pressable>
      );
    },
    [activeIndex, largeLogoSize, onTeamPress, styles],
  );

  const renderSmallItem = useCallback(
    ({ item, index }: { item: Team; index: number }) => {
      const isActive = index === activeIndex;

      return (
        <Pressable
          accessibilityLabel={item.name}
          accessibilityRole="button"
          onPress={() => handleSmallPress(index)}
          style={[styles.thumbItem, isActive ? styles.thumbItemActive : styles.thumbItemInactive]}
          testID={`team-thumb-${item.id}`}
        >
          <TeamLogoArt
            logo={item.logo}
            name={item.name}
            placeholderStyle={styles.thumbLogoPlaceholder}
            placeholderTextStyle={styles.thumbLogoText}
            style={styles.thumbLogo}
          />
        </Pressable>
      );
    },
    [activeIndex, handleSmallPress, smallLogoSize, styles],
  );

  return (
    <View style={styles.container} testID="teams.carousel">
      <View style={styles.heroWrap}>
        <View style={styles.largeArea} testID="teams.carousel.hero">
          <FlatList
            ref={largeListRef}
            contentContainerStyle={styles.largeListContent}
            data={teams}
            decelerationRate="fast"
            disableIntervalMomentum
            getItemLayout={getLargeItemLayout}
            horizontal
            keyExtractor={(team: Team) => team.id}
            onMomentumScrollEnd={handleLargeMomentumEnd}
            onScrollBeginDrag={handleLargeBeginDrag}
            onScrollEndDrag={handleLargeEndDrag}
            onScrollToIndexFailed={handleLargeScrollFail}
            pagingEnabled
            renderItem={renderLargeItem}
            showsHorizontalScrollIndicator={false}
            snapToAlignment="start"
            snapToInterval={largeInterval}
            style={styles.largeList}
            testID="teams.carousel.heroList"
          />
        </View>
        {activeTeam ? <Text style={styles.teamName}>{activeTeam.name}</Text> : null}
      </View>

      <FlatList
        ref={smallListRef}
        ItemSeparatorComponent={() => <View style={styles.thumbSeparator} />}
        contentContainerStyle={styles.thumbListContent}
        data={teams}
        decelerationRate={0.999}
        getItemLayout={getSmallItemLayout}
        horizontal
        keyExtractor={(team: Team) => team.id}
        onScrollToIndexFailed={handleSmallScrollFail}
        renderItem={renderSmallItem}
        showsHorizontalScrollIndicator={false}
        style={styles.thumbList}
        testID="teams.carousel.thumbList"
      />
    </View>
  );
}
