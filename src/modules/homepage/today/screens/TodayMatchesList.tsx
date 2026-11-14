import { CalendarDays, Radio, Trophy } from 'lucide-react-native';
import React, { useEffect, useMemo, useRef } from 'react';
import { RefreshControl, ScrollView, SectionList, View } from 'react-native';

import { track } from '@/core/analytics';
import { t } from '@/core/i18n';
import { Text as AppText } from '@/core/theme';
import { translateCountryNameByLocale } from '@/src/shared/i18n/country';

import { LeagueHeader } from '../components/LeagueHeader';
import { MatchCard } from '../components/MatchCard';
import { SCOPE } from '../constants';
import { ht } from '../i18n/register';
import type { Match } from '../services/schemas';

import type { useTodayScreenModel } from './TodayScreen';

type TodayScreenModel = ReturnType<typeof useTodayScreenModel>;
type LeagueSection = TodayScreenModel['sortedEntries'][number] & { data: Match[]; index: number };

export function TodayMatchesList({ model, header }: { model: TodayScreenModel; header?: React.ReactNode }) {
  const listRef = useRef<SectionList<Match, LeagueSection>>(null);
  const restoreOffsetRef = useRef(0);
  const attemptedRef = useRef<TodayScreenModel['returnSnapshot']>(null);
  const restoreTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const restoreTargetRef = useRef<{ matchId: string; sectionIndex: number; itemIndex: number; anchor: boolean } | null>(null);
  const clearSnapshotRef = useRef(model.clearReturnSnapshot);
  clearSnapshotRef.current = model.clearReturnSnapshot;
  const viewabilityHandler = useRef(({ viewableItems }: { viewableItems: { item: Match; isViewable: boolean }[] }) => {
    const target = restoreTargetRef.current;
    if (target?.anchor && viewableItems.some((item) => item.isViewable && item.item?.id === target.matchId)) {
      restoreTargetRef.current = null;
      track(`${SCOPE}.Restore.Observed`, { kind: 'anchor' });
      clearSnapshotRef.current();
    }
  }).current;
  const previousContextRef = useRef(`${model.selectedDateKey}:${model.selectedFilter}`);
  const sections = useMemo<LeagueSection[]>(
    () =>
      model.sortedEntries.map((entry, index) => ({
        ...entry,
        data: model.isCollapsed(entry.leagueId) ? [] : entry.matches,
        index,
      })),
    [model.isCollapsed, model.sortedEntries],
  );

  useEffect(() => {
    return () => {
      if (restoreTimerRef.current) clearTimeout(restoreTimerRef.current);
      restoreTimerRef.current = null;
      attemptedRef.current = null;
      restoreTargetRef.current = null;
    };
  }, [model.returnSnapshot]);
  useEffect(() => {
    const next = `${model.selectedDateKey}:${model.selectedFilter}`;
    if (previousContextRef.current !== next && !model.returnSnapshot) {
      model.scrollOffsetRef.current = 0;
      listRef.current?.getScrollResponder()?.scrollTo({ y: 0, animated: false });
    }
    previousContextRef.current = next;
  }, [model.selectedDateKey, model.selectedFilter, model.returnSnapshot, model.scrollOffsetRef]);
  useEffect(() => {
    const snapshot = model.returnSnapshot;
    if (!snapshot || model.q.loading || !model.q.hasData || !listRef.current || attemptedRef.current === snapshot) return;
    const currentIds = model.sortedEntries.flatMap((entry) => entry.matches.map((match) => match.id)).join(',');
    const sectionIndex = sections.findIndex((section) => section.data.some((match) => match.id === snapshot.matchId));
    const itemIndex = sectionIndex >= 0 ? sections[sectionIndex]!.data.findIndex((match) => match.id === snapshot.matchId) : -1;
    restoreOffsetRef.current = currentIds === snapshot.ids ? snapshot.offset : 0;
    restoreTargetRef.current = { matchId: snapshot.matchId, sectionIndex, itemIndex, anchor: currentIds !== snapshot.ids && sectionIndex >= 0 && itemIndex >= 0 };
    const frame = requestAnimationFrame(() => {
      const list = listRef.current;
      if (!list) return;
      attemptedRef.current = snapshot;
      if (currentIds !== snapshot.ids && sectionIndex >= 0 && itemIndex >= 0) {
        list.scrollToLocation({ sectionIndex, itemIndex, animated: false });
      } else {
        const responder = list.getScrollResponder();
        if (!responder) {
          restoreTargetRef.current = null;
          track(`${SCOPE}.Restore.Unconfirmed`);
          clearSnapshotRef.current();
          return;
        }
        responder.scrollTo({ y: currentIds === snapshot.ids ? snapshot.offset : 0, animated: false });
      }
      if (!restoreTargetRef.current) return;
      restoreTimerRef.current = setTimeout(() => {
        restoreTargetRef.current = null;
        track(`${SCOPE}.Restore.Unconfirmed`);
        clearSnapshotRef.current();
      }, 2000);
    });
    return () => cancelAnimationFrame(frame);
  }, [model.returnSnapshot, model.q.loading, model.q.hasData, model.sortedEntries, sections]);
  const listProps = {
    contentContainerStyle: model.styles.contentContainer,
    onScroll: (event: { nativeEvent: { contentOffset: { y: number } } }) => {
      model.scrollOffsetRef.current = event.nativeEvent.contentOffset.y;
      if (restoreTargetRef.current && !restoreTargetRef.current.anchor && Math.abs(event.nativeEvent.contentOffset.y - restoreOffsetRef.current) < 2) {
        restoreTargetRef.current = null;
        track(`${SCOPE}.Restore.Observed`, { kind: 'offset' });
        clearSnapshotRef.current();
      }
      if (!model.scrolledRef.current) {
        model.scrolledRef.current = true;
        track(`${SCOPE}.List.Scrolled`);
      }
    },
    refreshControl: <RefreshControl refreshing={model.refreshing} onRefresh={model.onRefresh} />,
    scrollEventThrottle: 16,
    style: model.styles.content,
    testID: 'today-scroll',
  };

  if (!SectionList) return <TodayTestScrollView model={model} listProps={listProps} header={header} />;

  return (
    <SectionList
      {...listProps}
      ref={listRef}
      onScrollToIndexFailed={() => {
        const target = restoreTargetRef.current;
        if (!target) return;
        // A non-measured row cannot be certified as restored. Fall back to the
        // beginning and wait for an observed scroll event before clearing it.
        target.anchor = false;
        restoreOffsetRef.current = 0;
        listRef.current?.getScrollResponder()?.scrollTo({ y: 0, animated: false });
      }}
      onViewableItemsChanged={viewabilityHandler}
      ListHeaderComponent={header ? <>{header}</> : null}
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

export function TodaySummary({ model }: { model: TodayScreenModel }) {
  const icons = { matches: CalendarDays, live: Radio, leagues: Trophy } as const;
  return (
    <View style={model.styles.summaryRow}>
      {model.todaySummary.map((stat) => {
        const StatIcon = icons[stat.key as keyof typeof icons];
        return (
          <View key={stat.key} style={model.styles.summaryCard}>
            <View style={model.styles.summaryValueRow}>
              <StatIcon color={model.theme.colors.accent} size={15} />
              <AppText style={[model.styles.summaryValue, { color: stat.color }]}>{String(stat.value)}</AppText>
            </View>
            <AppText style={model.styles.summaryLabel}>{stat.label}</AppText>
          </View>
        );
      })}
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
        isCollapsed={collapsed}
        onToggle={() => {
          if (!model.seenFirstInteractionRef.current) {
            model.seenFirstInteractionRef.current = true;
            track(`${SCOPE}.FirstInteraction`, { type: 'toggle_league', leagueId });
          }
          track(`${SCOPE}.ToggleLeague`, { leagueId, collapsed: !collapsed, index });
          model.toggleSection(leagueId);
        }}
        accessibilityLabel={`${ht('league.section', 'Sezione lega')}: ${league?.name ?? ht('league.unknown', 'Campionato')}${league?.countryName ? `, ${translateCountryNameByLocale(league.countryName, model.locale)}` : ''}, ${matches.length} ${ht('summary.matches', 'Partite')}, ${collapsed ? t('common.collapsed', 'chiusa') : t('common.expanded', 'aperta')}`}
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
        isLast={matchIndex === section.data.length - 1}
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
  header,
}: {
  model: TodayScreenModel;
  listProps: React.ComponentProps<typeof ScrollView>;
  header?: React.ReactNode;
}) {
  const children: React.ReactNode[] = [<React.Fragment key="header">{header}</React.Fragment>];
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
