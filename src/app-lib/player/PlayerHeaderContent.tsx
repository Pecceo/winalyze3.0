import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { ArrowLeft, Cake, Check, ChevronDown, FileText, Home, Ruler, X } from 'lucide-react-native';
import React, { memo, useCallback, useMemo } from 'react';
import {
  FlatList,
  Modal,
  Pressable,
  ScrollView,
  View,
  type ColorValue,
  type ListRenderItemInfo,
} from 'react-native';
import { IconButton } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Text, useAppTheme } from '@/core/theme';
import { type PlayerSeasonOption } from '@/modules/player/common/competitionScope';
import { Image } from '@/shared/components/SafeImage';

import { pd } from './i18n/register';
import { createPlayerHeaderStyles } from './PlayerHeaderStyles';
import type { PlayerHeaderModel } from './usePlayerHeaderModel';

const withAlpha = (hex: string, alpha: number) => {
  const match = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return match
    ? `rgba(${parseInt(match[1], 16)}, ${parseInt(match[2], 16)}, ${parseInt(match[3], 16)}, ${alpha})`
    : hex;
};

const CompetitionRow = memo(function CompetitionRow({
  choice,
  onSelect,
  selected,
}: {
  choice: PlayerHeaderModel['competitionChoices'][number];
  onSelect: PlayerHeaderModel['selectCompetition'];
  selected: boolean;
}) {
  const theme = useAppTheme();
  const styles = useMemo(
    () => ({
      option: {
        alignItems: 'center' as const,
        flexDirection: 'row' as const,
        justifyContent: 'space-between' as const,
        paddingHorizontal: theme.spacing.md,
        paddingVertical: theme.spacing.md,
      },
      optionActive: { backgroundColor: theme.colors.surfaceAlt },
      text: { color: theme.colors.textPrimary, fontSize: theme.fontSizes.md },
      textActive: { fontFamily: theme.fonts.semibold },
    }),
    [theme],
  );
  const handlePress = useCallback(() => onSelect(choice.leagueId), [choice.leagueId, onSelect]);
  return (
    <Pressable onPress={handlePress} style={[styles.option, selected ? styles.optionActive : null]}>
      <Text style={[styles.text, selected ? styles.textActive : null]}>{choice.label}</Text>
      {selected ? <Check size={17} color={theme.colors.info} /> : null}
    </Pressable>
  );
});

function SeasonStrip({
  model,
  styles,
}: {
  model: PlayerHeaderModel;
  styles: ReturnType<typeof createPlayerHeaderStyles>;
}) {
  const renderSeason = useCallback(
    ({ item }: ListRenderItemInfo<PlayerSeasonOption>) => {
      const selected = model.effectiveSeasonKey === item.key;
      return (
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ selected }}
          accessibilityLabel={`${pd('header.season', 'Stagione')} ${item.label}`}
          onLayout={(event) => model.handleSeasonOptionLayout(item.key, event)}
          onPress={() => model.selectSeason(item.key)}
          style={[
            styles.seasonOption,
            selected ? styles.seasonOptionActive : null,
            !model.canSelectCompetition ? styles.seasonOptionDisabled : null,
          ]}
          disabled={!model.canSelectCompetition}
        >
          <Text
            style={[styles.seasonOptionText, selected ? styles.seasonOptionTextActive : null]}
            numberOfLines={1}
          >
            {item.label}
          </Text>
        </Pressable>
      );
    },
    [model, styles],
  );
  if (model.seasonOptions.length === 0) return null;
  return (
    <FlatList
      ref={model.seasonListRef}
      horizontal
      data={model.seasonOptions}
      keyExtractor={(item) => item.key}
      renderItem={renderSeason}
      showsHorizontalScrollIndicator={false}
      style={styles.seasonStrip}
      contentContainerStyle={styles.seasonStripContent}
      onContentSizeChange={model.handleSeasonContentSizeChange}
      onLayout={model.handleSeasonStripLayout}
    />
  );
}

