import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { ArrowLeft, Check, ChevronDown, Home, X } from 'lucide-react-native';
import React, { memo, useCallback, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Modal,
  Pressable,
  StyleSheet,
  View,
  type ListRenderItemInfo,
} from 'react-native';
import { IconButton } from 'react-native-paper';
import Animated, { interpolate, useAnimatedStyle } from 'react-native-reanimated';

import { Text } from '@/core/theme';
import tokens from '@/modules/homepage/home/lib/a2VisualTokens.json';
import { Image } from '@/shared/components/SafeImage';
import { t } from '@/src/core/i18n';
import { ld } from '@/src/modules/leagues/detail/i18n/register';

import type { LeagueSeasonOption } from './LeagueContext';
import logoQuality from './leagueLogoQuality.json';
import { useLeagueHeaderModel } from './useLeagueHeaderModel';
import { useLeagueHeaderStyles } from './useLeagueHeaderStyles';

type Model = NonNullable<ReturnType<typeof useLeagueHeaderModel>>;

const LeagueSeasonOptionRow = memo(function LeagueSeasonOptionRow({
  accentColor,
  disabled,
  onSelect,
  option,
  selected,
  styles,
}: {
  accentColor: string;
  disabled: boolean;
  onSelect: (seasonId: number) => void;
  option: LeagueSeasonOption;
  selected: boolean;
  styles: ReturnType<typeof useLeagueHeaderStyles>;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled, selected }}
      disabled={disabled}
      onPress={() => onSelect(option.id)}
      style={({ pressed }) => [
        styles.seasonOption,
        selected && styles.seasonOptionSelected,
        pressed && styles.seasonOptionPressed,
      ]}
      testID={`league-header-season-option.${option.id}`}
    >
      <Text
        numberOfLines={1}
        style={[styles.seasonOptionText, selected && styles.seasonOptionTextSelected]}
      >
        {option.name}
      </Text>
      {selected ? <Check color={accentColor} size={17} /> : null}
    </Pressable>
  );
});

function HeaderBar({
  model,
  styles,
}: {
  model: Model;
  styles: ReturnType<typeof useLeagueHeaderStyles>;
}) {
  return (
    <View style={styles.headerBar}>
      <IconButton
        accessibilityLabel={ld('header.back', 'Indietro')}
        icon={({ color, size }) => <ArrowLeft color={color} size={size} />}
        iconColor={model.textPrimary}
        onPress={() => router.back()}
        size={24}
        style={styles.iconButton}
      />
      {model.seasonLabel ? (
        model.canChooseSeason ? (
          <Pressable
            accessibilityLabel={ld('header.selectSeason', 'Seleziona stagione')}
            accessibilityRole="button"
            accessibilityState={{
              disabled: model.seasonLoading,
              expanded: model.seasonPickerVisible,
            }}
            disabled={model.seasonLoading}
            onPress={() => model.setSeasonPickerVisible(true)}
            style={({ pressed }) => [styles.seasonPill, pressed && styles.seasonPillPressed]}
            testID="league-header-season"
          >
            <Text numberOfLines={1} style={styles.seasonPillText}>
              {model.seasonLabel}
            </Text>
            <ChevronDown color={model.textPrimary} size={13} />
          </Pressable>
        ) : (
          <View style={styles.seasonPill}>
            <Text numberOfLines={1} style={styles.seasonPillText}>
              {model.seasonLabel}
            </Text>
          </View>
        )
      ) : null}
      <IconButton
        accessibilityLabel={ld('header.home', 'Home')}
        icon={({ color, size }) => <Home color={color} size={size} />}
        iconColor={model.textPrimary}
        onPress={() => router.navigate('/homepage')}
        size={24}
        style={styles.iconButton}
      />
    </View>
  );
}

