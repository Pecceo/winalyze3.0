import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { ArrowLeft, ChevronsDown, ChevronsUp, Home } from 'lucide-react-native';
import React, { useMemo } from 'react';
import { View, type ColorValue } from 'react-native';
import { IconButton, TouchableRipple } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Text, useAppTheme } from '@/core/theme';
import { STADIUM_ICON_WHITE, WHISTLE_ICON_WHITE } from '@/shared/assets/images';
import { EventIcon } from '@/shared/components/EventIcon';
import { Image } from '@/shared/components/SafeImage';

import { createMatchHeaderStyles } from './MatchHeaderStyles';
import type { MatchHeaderModel } from './useMatchHeaderModel';
import { formatPlayerName } from './utils';

type HeaderStyles = ReturnType<typeof createMatchHeaderStyles>;

const shade = (hex: string, amount: number): string => {
  const match = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  if (!match) return hex;
  const clamp = (value: number) => Math.max(0, Math.min(255, Math.round(value)));
  const red = clamp(parseInt(match[1], 16) * (1 - amount));
  const green = clamp(parseInt(match[2], 16) * (1 - amount));
  const blue = clamp(parseInt(match[3], 16) * (1 - amount));
  return `rgb(${red}, ${green}, ${blue})`;
};

function HeaderBar({
  model,
  styles,
  textPrimary,
  topInset,
}: {
  model: MatchHeaderModel;
  styles: HeaderStyles;
  textPrimary: string;
  topInset: number;
}) {
  const theme = useAppTheme();
  return (
    <View style={[styles.headerBar, { paddingTop: theme.spacing.md + topInset }]}>
      <IconButton
        accessibilityLabel="Indietro"
        icon={({ color, size }) => <ArrowLeft color={color} size={size} />}
        iconColor={textPrimary}
        onPress={model.handleBackPress}
        size={24}
        style={styles.iconButton}
      />
      <View style={styles.metaWrap}>
        {model.showHeaderMeta ? (
          <>
            <Text numberOfLines={1} style={styles.metaTitle}>
              {model.headerMeta}
            </Text>
            <Text numberOfLines={1} style={styles.metaSubtitle}>
              {model.roundLabel}
            </Text>
          </>
        ) : null}
      </View>
      <IconButton
        accessibilityLabel="Home"
        icon={({ color, size }) => <Home color={color} size={size} />}
        iconColor={textPrimary}
        onPress={() => router.push('/')}
        size={24}
        style={styles.iconButton}
      />
    </View>
  );
}

function TeamColumn({
  id,
  logo,
  name,
  styles,
}: {
  id: string | number;
  logo?: string | null;
  name?: string | null;
  styles: HeaderStyles;
}) {
  return (
    <View style={styles.teamColumn}>
      <TouchableRipple
        borderless={false}
        onPress={() => router.push(`/team/${id}`)}
        style={styles.logoTile}
      >
        <Image
          cachePolicy="memory-disk"
          contentFit="contain"
          source={{ uri: logo ?? undefined }}
          style={styles.logoImage}
          transition={1000}
        />
      </TouchableRipple>
      <Text numberOfLines={2} style={styles.teamName}>
        {name}
      </Text>
    </View>
  );
}

function MatchCenter({ model, styles }: { model: MatchHeaderModel; styles: HeaderStyles }) {
  if (model.centerLabel) {
    return (
      <Text numberOfLines={1} style={styles.centerLabel}>
        {model.centerLabel}
      </Text>
    );
  }
  if (model.isFinished) {
    return (
      <>
        <View style={styles.scoreRow}>
          <Text style={styles.score}>{model.matchData.score_home}</Text>
          <View style={styles.scoreSep} />
          <Text style={styles.score}>{model.matchData.score_away}</Text>
        </View>
        {model.hasPenaltyShootout ? (
          <Text numberOfLines={1} style={styles.dcr}>
            {model.penaltyScoreLabel}
          </Text>
        ) : null}
      </>
    );
  }
  return (
    <>
      <Text
        accessibilityLabel={model.dateAccessibilityLabel}
        adjustsFontSizeToFit
        minimumFontScale={0.85}
        numberOfLines={1}
        style={styles.dateBig}
      >
        {model.dayMonthLabel}
      </Text>
      <Text adjustsFontSizeToFit minimumFontScale={0.85} numberOfLines={1} style={styles.timeBig}>
        {model.formattedTime}
      </Text>
    </>
  );
}

function TeamsRow({ model, styles }: { model: MatchHeaderModel; styles: HeaderStyles }) {
  return (
    <View style={styles.teamsRow}>
      <TeamColumn
        id={model.matchData.home_team_id}
        logo={model.matchData.home_team?.logo}
        name={model.matchData.home_team?.name}
        styles={styles}
      />
      <View style={styles.centerCol}>
        <MatchCenter model={model} styles={styles} />
      </View>
      <TeamColumn
        id={model.matchData.away_team_id}
        logo={model.matchData.away_team?.logo}
        name={model.matchData.away_team?.name}
        styles={styles}
      />
    </View>
  );
}