function PlayerHero({
  model,
  styles,
  textPrimary,
}: {
  model: PlayerHeaderModel;
  styles: ReturnType<typeof createPlayerHeaderStyles>;
  textPrimary: string;
}) {
  return (
    <>
      <View style={styles.heroRow}>
        <View style={styles.avatarWrap}>
          <Pressable
            accessibilityRole={model.portraitUri ? 'imagebutton' : 'image'}
            accessibilityLabel={pd('header.openPortrait', 'Apri foto giocatore')}
            disabled={!model.portraitUri}
            onPress={model.openPortraitModal}
            style={styles.avatarButton}
          >
            <View style={styles.avatar}>
              {model.portraitUri ? (
                <Image
                  source={{ uri: model.portraitUri }}
                  style={styles.avatarImage}
                  contentFit="cover"
                />
              ) : null}
            </View>
          </Pressable>
          {model.jerseyLabel ? (
            <View style={styles.jerseyBadge}>
              <Text style={styles.jerseyBadgeText}>{model.jerseyLabel}</Text>
            </View>
          ) : null}
          {model.playerData.captain ? (
            <View style={styles.captainBadge}>
              <Text style={styles.captainBadgeText}>C</Text>
            </View>
          ) : null}
        </View>
        <View style={styles.heroText}>
          <Text style={styles.heroName} numberOfLines={1} adjustsFontSizeToFit>
            {model.displayName}
          </Text>
          <View style={styles.roleRow}>
            <View style={styles.roleChip}>
              <Text style={styles.roleText} numberOfLines={1}>
                {model.positionLabel}
              </Text>
            </View>
            {model.countryFlagUri ? (
              <Image
                source={{ uri: model.countryFlagUri }}
                style={styles.countryFlag}
                contentFit="cover"
              />
            ) : null}
          </View>
          <View style={styles.teamRow}>
            {model.teamLogoUri ? (
              <Image
                source={{ uri: model.teamLogoUri }}
                style={styles.teamLogo}
                contentFit="cover"
              />
            ) : null}
            <Text style={styles.teamName} numberOfLines={1}>
              {model.teamDisplayName}
            </Text>
          </View>
        </View>
      </View>
      <View style={styles.chipsRow}>
        {model.ageLabel ? (
          <View style={styles.chip}>
            <Cake size={15} color={withAlpha(textPrimary, 0.7)} />
            <Text style={styles.chipText}>{model.ageLabel}</Text>
          </View>
        ) : null}
        {model.bodyLabel ? (
          <View style={styles.chip}>
            <Ruler size={15} color={withAlpha(textPrimary, 0.7)} />
            <Text style={styles.chipText}>{model.bodyLabel}</Text>
          </View>
        ) : null}
        {model.contractLabel ? (
          <View
            style={styles.chip}
            accessibilityLabel={`${pd('header.contract', 'Contratto')} ${model.contractLabel}`}
          >
            <FileText size={15} color={withAlpha(textPrimary, 0.7)} />
            <Text style={styles.chipText}>{model.contractLabel}</Text>
          </View>
        ) : null}
      </View>
    </>
  );
}

function HeaderModals({
  model,
  styles,
}: {
  model: PlayerHeaderModel;
  styles: ReturnType<typeof createPlayerHeaderStyles>;
}) {
  const theme = useAppTheme();
  const renderCompetition = useCallback(
    ({ item }: ListRenderItemInfo<PlayerHeaderModel['competitionChoices'][number]>) => (
      <CompetitionRow
        choice={item}
        onSelect={model.selectCompetition}
        selected={model.selectedCompetitionId === item.leagueId}
      />
    ),
    [model.selectCompetition, model.selectedCompetitionId],
  );
  return (
    <>
      <Modal
        visible={model.competitionModalVisible}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={model.closeCompetitionModal}
      >
        <Pressable style={styles.competitionBackdrop} onPress={model.closeCompetitionModal}>
          <Pressable style={styles.competitionModalCard} onPress={() => {}}>
            <Text style={styles.competitionModalTitle}>
              {pd('header.competition', 'Competizione')}
            </Text>
            <FlatList
              contentContainerStyle={styles.competitionList}
              data={model.competitionChoices}
              keyExtractor={(item) => item.key}
              renderItem={renderCompetition}
            />
          </Pressable>
        </Pressable>
      </Modal>
      <Modal
        visible={model.portraitModalVisible}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={model.closePortraitModal}
      >
        <View style={styles.imageViewerBackdrop}>
          <IconButton
            icon={({ size, color }) => <X size={size} color={color} />}
            size={24}
            iconColor={theme.colors.white}
            onPress={model.closePortraitModal}
            accessibilityLabel={pd('header.closePortrait', 'Chiudi foto giocatore')}
            style={styles.imageViewerClose}
          />
          <ScrollView
            centerContent
            maximumZoomScale={4}
            minimumZoomScale={1}
            showsHorizontalScrollIndicator={false}
            showsVerticalScrollIndicator={false}
            style={styles.imageViewerScroll}
            contentContainerStyle={styles.imageViewerContent}
          >
            {model.portraitUri ? (
              <View style={styles.imageViewerFrame}>
                <Image
                  source={{ uri: model.portraitUri }}
                  style={styles.imageViewerImage}
                  contentFit="contain"
                  cachePolicy="memory-disk"
                />
              </View>
            ) : null}
          </ScrollView>
        </View>
      </Modal>
    </>
  );
}

