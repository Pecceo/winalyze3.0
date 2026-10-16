import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { ArrowLeft, Check, ChevronDown, Home, X } from 'lucide-react-native';
import React, { memo, useCallback } from 'react';
import { FlatList, Modal, Pressable, View, type ListRenderItemInfo } from 'react-native';
import { IconButton } from 'react-native-paper';

import { Text } from '@/core/theme';
import { Image } from '@/shared/components/SafeImage';
import { t } from '@/src/core/i18n';
import { ld } from '@/src/modules/leagues/detail/i18n/register';

import type { LeagueSeasonOption } from './LeagueContext';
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
    <View style={[styles.headerBar, { paddingTop: model.theme.spacing.md + model.insets.top }]}>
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
        onPress={() => router.push('/')}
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
  return (
    <View style={styles.heroRow}>
      {model.loading ? (
        <View style={styles.logoWrapSkeleton} />
      ) : (
        <View style={styles.logoWrap} testID="league-header-logo-wrap">
          {model.leagueLogoUri ? (
            <Image contentFit="contain" source={{ uri: model.leagueLogoUri }} style={styles.logo} />
          ) : null}
        </View>
      )}
      <View style={styles.heroText}>
        {model.loading ? (
          <>
            <View style={styles.skeletonLine} />
            <View style={styles.skeletonLineShort} />
          </>
        ) : (
          <>
            <Text adjustsFontSizeToFit numberOfLines={1} style={styles.heroName}>
              {model.displayName}
            </Text>
            <View style={styles.countryRow}>
              {model.flagUri ? (
                <Image
                  cachePolicy="memory-disk"
                  contentFit="cover"
                  source={{ uri: model.flagUri }}
                  style={styles.countryFlag}
                />
              ) : null}
              <Text numberOfLines={1} style={styles.countryText}>
                {model.countryLine}
              </Text>
            </View>
          </>
        )}
      </View>
    </View>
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
      animationType="fade"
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
        <View style={styles.seasonModalPanel}>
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
  const styles = useLeagueHeaderStyles({
    resolvedText: model.resolvedText,
    textPrimary: model.textPrimary,
  });
  return (
    <View>
      <LinearGradient
        colors={model.backgroundColors}
        end={{ x: 1, y: 1 }}
        start={{ x: 0, y: 0 }}
        style={[
          styles.headerBackground,
          model.resolvedBackground ? { backgroundColor: model.resolvedBackground } : null,
        ]}
      >
        <HeaderBar model={model} styles={styles} />
        <LeagueIdentity model={model} styles={styles} />
        {!model.loading && model.showProgress ? (
          <View style={styles.progressBlock}>
            <View style={styles.progressLabelRow}>
              <Text style={styles.progressLabel}>{model.matchdayLabel}</Text>
              {model.progressDetail ? (
                <Text numberOfLines={1} style={styles.progressDetail}>
                  {model.progressDetail}
                </Text>
              ) : null}
            </View>
            <View style={styles.progressTrack}>
              <View
                style={[
                  styles.progressFill,
                  { width: `${Math.round(model.progressRatio * 100)}%` },
                ]}
              />
            </View>
          </View>
        ) : null}
        {!!model.error && !model.loading ? (
          <View style={styles.statusRow}>
            <Text style={styles.errorText}>{model.error}</Text>
          </View>
        ) : null}
      </LinearGradient>
      <SeasonPicker model={model} styles={styles} />
    </View>
  );
}