function Scorers({
  model,
  styles,
  textPrimary,
}: {
  model: MatchHeaderModel;
  styles: HeaderStyles;
  textPrimary: string;
}) {
  if (!model.isFinished || !model.hasScorers) return null;
  return (
    <View style={styles.scorersBlock}>
      <View style={styles.scorersRow}>
        <View style={styles.homeScorers}>
          {model.visibleHomeEvents.map((event, index) => (
            <View key={index} style={styles.homeEventRow}>
              <View style={styles.eventIconWrap}>
                <EventIcon size="small" typeId={event.type ?? 0} />
              </View>
              <Text ellipsizeMode="tail" numberOfLines={1} style={styles.eventName}>
                {formatPlayerName(event.display_name || event.name)}
              </Text>
              <Text style={styles.eventMinute}>{`${event.minute}'`}</Text>
            </View>
          ))}
        </View>
        <View style={styles.awayScorers}>
          {model.visibleAwayEvents.map((event, index) => (
            <View key={index} style={styles.awayEventRow}>
              <Text style={styles.eventMinute}>{`${event.minute}'`}</Text>
              <Text ellipsizeMode="tail" numberOfLines={1} style={styles.eventName}>
                {formatPlayerName(event.display_name || event.name)}
              </Text>
              <View style={styles.eventIconWrap}>
                <EventIcon size="small" typeId={event.type ?? 0} />
              </View>
            </View>
          ))}
        </View>
      </View>
      {model.hasMoreScorers ? (
        <TouchableRipple
          onPress={() => model.setShowAllScorers((previous) => !previous)}
          style={styles.expandButton}
        >
          {model.showAllScorers ? (
            <ChevronsUp color={textPrimary} size={22} />
          ) : (
            <ChevronsDown color={textPrimary} size={22} />
          )}
        </TouchableRipple>
      ) : null}
    </View>
  );
}

function Shootout({ model, styles }: { model: MatchHeaderModel; styles: HeaderStyles }) {
  if (!model.isFinished || !model.hasPenaltyShootout) return null;
  const renderSeries = (attempts: MatchHeaderModel['safeHomeShootout']) => (
    <View style={styles.shootoutSeries}>
      {attempts.map((attempt) => (
        <View key={attempt.id} style={styles.shootoutAttempt}>
          <Text style={styles.shootoutNumber}>{attempt.teamAttemptNumber}</Text>
          <View
            style={[
              styles.shootoutDot,
              attempt.scored ? styles.shootoutDotScored : styles.shootoutDotMissed,
            ]}
          />
        </View>
      ))}
    </View>
  );
  return (
    <View style={styles.shootoutBlock}>
      <Text numberOfLines={1} style={styles.shootoutTitle}>
        {model.shootoutTitle}
      </Text>
      <View style={styles.shootoutRow}>
        <View style={styles.shootoutHome}>{renderSeries(model.safeHomeShootout)}</View>
        <View style={styles.shootoutAway}>{renderSeries(model.safeAwayShootout)}</View>
      </View>
    </View>
  );
}

function MatchInfo({ model, styles }: { model: MatchHeaderModel; styles: HeaderStyles }) {
  if (!model.showInfoRow) return null;
  return (
    <>
      <View style={styles.divider} />
      <View style={styles.infoRow}>
        <View style={styles.infoChip}>
          <Image contentFit="contain" source={WHISTLE_ICON_WHITE} style={styles.infoIcon} />
          <Text numberOfLines={1} style={styles.infoText}>
            {model.refereeLabel}
          </Text>
        </View>
        <View style={styles.infoChip}>
          <Image contentFit="contain" source={STADIUM_ICON_WHITE} style={styles.infoIcon} />
          <Text numberOfLines={1} style={styles.infoText}>
            {model.stadiumLabel}
          </Text>
        </View>
      </View>
    </>
  );
}

export function MatchHeaderContent({ model }: { model: MatchHeaderModel }) {
  const theme = useAppTheme();
  const insets = useSafeAreaInsets();
  const textPrimary = theme.colors.white;
  const brandBlue = theme.colors.matchBrand ?? theme.colors.info;
  const logoTileSize = Math.round(theme.spacing['6xl'] * 1.3);
  const scoreLineHeight = Math.round(theme.fontSizes.display * 1.14);
  const styles = useMemo(
    () =>
      createMatchHeaderStyles({
        centerColWidth: Math.max(
          logoTileSize,
          theme.spacing['9xl'] ?? theme.spacing['8xl'] ?? logoTileSize,
        ),
        dateFontSize: theme.fontSizes.md ?? theme.fontSizes.sm,
        logoImageSize: logoTileSize - theme.spacing.sm * 2,
        logoTileSize,
        penaltyDotSize: Math.round(theme.spacing.sm),
        scoreDashWidth: Math.round(theme.fontSizes.display * 0.34),
        scoreLineHeight,
        textMuted: 'rgba(255, 255, 255, 0.5)',
        textPrimary,
        textSecondary: 'rgba(255, 255, 255, 0.72)',
        theme,
      }),
    [logoTileSize, scoreLineHeight, textPrimary, theme],
  );
  const backgroundColors = [brandBlue, shade(brandBlue, 0.4)] as [ColorValue, ColorValue];

  return (
    <View style={styles.headerContainer}>
      <LinearGradient
        colors={backgroundColors}
        end={{ x: 0, y: 1 }}
        start={{ x: 0, y: 0 }}
        style={styles.headerBackground}
      >
        <HeaderBar model={model} styles={styles} textPrimary={textPrimary} topInset={insets.top} />
        <TeamsRow model={model} styles={styles} />
        <Scorers model={model} styles={styles} textPrimary={textPrimary} />
        <Shootout model={model} styles={styles} />
        <MatchInfo model={model} styles={styles} />
      </LinearGradient>
    </View>
  );
}
