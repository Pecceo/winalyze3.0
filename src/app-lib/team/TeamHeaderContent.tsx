import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import {
  ArrowLeft,
  Building2,
  Calendar,
  Check,
  ChevronDown,
  Home,
  MapPin,
  Trophy,
} from 'lucide-react-native';
import React, { memo, useCallback } from 'react';
import {
  FlatList,
  Modal,
  Pressable,
  StyleSheet,
  View,
  type ListRenderItemInfo,
} from 'react-native';
import { IconButton } from 'react-native-paper';

import { Text, useAppTheme } from '@/core/theme';
import { Image } from '@/shared/components/SafeImage';

import { td } from './i18n/register';
import { TeamHeaderSeasonStrip } from './TeamHeaderSeasonStrip';
import type { CompetitionChoice } from './useTeamHeaderModel';
import { useTeamHeaderModel } from './useTeamHeaderModel';
import { useTeamHeaderStyles } from './useTeamHeaderStyles';

type Model = NonNullable<ReturnType<typeof useTeamHeaderModel>>;

const CompetitionOptionRow = memo(function CompetitionOptionRow({
  choice,
  selected,
  onSelect,
}: {
  choice: CompetitionChoice;
  selected: boolean;
  onSelect: (leagueId: number | null) => void;
}) {
  const theme = useAppTheme();
  const styles = StyleSheet.create({
    option: {
      alignItems: 'center',
      flexDirection: 'row',
      justifyContent: 'space-between',
      paddingHorizontal: theme.spacing.md,
      paddingVertical: theme.spacing.md,
    },
    optionActive: { backgroundColor: theme.colors.surfaceAlt },
    text: { color: theme.colors.textPrimary, fontSize: theme.fontSizes.md },
    textActive: { fontFamily: theme.fonts.semibold },
  });
  return (
    <Pressable
      onPress={() => onSelect(choice.leagueId)}
      style={[styles.option, selected ? styles.optionActive : null]}
    >
      <Text style={[styles.text, selected ? styles.textActive : null]}>{choice.label}</Text>
      {selected ? <Check size={17} color={theme.colors.info} /> : null}
    </Pressable>
  );
});

function HeaderBar({
  model,
  styles,
}: {
  model: Model;
  styles: ReturnType<typeof useTeamHeaderStyles>;
}) {
  return (
    <View style={[styles.headerBar, { paddingTop: model.theme.spacing.md + model.insets.top }]}>
      <IconButton
        accessibilityLabel={td('header.back', 'Indietro')}
        icon={({ size, color }) => <ArrowLeft size={size} color={color} />}
        iconColor={model.textPrimary}
        onPress={() => router.back()}
        size={24}
        style={styles.iconButton}
      />
      <View style={styles.competitionPillWrap}>
        <Text numberOfLines={1} style={styles.competitionPillLabel}>
          {td('header.competition', 'Competizione')}
        </Text>
        <Pressable
          accessibilityHint={td('header.selectCompetition', 'Seleziona competizione')}
          accessibilityRole="button"
          disabled={!model.canSelectCompetition}
          onPress={() => model.setCompetitionModalVisible(true)}
        >
          <View
            style={[
              styles.competitionPill,
              !model.canSelectCompetition ? styles.competitionPillDisabled : null,
            ]}
          >
            <Text numberOfLines={1} style={styles.competitionPillText}>
              {model.selectedCompetitionLabel}
            </Text>
            <ChevronDown color={model.textPrimary} size={15} />
          </View>
        </Pressable>
      </View>
      <IconButton
        accessibilityLabel={td('header.home', 'Home')}
        icon={({ size, color }) => <Home size={size} color={color} />}
        iconColor={model.textPrimary}
        onPress={() => router.push('/')}
        size={24}
        style={styles.iconButton}
      />
    </View>
  );
}

