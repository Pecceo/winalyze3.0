import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { Search, X } from 'lucide-react-native';
import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  SectionList,
  View,
} from 'react-native';
import { Searchbar } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Text } from '@/core/theme';
import { useSearchBarStyles } from '@/modules/homepage/home/components/useSearchBarStyles';
import { useHomeTokens } from '@/modules/homepage/home/hooks/useHomeTokens';
import { useLeagueFavorites } from '@/modules/homepage/home/hooks/useLeagueFavorites';
import { Image } from '@/shared/components/SafeImage';
import { getLocale } from '@/src/core/i18n';
import { translateCountryNameByLocale } from '@/src/shared/i18n/country';

import type { BrowseContext } from '../hooks/useDuelPreparation';
import { hd } from '../i18n/register';
import type { PreparationDesign } from '../screens/preparationStyles';
import {
  fetchPreparationCatalog,
  rankTeams,
  searchOtherTeams,
  type Candidate,
  type LeagueContext,
  type Side,
} from '../services/preparation';

import { reasonText } from './DuelTeamSlot';

type Row = {
  key: string;
  name: string;
  logo: string | null;
  subtitle: string;
  candidate?: Candidate;
  league?: LeagueContext;
  disabled?: boolean;
};

export function DuelTeamPicker({
  side,
  context,
  oppositeId,
  design,
  onClose,
  onBrowse,
  onChoose,
}: {
  side: Side;
  context: BrowseContext;
  oppositeId?: number;
  design: PreparationDesign;
  onClose: () => void;
  onBrowse: (context: BrowseContext) => void;
  onChoose: (team: Candidate) => Promise<string | null>;
}) {
  const { styles: s, colors: c } = design;
  const { theme, layout } = useHomeTokens();
  const [focused, setFocused] = useState(false);
  const { inputStyle, searchBarStyle } = useSearchBarStyles(theme, layout, focused);
  const placeholder =
    side === 'home'
      ? hd('preparation.chooseHome', 'Scegli la squadra in casa')
      : hd('preparation.chooseAway', 'Scegli la squadra in trasferta');
  const insets = useSafeAreaInsets();
  const [text, setText] = useState('');
  const [debounced, setDebounced] = useState('');
  const [choosing, setChoosing] = useState(false);
  const [choiceError, setChoiceError] = useState<string | null>(null);
  const query = useQuery({
    queryKey: ['duels', 'preparation', 'catalog'],
    queryFn: ({ signal }) => fetchPreparationCatalog(signal),
    staleTime: 0,
    retry: 1,
  });
  const leagues = useMemo(
    () => query.data?.leagues.filter((l) => l.status === 'valid') ?? [],
    [query.data],
  );
  const { favoriteLeagueIds } = useLeagueFavorites(
    leagues.map((l) => ({ id: String(l.id), name: l.name })),
  );
  const searching = text.trim().length > 0;
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(text.trim()), 250);
    return () => clearTimeout(timer);
  }, [text]);
  useEffect(() => {
    if (query.isSuccess && context.leagueId && !leagues.some((l) => l.id === context.leagueId))
      onBrowse({ filter: 'all' });
  }, [context.leagueId, leagues, onBrowse, query.isSuccess]);
  const excludedQ = useQuery({
    queryKey: ['duels', 'preparation', 'excluded-search', debounced],
    queryFn: ({ signal }) => searchOtherTeams(debounced, signal),
    enabled: !!debounced && !context.leagueId,
    retry: 1,
  });
  const sections = useMemo(() => {
    if (!query.data || query.isError) return [];
    const matchesFilter = (team: Candidate) =>
      !context.leagueId || team.leagueId === context.leagueId;
    const matching = rankTeams(query.data.teams.filter(matchesFilter), text);
    const row = (team: Candidate): Row => ({
      key: `${team.teamId}:${team.leagueId}:${team.seasonId}`,
      name: team.name,
      logo: team.logo,
      candidate: team,
      subtitle: [
        !context.leagueId && team.leagueName,
        !context.leagueId &&
          team.country &&
          translateCountryNameByLocale(team.country, getLocale()),
        team.teamId === oppositeId
          ? hd('preparation.duplicate', 'Già selezionata nell’altro lato')
          : team.status !== 'valid'
            ? reasonText(team.reason)
            : '',
      ]
        .filter(Boolean)
        .join(' · '),
      disabled: team.status !== 'valid' || team.teamId === oppositeId,
    });
    const leagueRow = (l: LeagueContext): Row => ({
      key: `league:${l.id}`,
      name: l.name,
      logo: l.logo,
      subtitle: l.country ? translateCountryNameByLocale(l.country, getLocale()) : '',
      league: l,
    });
    if (!searching && !context.leagueId) {
      const favorites = leagues.filter((l) => favoriteLeagueIds.includes(String(l.id)));
      const otherLeagues = leagues.filter(
        (league) => !favorites.some((favorite) => favorite.id === league.id),
      );
      return [
        { title: hd('preparation.favorites', 'Preferiti'), data: favorites.map(leagueRow) },
        {
          title: hd('preparation.leagues', 'Campionati'),
          data: otherLeagues.map(leagueRow),
        },
      ].filter((section) => section.data.length);
    }
    const matchingLeagues = context.leagueId
      ? []
      : leagues.filter((league) =>
          league.name.toLocaleLowerCase().includes(text.trim().toLocaleLowerCase()),
        );
    const verified = matching.filter((t) => t.status === 'valid').map(row);
    const excluded = searching ? matching.filter((t) => t.status !== 'valid').map(row) : [];
    if (searching && !context.leagueId && debounced === text.trim()) {
      const known = new Set(query.data.teams.map((t) => t.teamId));
      const others = (excludedQ.data ?? []).filter((t) => !known.has(t.id));
      excluded.push(
        ...rankTeams(
          others.map((t) => ({ ...t, teamId: t.id, leagueId: 0 })),
          text,
        ).map(
          (t): Row => ({
            key: `other:${t.id}`,
            name: t.name,
            logo: t.logo,
            subtitle: hd(
              'preparation.unknownMembership',
              'Appartenenza a un campionato nazionale corrente non verificabile.',
            ),
            disabled: true,
          }),
        ),
      );
    }
    return [
      { title: hd('preparation.leagues', 'Campionati'), data: matchingLeagues.map(leagueRow) },
      { title: hd('preparation.teams', 'Squadre'), data: verified },
      { title: hd('preparation.excluded', 'Non selezionabili'), data: excluded },
    ].filter((section) => section.data.length);
  }, [
    query.data,
    query.isError,
    context,
    text,
    searching,
    leagues,
    favoriteLeagueIds,
    oppositeId,
    debounced,
    excludedQ.data,
  ]);
  const activeLeague = leagues.find((l) => l.id === context.leagueId);
  const loading =
    query.isPending ||
    (searching && !context.leagueId && (debounced !== text.trim() || excludedQ.isFetching));
  return (
    <Modal animationType="slide" visible onRequestClose={() => !choosing && onClose()}>
      <KeyboardAvoidingView
        style={s.pickerScreen}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View
          style={[
            s.pickerContent,
            { paddingTop: insets.top + 8, paddingBottom: Math.max(insets.bottom, 12) },
          ]}
          accessibilityViewIsModal
        >
          <View style={s.pickerHeader}>
            <Searchbar
              value={text}
              onChangeText={setText}
              style={searchBarStyle}
              inputStyle={inputStyle}
              placeholder={placeholder}
              placeholderTextColor={theme.colors.textMuted}
              icon={() => (
                <Search size={layout.searchIconSize} color={theme.colors.textSecondary} />
              )}
              onFocus={() => setFocused(true)}
              onBlur={() => setFocused(false)}
              autoCorrect={false}
              multiline={false}
              maxFontSizeMultiplier={1.2}
              elevation={0}
              accessibilityRole="search"
              accessibilityLabel={placeholder}
              testID="duel.picker.search"
            />
            <Pressable
              onPress={() => !choosing && onClose()}
              disabled={choosing}
              style={s.iconButton}
              accessibilityRole="button"
              accessibilityLabel={hd('preparation.close', 'Chiudi selezione')}
              testID="duel.picker.close"
            >
              <X size={22} color={c.text} />
            </Pressable>
          </View>
          {activeLeague && (
            <Pressable
              onPress={() => !choosing && onBrowse({ filter: 'all' })}
              style={s.activeLeagueChip}
              accessibilityRole="button"
              accessibilityLabel={`${hd('preparation.removeLeagueFilter', 'Rimuovi filtro campionato')}: ${activeLeague.name}`}
              testID="duel.picker.clearLeague"
            >
              <Text style={s.chipText}>{activeLeague.name}</Text>
              <X size={15} color={c.text} />
            </Pressable>
          )}
          {loading && (
            <ActivityIndicator
              color={c.accent}
              accessibilityLabel={hd('preparation.loading', 'Caricamento squadre…')}
            />
          )}
          {query.isError && (
            <Pressable
              onPress={() => void query.refetch()}
              style={s.chip}
              accessibilityRole="button"
            >
              <Text style={s.status}>
                {hd('preparation.loadError', 'Dati non verificabili. Tocca per riprovare.')}
              </Text>
            </Pressable>
          )}
          {excludedQ.isError && searching && (
            <Pressable
              onPress={() => void excludedQ.refetch()}
              style={s.chip}
              accessibilityRole="button"
            >
              <Text style={s.status}>
                {hd(
                  'preparation.searchPartial',
                  'Ricerca estesa non disponibile. Tocca per riprovare.',
                )}
              </Text>
            </Pressable>
          )}
          <SectionList
            sections={sections}
            keyExtractor={(item) => item.key}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={s.listContent}
            ListEmptyComponent={
              !loading && !query.isError ? (
                <Text style={s.status}>
                  {hd('preparation.noResults', 'Nessun risultato verificato per questo filtro.')}
                </Text>
              ) : null
            }
            renderSectionHeader={({ section }) => (
              <View style={s.listHeading}>
                {section.title === hd('preparation.favorites', 'Preferiti') && (
                  <MaterialCommunityIcons
                    name="star"
                    size={theme.fontSizes.md}
                    color={theme.colors.accent}
                    accessibilityElementsHidden
                    importantForAccessibility="no"
                  />
                )}
                <Text style={s.listTitle}>{section.title}</Text>
              </View>
            )}
            renderItem={({ item }) => (
              <Pressable
                style={s.result}
                disabled={item.disabled || choosing}
                accessibilityRole="button"
                accessibilityState={{ disabled: !!item.disabled || choosing }}
                accessibilityLabel={item.subtitle ? `${item.name}. ${item.subtitle}` : item.name}
                testID={`duel.result.${item.key}`}
                onPress={() => {
                  if (item.league) {
                    onBrowse({ filter: 'all', leagueId: item.league.id });
                    return;
                  }
                  if (item.candidate) {
                    setChoosing(true);
                    setChoiceError(null);
                    void onChoose(item.candidate)
                      .then(setChoiceError)
                      .finally(() => setChoosing(false));
                  }
                }}
              >
                {item.logo && (
                  <Image source={{ uri: item.logo }} contentFit="contain" style={s.resultLogo} />
                )}
                <View style={s.resultBody}>
                  <Text style={[s.resultName, item.disabled && s.disabledText]}>{item.name}</Text>
                  {!!item.subtitle && <Text style={s.resultContext}>{item.subtitle}</Text>}
                </View>
              </Pressable>
            )}
          />
          {!!choiceError && (
            <Text style={s.status} accessibilityLiveRegion="polite">
              {choiceError}
            </Text>
          )}
          {choosing && (
            <ActivityIndicator
              color={c.accent}
              accessibilityLabel={hd('preparation.verifying', 'In verifica…')}
            />
          )}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