function LeagueIdentity({
  model,
  styles,
}: {
  model: Model;
  styles: ReturnType<typeof useLeagueHeaderStyles>;
}) {
  const [failedUri, setFailedUri] = useState<string | null>(null);
  const identityStyle = useAnimatedStyle(() => ({
    paddingVertical: interpolate(model.progress.value, [0, 1], [22, 8]),
  }));
  const logoStyle = useAnimatedStyle(() => {
    const size = interpolate(model.progress.value, [0, 1], [68, 36]);
    return { width: size, height: size };
  });
  return (
    <Animated.View
      style={[styles.heroRow, identityStyle]}
      testID="league-header-identity"
    >
      <Animated.View
        style={[styles.logoWrap, logoStyle]}
        testID="league-header-logo-wrap"
      >
        {model.leagueLogoUri && failedUri !== model.leagueLogoUri ? (
          <Image
            accessibilityLabel={model.displayName}
            contentFit="contain"
            cachePolicy="memory-disk"
            recyclingKey={model.leagueLogoUri}
            source={{ uri: model.leagueLogoUri }}
            style={styles.logo}
            onError={() => setFailedUri(model.leagueLogoUri ?? null)}
          />
        ) : (
          <Text style={styles.logoFallback} testID="league-header-logo-fallback">
            {model.displayName.slice(0, 2).toUpperCase()}
          </Text>
        )}
      </Animated.View>
      <View style={styles.heroText}>
        <Text accessibilityRole="header" numberOfLines={2} style={styles.heroName}>
          {model.displayName}
        </Text>
        {model.flagUri ? (
          <Image
            accessibilityLabel={model.data?.country ?? undefined}
            cachePolicy="memory-disk"
            contentFit="contain"
            source={{ uri: model.flagUri }}
            style={styles.countryFlag}
            testID="league-header-flag"
          />
        ) : null}
      </View>
    </Animated.View>
  );
}

function SeasonPicker({
  model,
  styles,
}: {
  model: Model;
  styles: ReturnType<typeof useLeagueHeaderStyles>;
}) {
  const renderSeasonOption = useCallback(
    ({ item }: ListRenderItemInfo<LeagueSeasonOption>) => (
      <LeagueSeasonOptionRow
        accentColor={model.theme.colors.accent}
        disabled={model.seasonLoading}
        onSelect={model.handleSelectSeason}
        option={item}
        selected={item.id === model.data?.season}
        styles={styles}
      />
    ),
    [
      model.data?.season,
      model.handleSelectSeason,
      model.seasonLoading,
      model.theme.colors.accent,
      styles,
    ],
  );
  return (
    <Modal
      animationType={model.reduceMotion ? 'none' : 'fade'}
      onRequestClose={() => model.setSeasonPickerVisible(false)}
      statusBarTranslucent
      transparent
      visible={model.seasonPickerVisible}
    >
      <View style={styles.seasonModalRoot}>
        <Pressable
          accessibilityLabel={t('common.close', 'Chiudi')}
          accessibilityRole="button"
          onPress={() => model.setSeasonPickerVisible(false)}
          style={styles.seasonBackdrop}
          testID="league-header-season-backdrop"
        />
        <View accessibilityViewIsModal style={styles.seasonModalPanel}>
          <View style={styles.seasonModalHeader}>
            <Text style={styles.seasonModalTitle}>
              {ld('header.selectSeason', 'Seleziona stagione')}
            </Text>
            <IconButton
              accessibilityLabel={t('common.close', 'Chiudi')}
              icon={({ color, size }) => <X color={color} size={size} />}
              iconColor={model.theme.colors.textPrimary}
              onPress={() => model.setSeasonPickerVisible(false)}
              size={20}
              style={styles.iconButton}
            />
          </View>
          <FlatList
            contentContainerStyle={styles.seasonList}
            data={model.seasonOptions}
            keyExtractor={(option) => String(option.id)}
            renderItem={renderSeasonOption}
            showsVerticalScrollIndicator={false}
            style={styles.seasonListScroll}
          />
        </View>
      </View>
    </Modal>
  );
}

