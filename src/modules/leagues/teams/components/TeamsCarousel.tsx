// File: src/modules/leagues/teams/components/TeamsCarousel.tsx
// Descrizione: Carousel doppio con logo principale e strip di loghi rapida.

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
import SvgBase, { Defs, LinearGradient, Mask, RadialGradient, Rect, Stop } from 'react-native-svg';

import { Text, useAppTheme } from '@/core/theme';

import type { Team } from '../services/schemas';

type TeamsCarouselProps = {
  teams: Team[];
  onTeamPress: (id: string) => void;
};

type SpotlightOverlayProps = {
  color?: string | null;
  height: number;
  width: number;
};

const BEAM_WIDTH_RATIO = 0.6;
const BEAM_TOP_FADE = 0.02;
const BEAM_TOP_RAMP = 0.2;
const BEAM_SIDE_FADE = 1;

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);

const normalizeHexColor = (value?: string | null): string | undefined => {
  if (!value) return undefined;
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  const normalized = trimmed.startsWith('#') ? trimmed : `#${trimmed}`;
  if (!/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(normalized)) return undefined;
  if (normalized.length === 4) {
    const [, r, g, b] = normalized;
    return `#${r}${r}${g}${g}${b}${b}`;
  }
  return normalized;
};

function SpotlightOverlay({ color, height, width }: SpotlightOverlayProps) {
  const theme = useAppTheme();
  const spotlightColor = normalizeHexColor(color) ?? theme.colors.accent;
  const glowWidth = Math.max(width, 10);
  const glowHeight = Math.max(height, 10);
  const beamWidth = glowWidth * BEAM_WIDTH_RATIO;
  const beamX = (glowWidth - beamWidth) / 2;
  const topFade = Math.max(0, Math.min(1, BEAM_TOP_FADE));
  const topRamp = Math.max(0, Math.min(1 - topFade, BEAM_TOP_RAMP));
  const topFadePct = `${topFade * 100}%`;
  const topRampPct = `${(topFade + topRamp) * 100}%`;
  const sideFade = Math.max(0.05, Math.min(0.45, BEAM_SIDE_FADE));
  const sideFadePct = `${sideFade * 100}%`;
  const sideFadeEndPct = `${(1 - sideFade) * 100}%`;
  const glowStart = Math.min(glowHeight * 0.35, glowHeight * (topFade + topRamp + 0.06));
  const glowHeightAdjusted = Math.max(glowHeight - glowStart, 0);
  const styles = useMemo(() => {
    const next: { container: ViewStyle; glow: ViewStyle } = {
      container: {
        alignItems: 'center',
        bottom: 0,
        justifyContent: 'center',
        left: 0,
        position: 'absolute',
        right: 0,
        top: 0,
      },
      glow: { height: glowHeight, width: glowWidth },
    };

    return next;
  }, [glowHeight, glowWidth]);

  return (
    <View pointerEvents="none" style={styles.container}>
      <SvgBase height={glowHeight} width={glowWidth} style={styles.glow}>
        <Defs>
          <LinearGradient id="beamMaskGradient" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0%" stopColor={theme.colors.white} stopOpacity={0} />
            <Stop offset={topFadePct} stopColor={theme.colors.white} stopOpacity={0} />
            <Stop offset={topRampPct} stopColor={theme.colors.white} stopOpacity={1} />
            <Stop offset="100%" stopColor={theme.colors.white} stopOpacity={1} />
          </LinearGradient>
          <Mask id="beamMask">
            <Rect
              x={beamX}
              y={0}
              width={beamWidth}
              height={glowHeight}
              fill="url(#beamMaskGradient)"
            />
          </Mask>
          <LinearGradient id="teamBeam" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0%" stopColor={spotlightColor} stopOpacity={0} />
            <Stop offset={topFadePct} stopColor={spotlightColor} stopOpacity={0} />
            <Stop offset={topRampPct} stopColor={spotlightColor} stopOpacity={0.3} />
            <Stop offset="100%" stopColor={spotlightColor} stopOpacity={0.12} />
          </LinearGradient>
          <LinearGradient id="teamBeamSides" x1="0" y1="0" x2="1" y2="0">
            <Stop offset="0%" stopColor={spotlightColor} stopOpacity={0} />
            <Stop offset={sideFadePct} stopColor={spotlightColor} stopOpacity={0.28} />
            <Stop offset="50%" stopColor={spotlightColor} stopOpacity={0.4} />
            <Stop offset={sideFadeEndPct} stopColor={spotlightColor} stopOpacity={0.28} />
            <Stop offset="100%" stopColor={spotlightColor} stopOpacity={0} />
          </LinearGradient>
          <RadialGradient id="teamGlow" cx="50%" cy="75%" r="60%">
            <Stop offset="0%" stopColor={spotlightColor} stopOpacity={0.45} />
            <Stop offset="45%" stopColor={spotlightColor} stopOpacity={0.18} />
            <Stop offset="100%" stopColor={spotlightColor} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Rect
          x={beamX}
          y={0}
          width={beamWidth}
          height={glowHeight}
          fill="url(#teamBeam)"
          mask="url(#beamMask)"
        />
        <Rect
          x={beamX}
          y={0}
          width={beamWidth}
          height={glowHeight}
          fill="url(#teamBeamSides)"
          mask="url(#beamMask)"
        />
        <Rect
          x={0}
          y={glowStart}
          width={glowWidth}
          height={glowHeightAdjusted}
          fill="url(#teamGlow)"
        />
      </SvgBase>
    </View>
  );
}