function TeamIdentity({
  model,
  styles,
}: {
  model: Model;
  styles: ReturnType<typeof useTeamHeaderStyles>;
}) {
  const { teamData } = model;
  return (
    <>
      <View style={styles.heroRow}>
        {model.logoUri ? (
          <Image contentFit="contain" source={{ uri: model.logoUri }} style={styles.logo} />
        ) : (
          <View style={styles.logoPlaceholder} />
        )}
        <View style={styles.heroText}>
          <View style={styles.nameRow}>
            <Text adjustsFontSizeToFit numberOfLines={1} style={styles.heroName}>
              {model.displayName}
            </Text>
            {model.countryFlagUri ? (
              <Image
                contentFit="cover"
                source={{ uri: model.countryFlagUri }}
                style={styles.countryFlag}
              />
            ) : null}
          </View>
          {model.showRank ? (
            <View accessibilityLabel={model.rankAccessibilityLabel} style={styles.rankChip}>
              <Trophy color={model.chipIconColor} size={15} />
              {model.rankPosition !== null ? (
                <Text numberOfLines={1}>
                  <Text style={styles.rankPosition}>{`${model.rankPosition}°`}</Text>
                  {teamData.leagueName ? (
                    <Text style={styles.rankLeague}>{` · ${teamData.leagueName}`}</Text>
                  ) : null}
                </Text>
              ) : (
                <Text numberOfLines={1} style={styles.rankLeague}>
                  {td('header.rankUnavailable', 'Classifica non disponibile')}
                </Text>
              )}
            </View>
          ) : null}
        </View>
      </View>
      <View style={styles.chipsRow}>
        {model.cityLabel ? (
          <FactChip
            icon={<Building2 color={model.chipIconColor} size={15} />}
            label={model.cityLabel}
            styles={styles}
          />
        ) : null}
        {model.foundedLabel ? (
          <FactChip
            icon={<Calendar color={model.chipIconColor} size={15} />}
            label={model.foundedLabel}
            styles={styles}
          />
        ) : null}
        {model.stadiumLabel ? (
          <FactChip
            icon={<MapPin color={model.chipIconColor} size={15} />}
            label={model.stadiumLabel}
            styles={styles}
          />
        ) : null}
      </View>
    </>
  );
}

function FactChip({
  icon,
  label,
  styles,
}: {
  icon: React.ReactNode;
  label: string;
  styles: ReturnType<typeof useTeamHeaderStyles>;
}) {
  return (
    <View style={styles.chip}>
      {icon}
      <Text numberOfLines={1} style={styles.chipText}>
        {label}
      </Text>
    </View>
  );
}

function CompetitionModal({
  model,
  styles,
}: {
  model: Model;
  styles: ReturnType<typeof useTeamHeaderStyles>;
}) {
  const renderItem = useCallback(
    ({ item }: ListRenderItemInfo<CompetitionChoice>) => (
      <CompetitionOptionRow
        choice={item}
        onSelect={model.selectCompetition}
        selected={model.selectedCompetitionId === item.leagueId}
      />
    ),
    [model.selectCompetition, model.selectedCompetitionId],
  );
  return (
    <Modal
      animationType="fade"
      onRequestClose={() => model.setCompetitionModalVisible(false)}
      statusBarTranslucent
      transparent
      visible={model.competitionModalVisible}
    >
      <Pressable
        onPress={() => model.setCompetitionModalVisible(false)}
        style={styles.competitionBackdrop}
      >
        <Pressable onPress={() => {}} style={styles.competitionModalCard}>
          <Text style={styles.competitionModalTitle}>
            {td('header.competition', 'Competizione')}
          </Text>
          <FlatList
            contentContainerStyle={styles.competitionList}
            data={model.competitionListOptions}
            keyExtractor={(item) => item.key}
            renderItem={renderItem}
          />
        </Pressable>
      </Pressable>
    </Modal>
  );
}

export function TeamHeaderContent({ model }: { model: Model }) {
  const styles = useTeamHeaderStyles({
    bottomInset: model.insets.bottom,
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
          model.resolvedPrimary ? { backgroundColor: model.resolvedPrimary } : null,
        ]}
      >
        <HeaderBar model={model} styles={styles} />
        {model.displayedSeasonOptions.length > 0 ? (
          <TeamHeaderSeasonStrip
            canSelectCompetition={model.canSelectCompetition}
            effectiveSeasonKey={model.effectiveSeasonKey}
            onSelect={model.selectSeason}
            options={model.displayedSeasonOptions}
            textPrimary={model.textPrimary}
          />
        ) : null}
        <TeamIdentity model={model} styles={styles} />
      </LinearGradient>
      <CompetitionModal model={model} styles={styles} />
    </View>
  );
}