export function LeagueHeaderContent({ model }: { model: Model }) {
  const styles = useLeagueHeaderStyles();
  const geometry = (
    tokens.leagues as Record<
      string,
      { gradientMidBlend: number; gradientEndX: number; gradientEndY: number }
    >
  )[model.data?.id ?? ''];
  const { gradientStartColor: start, gradientEndColor: end } = model.palette;
  const mix = geometry?.gradientMidBlend ?? 0.5;
  const mid = `#${[1, 3, 5]
    .map((offset) =>
      Math.round(
        parseInt(start.slice(offset, offset + 2), 16) * (1 - mix) +
          parseInt(end.slice(offset, offset + 2), 16) * mix,
      )
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')}`;
  const topBarHeightStyle = useAnimatedStyle(() => ({
    height: interpolate(model.progress.value, [0, 1], [52, 0]),
  }));
  const topBarOpacityStyle = useAnimatedStyle(() => ({
    opacity: interpolate(model.progress.value, [0, 0.65, 1], [1, 0, 0]),
  }));
  const watermarkStyle = useAnimatedStyle(() => ({
    opacity: interpolate(model.progress.value, [0, 1], [0.24, 0]),
  }));
  return (
    <View>
      <View
        style={[styles.headerBackground, { paddingTop: model.insets.top }]}
        testID="league-header"
      >
        <LinearGradient
          colors={[start, mid, end]}
          locations={[0, 0.5, 1]}
          start={{ x: 0, y: 0 }}
          end={{ x: geometry?.gradientEndX ?? 0.84, y: geometry?.gradientEndY ?? 0.4 }}
          style={styles.gradient}
          pointerEvents="none"
          testID="league-header-gradient"
        />
        <Animated.View
          pointerEvents="none"
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          style={[StyleSheet.absoluteFill, watermarkStyle]}
          testID="league-header-watermark"
        >
          <LeagueWatermark uri={model.leagueLogoUri} styles={styles} />
        </Animated.View>
        <LinearGradient
          colors={['rgba(0,0,0,.58)', 'rgba(0,0,0,.22)', 'rgba(0,0,0,0)']}
          locations={[0, 0.58, 1]}
          start={{ x: 0, y: 0.5 }}
          end={{ x: 1, y: 0.5 }}
          style={StyleSheet.absoluteFill}
          pointerEvents="none"
        />
        <Animated.View
          style={[styles.headerBarClip, topBarHeightStyle, topBarOpacityStyle]}
          pointerEvents={model.collapsed ? 'none' : 'auto'}
          accessibilityElementsHidden={model.collapsed}
          importantForAccessibility={model.collapsed ? 'no-hide-descendants' : 'auto'}
          testID="league-header-topbar"
        >
          <HeaderBar model={model} styles={styles} />
        </Animated.View>
        <LeagueIdentity model={model} styles={styles} />
      </View>
      {model.seasonLoading ? (
        <View
          style={styles.statusRow}
          accessibilityLiveRegion="polite"
          testID="league-header-season-loading"
        >
          <ActivityIndicator color="#FFFFFF" size="small" />
          <Text style={styles.statusText}>
            {ld('state.loadingSeason', 'Caricamento stagione {{season}}…', {
              season:
                model.seasonOptions.find((option) => option.id === model.pendingSeason)?.name ?? '',
            })}
          </Text>
        </View>
      ) : model.error ? (
        <View
          style={styles.statusRow}
          accessibilityRole="alert"
          testID="league-header-season-error"
        >
          <Text style={styles.statusText}>{model.error}</Text>
          <Pressable
            accessibilityRole="button"
            onPress={model.retry}
            style={styles.retry}
            testID="league.season.retry"
          >
            <Text style={styles.retryText}>{ld('state.retry', 'Riprova')}</Text>
          </Pressable>
        </View>
      ) : null}
      <SeasonPicker model={model} styles={styles} />
    </View>
  );
}

function LeagueWatermark({
  uri,
  styles,
}: {
  uri: string | null | undefined;
  styles: ReturnType<typeof useLeagueHeaderStyles>;
}) {
  const [readyUri, setReadyUri] = useState<string | null>(null);
  const verified = Object.values(logoQuality.logos).find((logo) => logo.uri === uri);
  if (!uri || !verified?.watermarkEligible) return null;
  return (
    <Image
      contentFit="contain"
      cachePolicy="memory-disk"
      recyclingKey={uri}
      source={{ uri }}
      style={[styles.watermark, readyUri === uri ? styles.visible : styles.hidden]}
      onLoad={(event) => {
        if (event.source.width >= 128 && event.source.height >= 128) setReadyUri(uri);
      }}
      onError={() => setReadyUri(null)}
    />
  );
}
