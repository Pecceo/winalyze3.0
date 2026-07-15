// File: src/modules/leagues/teams/components/TeamsCarousel.tsx
// Descrizione: Vetrina squadre in stile MLS: hero centrale con lo stemma grande scorrevole
//   (paging), nome squadra, pannello dati della squadra attiva (posizione·punti, forma,
//   prossima partita) e strip inferiore delle miniature.
// Responsabilità: Presentazionale puro; naviga via onTeamPress.
// Utilizzo: Usato da TeamList con le righe di useTeamsDirectory.

import { Image } from 'expo-image';
import { CalendarClock } from 'lucide-react-native';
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

import { getLocale } from '@/core/i18n';
import { Text, useAppTheme } from '@/core/theme';

import type { TeamDirectoryRow } from '../hooks/useTeamsDirectory';
import { lt } from '../i18n/register';

type TeamsCarouselProps = {
  rows: TeamDirectoryRow[];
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

function formatNextDate(dateISO: string): string | null {
  const date = new Date(dateISO);
  if (Number.isNaN(date.getTime())) return null;
  const day = date.toLocaleDateString(getLocale(), { weekday: 'short', day: '2-digit' });
  const time = date.toLocaleTimeString(getLocale(), { hour: '2-digit', minute: '2-digit' });
  return `${day} · ${time}`;
}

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

export function TeamsCarousel({ rows, onTeamPress }: TeamsCarouselProps) {
  const theme = useAppTheme();
  const { width } = useWindowDimensions();
  const largeLogoSize = Math.round(clamp(width * 0.46, 140, 210));
  const pageWidth = width;
  const largeInterval = pageWidth;
  const smallLogoSize = Math.round(clamp(width * 0.16, 44, 64));
  const smallItemGap = theme.spacing.sm;
  const largeAreaHeight = largeLogoSize + theme.spacing['3xl'];
  const smallItemWidth = smallLogoSize + smallItemGap;

  const [activeIndex, setActiveIndex] = useState(0);
  const largeListRef = useRef<FlatList<TeamDirectoryRow>>(null);
  const smallListRef = useRef<FlatList<TeamDirectoryRow>>(null);
  const dragStartOffsetRef = useRef(0);
  const dragStartIndexRef = useRef(0);
  const programmaticScrollRef = useRef(false);

  useEffect(() => {
    if (activeIndex >= rows.length) setActiveIndex(0);
  }, [activeIndex, rows.length]);

  const activeTeam = rows[activeIndex];

  const styles = useMemo(() => {
    const next: {
      container: ViewStyle;
      heroWrap: ViewStyle;
      largeArea: ViewStyle;
      largeItem: ViewStyle;
      largeItemActive: ViewStyle;
      largeItemInactive: ViewStyle;
      largeList: ViewStyle;
      largeLogo: ImageStyle;
      largeLogoPlaceholder: ViewStyle;
      largeLogoText: TextStyle;
      teamName: TextStyle;
      metaRow: ViewStyle;
      metaText: TextStyle;
      metaStrong: TextStyle;
      formRow: ViewStyle;
      formDot: ViewStyle;
      nextPill: ViewStyle;
      nextText: TextStyle;
      nextStrong: TextStyle;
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
        width: largeInterval,
      },
      largeItemActive: { opacity: 1, transform: [{ scale: 1 }] },
      largeItemInactive: { opacity: 0.4, transform: [{ scale: 0.82 }] },
      largeList: { flexGrow: 0, width: '100%' },
      largeLogo: {
        height: largeLogoSize,
        width: largeLogoSize,
      },
      largeLogoPlaceholder: {
        alignItems: 'center',
        backgroundColor: theme.colors.surfaceAlt ?? theme.colors.surface,
        borderColor: theme.colors.borderStrong,
        borderRadius: theme.radius.xl,
        borderWidth: 1,
        height: largeLogoSize,
        justifyContent: 'center',
        width: largeLogoSize,
      },
      largeLogoText: {
        color: theme.colors.textSecondary,
        fontFamily: theme.fonts.bold,
        fontSize: theme.fontSizes['2xl'],
      },
      teamName: {
        color: theme.colors.textPrimary,
        fontFamily: theme.fonts.bold,
        fontSize: theme.fontSizes.xl,
        marginTop: theme.spacing.md,
        textAlign: 'center',
      },
      metaRow: {
        alignItems: 'center',
        flexDirection: 'row',
        gap: theme.spacing.sm,
        marginTop: theme.spacing.xs,
      },
      metaText: {
        color: theme.colors.textSecondary,
        fontFamily: theme.fonts.medium,
        fontSize: theme.fontSizes.sm,
      },
      metaStrong: { color: theme.colors.textPrimary, fontFamily: theme.fonts.semibold },
      formRow: { flexDirection: 'row', gap: 3 },
      formDot: { borderRadius: 4, height: 8, width: 8 },
      nextPill: {
        alignItems: 'center',
        backgroundColor: theme.colors.surface,
        borderColor: theme.colors.border,
        borderRadius: theme.radius.pill,
        borderWidth: 1,
        flexDirection: 'row',
        gap: theme.spacing.xs,
        marginTop: theme.spacing.md,
        maxWidth: '90%',
        paddingHorizontal: theme.spacing.md,
        paddingVertical: theme.spacing.xs,
      },
      nextText: {
        color: theme.colors.textSecondary,
        fontFamily: theme.fonts.medium,
        fontSize: theme.fontSizes.xs,
      },
      nextStrong: { color: theme.colors.textPrimary, fontFamily: theme.fonts.semibold },
      thumbItem: {
        alignItems: 'center',
        borderRadius: theme.radius.md,
        height: smallLogoSize,
        justifyContent: 'center',
        width: smallLogoSize,
      },
      thumbItemActive: {
        backgroundColor: theme.colors.surface,
        borderColor: theme.colors.accent,
        borderWidth: 2,
      },
      thumbItemInactive: {
        backgroundColor: theme.colors.transparent,
        borderColor: theme.colors.border,
        borderWidth: 1,
      },
      thumbList: {
        flexGrow: 0,
        marginTop: theme.spacing['3xl'],
      },
      thumbListContent: { paddingHorizontal: theme.spacing.lg },
      thumbLogo: {
        height: smallLogoSize * 0.72,
        width: smallLogoSize * 0.72,
      },
      thumbLogoPlaceholder: {
        alignItems: 'center',
        backgroundColor: theme.colors.surfaceAlt ?? theme.colors.surface,
        borderRadius: theme.radius.sm,
        height: smallLogoSize * 0.72,
        justifyContent: 'center',
        width: smallLogoSize * 0.72,
      },
      thumbLogoText: {
        color: theme.colors.textMuted,
        fontFamily: theme.fonts.semibold,
        fontSize: theme.fontSizes.xs,
      },
      thumbSeparator: { width: smallItemGap },
    };

    return next;
  }, [largeAreaHeight, largeInterval, largeLogoSize, smallItemGap, smallLogoSize, theme]);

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
    [getIndexFromOffset, largeInterval, syncSmallStrip, rows.length],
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
    ({ item, index }: { item: TeamDirectoryRow; index: number }) => {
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
    [activeIndex, onTeamPress, styles],
  );

  const renderSmallItem = useCallback(
    ({ item, index }: { item: TeamDirectoryRow; index: number }) => {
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
    [activeIndex, handleSmallPress, styles],
  );

  const formDots = (activeTeam?.form ?? '').split('').slice(0, 5);
  const hasMeta =
    typeof activeTeam?.position === 'number' || typeof activeTeam?.points === 'number';
  const nextDate = activeTeam?.nextFixture ? formatNextDate(activeTeam.nextFixture.date) : null;
  const nextVenueLabel = activeTeam?.nextFixture
    ? activeTeam.nextFixture.isHome
      ? lt('card.nextHome', 'in casa vs {{opponent}}', {
          opponent: activeTeam.nextFixture.opponentName ?? '',
        })
      : lt('card.nextAway', 'in trasferta vs {{opponent}}', {
          opponent: activeTeam.nextFixture.opponentName ?? '',
        })
    : null;

  return (
    <View style={styles.container} testID="teams.carousel">
      <View style={styles.heroWrap}>
        <View style={styles.largeArea} testID="teams.carousel.hero">
          <FlatList
            ref={largeListRef}
            data={rows}
            decelerationRate="fast"
            disableIntervalMomentum
            getItemLayout={getLargeItemLayout}
            horizontal
            keyExtractor={(team: TeamDirectoryRow) => team.id}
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

        {activeTeam ? (
          <>
            <Text style={styles.teamName} numberOfLines={1}>
              {activeTeam.name}
            </Text>

            {hasMeta || formDots.length > 0 ? (
              <View style={styles.metaRow}>
                {hasMeta ? (
                  <Text style={styles.metaText}>
                    {typeof activeTeam.position === 'number' ? (
                      <Text style={styles.metaStrong}>{`${activeTeam.position}°`}</Text>
                    ) : null}
                    {typeof activeTeam.position === 'number' &&
                    typeof activeTeam.points === 'number'
                      ? ' · '
                      : ''}
                    {typeof activeTeam.points === 'number'
                      ? lt('card.points', '{{points}} pt', { points: String(activeTeam.points) })
                      : ''}
                  </Text>
                ) : null}
                {formDots.length > 0 ? (
                  <View style={styles.formRow}>
                    {formDots.map((result, index) => {
                      const color =
                        result === 'W'
                          ? theme.colors.success
                          : result === 'D'
                            ? theme.colors.warning
                            : result === 'L'
                              ? theme.colors.danger
                              : theme.colors.textMuted;
                      return (
                        <View
                          key={`form-${index}`}
                          style={[styles.formDot, { backgroundColor: color }]}
                        />
                      );
                    })}
                  </View>
                ) : null}
              </View>
            ) : null}

            {nextVenueLabel && nextDate ? (
              <View style={styles.nextPill}>
                <CalendarClock size={13} color={theme.colors.textMuted} />
                <Text style={styles.nextText} numberOfLines={1}>
                  {lt('card.next', 'Prossima:')}{' '}
                  <Text style={styles.nextStrong}>{nextVenueLabel}</Text>
                  {` · ${nextDate}`}
                </Text>
              </View>
            ) : null}
          </>
        ) : null}
      </View>

      <FlatList
        ref={smallListRef}
        ItemSeparatorComponent={() => <View style={styles.thumbSeparator} />}
        contentContainerStyle={styles.thumbListContent}
        data={rows}
        decelerationRate={0.999}
        getItemLayout={getSmallItemLayout}
        horizontal
        keyExtractor={(team: TeamDirectoryRow) => team.id}
        onScrollToIndexFailed={handleSmallScrollFail}
        renderItem={renderSmallItem}
        showsHorizontalScrollIndicator={false}
        style={styles.thumbList}
        testID="teams.carousel.thumbList"
      />
    </View>
  );
}

export { TeamsCarousel as DefaultTeamsCarousel };
