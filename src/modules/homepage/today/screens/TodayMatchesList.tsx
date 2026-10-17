import React, { useMemo } from 'react';
import { RefreshControl, ScrollView, SectionList, View } from 'react-native';

import { track } from '@/core/analytics';
import { t } from '@/core/i18n';
import { Text as AppText } from '@/core/theme';

import { LeagueHeader } from '../components/LeagueHeader';
import { MatchCard } from '../components/MatchCard';
import { SCOPE } from '../constants';
import { ht } from '../i18n/register';
import type { Match } from '../services/schemas';
import { countLiveMatches } from '../utils/today';

import type { useTodayScreenModel } from './TodayScreen';

type TodayScreenModel = ReturnType<typeof useTodayScreenModel>;
type LeagueSection = TodayScreenModel['sortedEntries'][number] & { data: Match[]; index: number };

export function TodayMatchesList({ model }: { model: TodayScreenModel }) {
  const sections = useMemo<LeagueSection[]>(
    () =>
      model.sortedEntries.map((entry, index) => ({
        ...entry,
        data: model.isCollapsed(entry.leagueId) ? [] : entry.matches,
        index,
      })),
    [model.isCollapsed, model.sortedEntries],
  );

  const header = <TodaySummary model={model} />;
  const listProps = {
    contentContainerStyle: model.styles.contentContainer,
    onScroll: () => {
      if (!model.scrolledRef.current) {
        model.scrolledRef.current = true;
        track(`${SCOPE}.List.Scrolled`);
      }
    },
    refreshControl: <RefreshControl refreshing={model.refreshing} onRefresh={model.onRefresh} />,
    style: model.styles.content,
    testID: 'today-scroll',
  };

  if (!SectionList) return <TodayTestScrollView model={model} listProps={listProps} />;

  return (
    <SectionList
      {...listProps}
      ListHeaderComponent={header}
      keyExtractor={(match) => match.id}
      renderItem={({ item, index, section }) => (
        <TodayMatchRow match={item} matchIndex={index} model={model} section={section} />
      )}
      renderSectionFooter={() => <View style={model.styles.section} />}
      renderSectionHeader={({ section }) => <TodayLeagueHeader model={model} section={section} />}
      sections={sections}
      stickySectionHeadersEnabled={false}
    />
  );
}

function TodaySummary({ model }: { model: TodayScreenModel }) {
  return (
    <View style={model.styles.summaryRow}>
      {model.todaySummary.map((stat) => (
        <View key={stat.key} style={model.styles.summaryCard}>
          <AppText style={[model.styles.summaryValue, { color: stat.color }]}>
            {String(stat.value)}
          </AppText>
          <AppText style={model.styles.summaryLabel}>{stat.label}</AppText>
        </View>
      ))}
    </View>
  );
}

function TodayLeagueHeader({
  model,
  section,
}: {
  model: TodayScreenModel;
  section: LeagueSection;
}) {
  const { leagueId, matches, index } = section;
  const league = matches[0]?.league ?? null;
  const collapsed = model.isCollapsed(leagueId);
  return (
    <View
      testID={`section-${leagueId}`}
      onLayout={() => {
        if (!model.seenLeaguesRef.current.has(leagueId)) {
          model.seenLeaguesRef.current.add(leagueId);
          track(`${SCOPE}.League.Impression`, { leagueId, index });
        }
      }}
    >
      <LeagueHeader
        league={league}
        matchCount={matches.length}
        liveCount={countLiveMatches(matches)}
        isCollapsed={collapsed}
        onToggle={() => {
          if (!model.seenFirstInteractionRef.current) {
            model.seenFirstInteractionRef.current = true;
            track(`${SCOPE}.FirstInteraction`, { type: 'toggle_league', leagueId });
          }
          track(`${SCOPE}.ToggleLeague`, { leagueId, collapsed: !collapsed, index });
          model.toggleSection(leagueId);
        }}
        accessibilityLabel={`${ht('league.section', 'Sezione lega')}: ${league?.name ?? ht('league.unknown', 'Campionato')} ${collapsed ? t('common.collapsed', 'chiusa') : t('common.expanded', 'aperta')}`}
        testID={`league-header-${leagueId}`}
      />
    </View>
  );
}

function TodayMatchRow({
  match,
  matchIndex,
  model,
  section,
}: {
  match: Match;
  matchIndex: number;
  model: TodayScreenModel;
  section: LeagueSection;
}) {
  return (
    <View
      onLayout={() => {
        if (matchIndex === 0 && !model.seenMatchByLeagueRef.current.has(section.leagueId)) {
          model.seenMatchByLeagueRef.current.add(section.leagueId);
          track(`${SCOPE}.Match.Impression`, {
            matchId: match.id,
            leagueId: section.leagueId,
            index: matchIndex,
            sectionIndex: section.index,
          });
        }
      }}
    >
      <MatchCard
        match={match}
        onPress={() => model.navigateToMatch(match, section.leagueId, matchIndex, section.index)}
        onPressIn={() => model.prefetchMatch(match)}
        accessibilityLabel={`${ht('card.accessibility', 'Partita')}: ${match.home_team?.name ?? t('common.unknown', 'Sconosciuto')} - ${match.away_team?.name ?? t('common.unknown', 'Sconosciuto')}`}
        testID={`match-card-${match.id}`}
      />
    </View>
  );
}

function TodayTestScrollView({
  model,
  listProps,
}: {
  model: TodayScreenModel;
  listProps: React.ComponentProps<typeof ScrollView>;
}) {
  const children: React.ReactNode[] = [<TodaySummary key="summary" model={model} />];
  for (let sectionIndex = 0; sectionIndex < model.sortedEntries.length; sectionIndex += 1) {
    const section = model.sortedEntries[sectionIndex];
    if (!section) continue;
    const visibleMatches = model.isCollapsed(section.leagueId) ? [] : section.matches;
    children.push(
      <TodayLeagueHeader
        key={`header-${section.leagueId}`}
        model={model}
        section={{ ...section, data: visibleMatches, index: sectionIndex }}
      />,
    );
    for (let matchIndex = 0; matchIndex < visibleMatches.length; matchIndex += 1) {
      const match = visibleMatches[matchIndex];
      if (match)
        children.push(
          <TodayMatchRow
            key={match.id}
            match={match}
            matchIndex={matchIndex}
            model={model}
            section={{ ...section, data: visibleMatches, index: sectionIndex }}
          />,
        );
    }
    children.push(<View key={`footer-${section.leagueId}`} style={model.styles.section} />);
  }
  return <ScrollView {...listProps}>{children}</ScrollView>;
}