export function PlayerHeaderContent({ model }: { model: PlayerHeaderModel }) {
  const theme = useAppTheme();
  const insets = useSafeAreaInsets();
  const textPrimary = model.resolvedText ?? theme.colors.textPrimary;
  const avatarSize = Math.round(theme.spacing['8xl']);
  const ringPadding = Math.max(2, Math.round(theme.spacing.xs / 2));
  const styles = useMemo(
    () =>
      createPlayerHeaderStyles({
        avatarInnerSize: avatarSize - ringPadding * 2,
        avatarSize,
        flagIconSize: Math.round(theme.spacing.xl),
        insets,
        ringPadding,
        resolvedPrimary: model.resolvedPrimary,
        seasonOptionMinWidth: 74,
        seasonStripSidePadding: model.seasonStripSidePadding,
        teamBadgeLogoSize: Math.round(theme.spacing.lg),
        textPrimary,
        textSecondary: model.resolvedText
          ? withAlpha(model.resolvedText, 0.72)
          : theme.colors.textSecondary,
        theme,
      }),
    [
      avatarSize,
      insets,
      model.resolvedPrimary,
      model.resolvedText,
      model.seasonStripSidePadding,
      ringPadding,
      textPrimary,
      theme,
    ],
  );
  const colors = [
    model.resolvedPrimary ?? theme.colors.surface,
    model.resolvedPrimary ?? theme.colors.surface,
  ] as [ColorValue, ColorValue];
  return (
    <View>
      <LinearGradient
        colors={colors}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[
          styles.headerBackground,
          model.resolvedPrimary ? { backgroundColor: model.resolvedPrimary } : null,
        ]}
      >
        <View style={[styles.headerBar, { paddingTop: theme.spacing.md + insets.top }]}>
          <IconButton
            icon={({ size, color }) => <ArrowLeft size={size} color={color} />}
            size={24}
            iconColor={textPrimary}
            onPress={() => router.back()}
            accessibilityLabel={pd('header.back', 'Indietro')}
            style={styles.iconButton}
          />
          <View style={styles.competitionPillWrap}>
            <Text style={styles.competitionPillLabel} numberOfLines={1}>
              {pd('header.competition', 'Competizione')}
            </Text>
            <Pressable
              disabled={!model.canSelectCompetition}
              onPress={model.openCompetitionSheet}
              accessibilityRole="button"
              accessibilityHint={pd('header.selectCompetition', 'Seleziona competizione')}
            >
              <View
                style={[
                  styles.competitionPill,
                  !model.canSelectCompetition ? styles.competitionPillDisabled : null,
                ]}
              >
                <Text style={styles.competitionPillText} numberOfLines={1}>
                  {model.selectedCompetitionLabel}
                </Text>
                <ChevronDown size={15} color={textPrimary} />
              </View>
            </Pressable>
          </View>
          <IconButton
            icon={({ size, color }) => <Home size={size} color={color} />}
            size={24}
            iconColor={textPrimary}
            onPress={() => router.push('/')}
            accessibilityLabel={pd('header.home', 'Home')}
            style={styles.iconButton}
          />
        </View>
        <SeasonStrip model={model} styles={styles} />
        <PlayerHero model={model} styles={styles} textPrimary={textPrimary} />
      </LinearGradient>
      <HeaderModals model={model} styles={styles} />
    </View>
  );
}