export function TeamsCarousel({ teams, onTeamPress }: TeamsCarouselProps) {
  const theme = useAppTheme();
  const { height, width } = useWindowDimensions();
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
        flexGrow: 1,
        justifyContent: 'center',
        minHeight: height,
        paddingBottom: theme.spacing.xl,
        paddingTop: theme.spacing.sm,
      },
      largeArea: {
        alignItems: 'center',
        height: largeAreaHeight,
        justifyContent: 'center',
        position: 'relative',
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
      thumbList: { flexGrow: 0, marginTop: theme.spacing['3xl'] },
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
    height,
    pageWidth,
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

  const syncSmallStrip = useCallback(
    (index: number) => {
      smallListRef.current?.scrollToIndex({ index, animated: true, viewPosition: 0.5 });
    },
    [smallListRef],
  );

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
          index: targetIndex,
          animated: true,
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
      largeListRef.current?.scrollToIndex({ index, animated: true, viewPosition: 0.5 });
      syncSmallStrip(index);
    },
    [syncSmallStrip],
  );

  const handleLargeScrollFail = useCallback(
    (info: { index: number }) => {
      largeListRef.current?.scrollToOffset({
        offset: info.index * largeInterval,
        animated: true,
      });
    },
    [largeInterval],
  );

  const handleSmallScrollFail = useCallback((info: { index: number }) => {
    smallListRef.current?.scrollToIndex({ index: info.index, animated: true });
  }, []);

  const renderLargeItem = useCallback(
    ({ item, index }: { item: Team; index: number }) => {
      const isActive = index === activeIndex;
      const blurRadius = isActive ? 0 : 6;
      return (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={item.name}
          onPress={() => onTeamPress(item.id)}
          style={[styles.largeItem, isActive ? styles.largeItemActive : styles.largeItemInactive]}
          testID={`team-hero-${item.id}`}
        >
          {item.logo ? (
            <Image
              source={{ uri: item.logo }}
              style={styles.largeLogo}
              contentFit="contain"
              blurRadius={blurRadius}
            />
          ) : (
            <View style={styles.largeLogoPlaceholder}>
              <Text style={styles.largeLogoText}>{item.name.charAt(0).toUpperCase()}</Text>
            </View>
          )}
        </Pressable>
      );
    },
    [activeIndex, onTeamPress, styles],
  );

  const renderSmallItem = useCallback(
    ({ item, index }: { item: Team; index: number }) => {
      const isActive = index === activeIndex;
      return (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={item.name}
          onPress={() => handleSmallPress(index)}
          style={[styles.thumbItem, isActive ? styles.thumbItemActive : styles.thumbItemInactive]}
          testID={`team-thumb-${item.id}`}
        >
          {item.logo ? (
            <Image source={{ uri: item.logo }} style={styles.thumbLogo} contentFit="contain" />
          ) : (
            <View style={styles.thumbLogoPlaceholder}>
              <Text style={styles.thumbLogoText}>{item.name.charAt(0).toUpperCase()}</Text>
            </View>
          )}
        </Pressable>
      );
    },
    [activeIndex, handleSmallPress, styles],
  );

  return (
    <View style={styles.container}>
      <SpotlightOverlay
        color={activeTeam?.primaryColor ?? activeTeam?.secondaryColor ?? null}
        height={height}
        width={width}
      />
      <View style={styles.largeArea}>
        <FlatList
          ref={largeListRef}
          contentContainerStyle={styles.largeListContent}
          data={teams}
          decelerationRate="fast"
          disableIntervalMomentum
          pagingEnabled
          getItemLayout={getLargeItemLayout}
          horizontal
          keyExtractor={(team: Team) => team.id}
          onScrollBeginDrag={handleLargeBeginDrag}
          onScrollEndDrag={handleLargeEndDrag}
          onMomentumScrollEnd={handleLargeMomentumEnd}
          onScrollToIndexFailed={handleLargeScrollFail}
          renderItem={renderLargeItem}
          showsHorizontalScrollIndicator={false}
          snapToAlignment="start"
          snapToInterval={largeInterval}
          style={styles.largeList}
        />
      </View>
      {activeTeam ? <Text style={styles.teamName}>{activeTeam.name}</Text> : null}
      <FlatList
        ref={smallListRef}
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
        ItemSeparatorComponent={() => <View style={styles.thumbSeparator} />}
      />
    </View>
  );
}
