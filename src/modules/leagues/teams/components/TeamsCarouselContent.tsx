import { useCallback } from 'react';
import { FlatList, Pressable, View } from 'react-native';
import type { ImageStyle, TextStyle, ViewStyle } from 'react-native';

import { Text, useAppTheme } from '@/core/theme';
import { Image } from '@/shared/components/SafeImage';

import type { TeamDirectoryRow } from '../hooks/useTeamsDirectory';
import { lt } from '../i18n/register';

import type { TeamsCarouselModel } from './useTeamsCarouselModel';

type TeamLogoArtProps = {
  logo: string | null | undefined;
  name: string;
  placeholderStyle: ViewStyle;
  placeholderTextStyle: TextStyle;
  style: ImageStyle;
};

type TeamsCarouselContentProps = {
  model: TeamsCarouselModel;
  rows: TeamDirectoryRow[];
};

function TeamLogoArt({
  logo,
  name,
  placeholderStyle,
  placeholderTextStyle,
  style,
}: TeamLogoArtProps) {
  const uri = typeof logo === 'string' ? logo.trim() : '';

  if (uri) return <Image contentFit="contain" source={{ uri }} style={style} />;

  return (
    <View style={placeholderStyle}>
      <Text style={placeholderTextStyle}>{name.charAt(0).toUpperCase()}</Text>
    </View>
  );
}

export function TeamsCarouselContent({ model, rows }: TeamsCarouselContentProps) {
  const theme = useAppTheme();
  const {
    activeTeam,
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
  } = model;
  const renderLargeItem = useCallback(
    ({ item, index }: { item: TeamDirectoryRow; index: number }) => {
      const isActive = index === resolvedActiveIndex;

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
    [onTeamPress, resolvedActiveIndex, styles],
  );
  const renderSmallItem = useCallback(
    ({ item, index }: { item: TeamDirectoryRow; index: number }) => {
      const isActive = index === resolvedActiveIndex;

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
    [handleSmallPress, resolvedActiveIndex, styles],
  );
  const formDots = (activeTeam?.form ?? '')
    .split('')
    .slice(0, 5)
    .map((result, position) => ({
      key: `${activeTeam?.id ?? 'team'}:form-slot:${position}`,
      result,
    }));
  const hasMeta =
    typeof activeTeam?.position === 'number' || typeof activeTeam?.points === 'number';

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
                    {formDots.map((dot) => {
                      const color =
                        dot.result === 'W'
                          ? theme.colors.success
                          : dot.result === 'D'
                            ? theme.colors.warning
                            : dot.result === 'L'
                              ? theme.colors.danger
                              : theme.colors.textMuted;
                      return (
                        <View key={dot.key} style={[styles.formDot, { backgroundColor: color }]} />
                      );
                    })}
                  </View>
                ) : null}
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
        decelerationRate="fast"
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
