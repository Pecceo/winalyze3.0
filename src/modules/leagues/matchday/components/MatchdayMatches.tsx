// File: src/modules/leagues/matchday/components/MatchdayMatches.tsx
// Descrizione: Lista partite del turno: gruppi giorno sempre espansi e card premium con
//   punteggio evidenziato (vincitrice accent).
// Responsabilità: Presentazionale puro; navigazione delegata via onNavigate.
// Utilizzo: <MatchdayMatches matches={fixtures} onNavigate={...} />

import { useRouter } from 'expo-router';
import { ChevronDown, Clock3, Trophy } from 'lucide-react-native';
import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { TouchableRipple } from 'react-native-paper';

import { t } from '@/core/i18n';
import { logger } from '@/core/logger/logger';
import { useAppTheme } from '@/core/theme';
import { Image } from '@/shared/components/SafeImage';
import { matchEntryHref } from '@/shared/navigation/detailRoutes';
import { getMatchPhase, isFinalStatus, normalizeMatchStatus } from '@/shared/utils/matchStatus';
import { isDomesticCupFinalRound } from '@/shared/utils/roundLabels';

import { md } from '../i18n/register';
import {
  formatKickoffDateTimeCompact,
  formatKickoffTime,
  formatMatchdayHeader,
} from '../utils/format';
import { isLiveStatus } from '../utils/isLiveStatus';

import { useMatchdayMatchesStyles } from './useMatchdayMatchesStyles';

const EMPTY_MATCHES: MatchMini[] = [];
const POSTPONED_GROUP_KEY = '__postponed__';
const UNKNOWN_STATUS_GROUP_KEY = '__unknown_status__';

function isPostponedStatus(status: unknown): boolean {
  return ['POST', 'POSTPONED'].includes(normalizeMatchStatus(status));
}

function isUnknownStatus(status: unknown): boolean {
  const normalized = normalizeMatchStatus(status);
  return normalized === 'UNKNOWN' || getMatchPhase(status) === 'unknown';
}

function unknownStatusLabel(status: unknown): string {
  return normalizeMatchStatus(status)
    ? md('status.unknown', 'Stato non riconosciuto')
    : md('status.unavailable', 'Stato non disponibile');
}

// Tipi
export interface MatchMini {
  id: string;
  date: string;
  status?: string | null;
  round?: string | null;
  score_home?: number | null | undefined;
  score_away?: number | null | undefined;
  penaltyShootout?: { homeScore: number; awayScore: number } | null | undefined;
  home_team?: { id: string; name: string; logo?: string | null } | null;
  away_team?: { id: string; name: string; logo?: string | null } | null;
}

export type MatchdayRecoveryKind =
  | 'POSTPONED_STATUS'
  | 'TEMPORAL_OUTLIER'
  | 'ROUND_OUT_OF_SEQUENCE';

export interface MatchdayRecoveryEvent {
  eventId: string;
  kind: MatchdayRecoveryKind;
  fixtureIds: string[];
  fixtures: MatchMini[];
  originRound?: string | null;
  originRoundVerified?: boolean;
}

export interface MatchdayRecoveryReadModel {
  completeness: 'complete' | 'partial' | 'unavailable';
  events: MatchdayRecoveryEvent[];
  asOf?: string | null;
  provenance?: string | null;
}

export interface MatchdayMatchesProps {
  matches: MatchMini[];
  groupByDay?: boolean;
  highlightCompletedFinalWinner?: boolean;
  showDateBeforeTime?: boolean;
  recoveryModel?: MatchdayRecoveryReadModel | null;
  recoveryScopeKey?: string;
  onNavigate?: (matchId: string, status?: string | null) => void;
}

function sortMatchesByDateAsc(matches: MatchMini[]): MatchMini[] {
  return [...matches].sort((a, b) => {
    const aMs = new Date(a.date).getTime();
    const bMs = new Date(b.date).getTime();
    const aValid = Number.isFinite(aMs);
    const bValid = Number.isFinite(bMs);

    if (aValid && bValid && aMs !== bMs) return aMs - bMs;
    if (aValid && !bValid) return -1;
    if (!aValid && bValid) return 1;
    return a.id.localeCompare(b.id);
  });
}

function hasShootoutScore(match: MatchMini): match is MatchMini & {
  penaltyShootout: { homeScore: number; awayScore: number };
} {
  return (
    typeof match.penaltyShootout?.homeScore === 'number' &&
    typeof match.penaltyShootout.awayScore === 'number'
  );
}

function resolveWinner(match: MatchMini): MatchMini['home_team'] | MatchMini['away_team'] | null {
  if (hasShootoutScore(match)) {
    if (match.penaltyShootout.homeScore > match.penaltyShootout.awayScore) {
      return match.home_team ?? null;
    }
    if (match.penaltyShootout.awayScore > match.penaltyShootout.homeScore) {
      return match.away_team ?? null;
    }
  }

  if (typeof match.score_home === 'number' && typeof match.score_away === 'number') {
    if (match.score_home > match.score_away) return match.home_team ?? null;
    if (match.score_away > match.score_home) return match.away_team ?? null;
  }

  return null;
}

export function MatchdayMatches({
  matches = EMPTY_MATCHES,
  groupByDay = true,
  highlightCompletedFinalWinner = false,
  showDateBeforeTime = false,
  recoveryModel = null,
  recoveryScopeKey = '',
  onNavigate,
}: MatchdayMatchesProps) {
  const router = useRouter();
  const theme = useAppTheme();
  const styles = useMatchdayMatchesStyles();
  const [recoveryExpanded, setRecoveryExpanded] = useState(true);

  useEffect(() => {
    setRecoveryExpanded(true);
  }, [recoveryScopeKey]);

  const sortedMatches = useMemo(() => sortMatchesByDateAsc(matches), [matches]);

  const recoveryEntries = useMemo(() => {
    const entriesByFixtureId = new Map<
      string,
      { fixture: MatchMini; kinds: MatchdayRecoveryKind[]; eventIds: string[]; originRounds: string[] }
    >();
    for (const event of recoveryModel?.events ?? []) {
      const eventFixtureIds = new Set(event.fixtureIds.map(String));
      for (const fixture of event.fixtures) {
        const fixtureId = String(fixture.id);
        if (!eventFixtureIds.has(fixtureId)) continue;
        const entry = entriesByFixtureId.get(fixtureId) ?? {
          fixture,
          kinds: [],
          eventIds: [],
          originRounds: [],
        };
        if (!entry.kinds.includes(event.kind)) entry.kinds.push(event.kind);
        if (!entry.eventIds.includes(event.eventId)) entry.eventIds.push(event.eventId);
        if (
          event.originRoundVerified &&
          event.originRound &&
          !entry.originRounds.includes(event.originRound)
        ) {
          entry.originRounds.push(event.originRound);
        }
        entriesByFixtureId.set(fixtureId, entry);
      }
    }
    return [...entriesByFixtureId.values()];
  }, [recoveryModel]);

  const { matchesByDay, ordinaryMatches } = useMemo(() => {
    const grouped: Record<string, MatchMini[]> = {};
    const recoveryIds = new Set(recoveryEntries.map((entry) => String(entry.fixture.id)));
    const ordinary: MatchMini[] = [];
    sortedMatches.forEach((m) => {
      if (recoveryIds.has(String(m.id))) return;

      ordinary.push(m);
      const key = isUnknownStatus(m.status)
        ? UNKNOWN_STATUS_GROUP_KEY
        : isPostponedStatus(m.status)
          ? POSTPONED_GROUP_KEY
          : groupByDay
            ? formatMatchdayHeader(m.date)
            : '';
      if (!grouped[key]) grouped[key] = [];
      grouped[key].push(m);
    });
    return { matchesByDay: grouped, ordinaryMatches: ordinary };
  }, [groupByDay, recoveryEntries, sortedMatches]);

  const hasPartialRecoveryCoverage = Boolean(recoveryModel && recoveryModel.completeness !== 'complete');
  const hasRecoveryPanel = recoveryEntries.length > 0 || hasPartialRecoveryCoverage;
  const recoveryCoverageMessage = recoveryModel?.provenance?.includes('cross-round-fixtures-incomplete')
    ? md('recovery.crossRoundIncomplete', 'Copertura parziale')
    : recoveryModel?.provenance?.includes('cross-round-fixtures-pending')
      ? md('recovery.crossRoundPending', 'Verifica in corso')
      : recoveryModel?.provenance?.includes('identity-mismatch-excluded')
        ? md('recovery.identityMismatch', 'Verifica incompleta')
    : recoveryModel?.provenance?.includes('temporal-candidate-partial')
      ? md('recovery.temporalPartial', 'Copertura parziale')
      : recoveryModel?.completeness === 'partial'
        ? md('recovery.partial', 'Copertura parziale')
        : md('recovery.unavailable', 'Dati non disponibili');
  const recoveryFixtureCount = recoveryEntries.reduce((total, entry) => total + (entry.fixture ? 1 : 0), 0);
  const recoveryCountLabel = recoveryFixtureCount === 1
    ? md('recovery.countOne', '1 partita')
    : md('recovery.countMany', '{{count}} partite', { count: recoveryFixtureCount });

  const renderMatchCard = (match: MatchMini, isRecoveryItem = false) => {
    const isFinished = isFinalStatus(match.status);
    const isLive = isLiveStatus(match.status);
    const isPostponed = isPostponedStatus(match.status);
    const isUnknown = isUnknownStatus(match.status);
    const isUpcoming = !isFinished && !isLive && !isPostponed && !isUnknown;
    const penaltyShootoutLabel = t('match.header.penaltyShootoutAbbrev', 'DCR');
    const shootoutScoreLabel = hasShootoutScore(match)
      ? `${match.penaltyShootout.homeScore} - ${match.penaltyShootout.awayScore} ${penaltyShootoutLabel}`
      : null;
    const winner = resolveWinner(match);
    const shouldShowWinner =
      highlightCompletedFinalWinner &&
      isFinished &&
      isDomesticCupFinalRound(match.round) &&
      winner !== null;
    const kickoffLabel = showDateBeforeTime || (isRecoveryItem && !isPostponed)
      ? formatKickoffDateTimeCompact(match.date)
      : formatKickoffTime(match.date);
    const homeName = match.home_team?.name ?? t('common.unknown', 'Sconosciuto');
    const awayName = match.away_team?.name ?? t('common.unknown', 'Sconosciuto');
    const homeLogoUri =
      match.home_team?.logo ||
      (match.home_team?.name
        ? `https://api.dicebear.com/7.x/initials/png?seed=${encodeURIComponent(
            match.home_team.name,
          )}`
        : undefined);
    const awayLogoUri =
      match.away_team?.logo ||
      (match.away_team?.name
        ? `https://api.dicebear.com/7.x/initials/png?seed=${encodeURIComponent(
            match.away_team.name,
          )}`
        : undefined);
    const statusA11y = isPostponed
      ? ` - ${md('status.postponed', 'Rinviata')}`
      : isUnknown
        ? ` - ${unknownStatusLabel(match.status)}`
        : '';
    const uncertaintyLabel = isPostponed
      ? md('status.postponedDate', 'Data da confermare')
      : isUnknown
        ? unknownStatusLabel(match.status)
        : null;
    const fallbackA11y = `${md('card.accessibility', 'Partita')}: ${homeName} vs ${awayName} - ${uncertaintyLabel ?? kickoffLabel}${statusA11y}`;

    const hasScore = typeof match.score_home === 'number' && typeof match.score_away === 'number';
    const homeWins = hasScore && (match.score_home as number) > (match.score_away as number);
    const awayWins = hasScore && (match.score_away as number) > (match.score_home as number);
    const showScore = (isFinished || isLive) && hasScore;

    return (
      <React.Fragment key={match.id}>
        <View style={styles.card} testID={`matchday.cardSurface.${match.id}`}>
          <TouchableRipple
            style={styles.touch}
            onPress={() =>
              onNavigate
                ? onNavigate(match.id, match.status)
                    : router.push(matchEntryHref(match.id, { status: match.status ?? undefined }))
            }
            accessibilityRole="button"
            accessibilityLabel={fallbackA11y}
            accessibilityHint={md('card.hint', 'Apri i dettagli della partita')}
            testID={`matchday.card.${match.id}`}
          >
            <View style={styles.touchContent}>
              <View style={styles.teamsRow}>
                <View style={styles.teamCol}>
                  <Image
                    source={homeLogoUri ?? null}
                    style={styles.logo}
                    contentFit="contain"
                    cachePolicy="memory-disk"
                    onError={() =>
                      logger.warn('MatchdayMatches.logo:error', {
                        side: 'home',
                        uri: homeLogoUri,
                        id: match.id,
                      })
                    }
                  />
                  <Text
                    style={[styles.teamName, isFinished && awayWins ? styles.teamNameLoser : null]}
                    numberOfLines={2}
                  >
                    {homeName}
                  </Text>
                </View>

                <View style={styles.centerCol}>
                  {showScore ? (
                    <>
                      <View style={styles.scoreRow}>
                        <Text
                          style={[
                            styles.score,
                            isFinished && homeWins ? styles.scoreWinner : null,
                            isFinished && awayWins ? styles.scoreLoser : null,
                          ]}
                        >
                          {match.score_home}
                        </Text>
                        <Text style={styles.scoreSep}>–</Text>
                        <Text
                          style={[
                            styles.score,
                            isFinished && awayWins ? styles.scoreWinner : null,
                            isFinished && homeWins ? styles.scoreLoser : null,
                          ]}
                        >
                          {match.score_away}
                        </Text>
                      </View>
                      {shootoutScoreLabel ? (
                        <Text style={styles.shootoutScore} numberOfLines={1}>
                          {shootoutScoreLabel}
                        </Text>
                      ) : null}
                    </>
                  ) : isUpcoming ? (
                    <Text style={styles.time}>{kickoffLabel}</Text>
                  ) : isPostponed ? (
                    <View style={styles.postponedPill} testID={`matchday.postponed.${match.id}`}>
                      <Text style={styles.postponedPillText}>{md('status.postponed', 'Rinviata')}</Text>
                    </View>
                  ) : isUnknown ? (
                    <View style={styles.postponedPill} testID={`matchday.unknownStatus.${match.id}`}>
                      <Text style={styles.postponedPillText}>{unknownStatusLabel(match.status)}</Text>
                    </View>
                  ) : null}

                  {isLive ? (
                    <View style={styles.livePill}>
                      <View style={styles.liveDot} />
                      <Text style={styles.livePillText}>{md('status.live', 'LIVE')}</Text>
                    </View>
                  ) : null}
                </View>

                <View style={styles.teamCol}>
                  <Image
                    source={awayLogoUri ?? null}
                    style={styles.logo}
                    contentFit="contain"
                    cachePolicy="memory-disk"
                    onError={() =>
                      logger.warn('MatchdayMatches.logo:error', {
                        side: 'away',
                        uri: awayLogoUri,
                        id: match.id,
                      })
                    }
                  />
                  <Text
                    style={[styles.teamName, isFinished && homeWins ? styles.teamNameLoser : null]}
                    numberOfLines={2}
                  >
                    {awayName}
                  </Text>
                </View>
              </View>

            </View>
          </TouchableRipple>
        </View>
        {shouldShowWinner ? (
          <View style={styles.winnerBanner} testID={`matchday.finalWinner.${match.id}`}>
            <Trophy size={22} color={theme.colors.warning} />
            {winner?.logo ? (
              <Image
                source={winner.logo}
                style={styles.winnerLogo}
                contentFit="contain"
                cachePolicy="memory-disk"
              />
            ) : null}
            <View style={styles.winnerTextWrap}>
              <Text style={styles.winnerTitle}>{md('winner.title', 'Vincitrice')}</Text>
              <Text style={styles.winnerLabel} numberOfLines={1} ellipsizeMode="tail">
                {winner?.name}
              </Text>
            </View>
          </View>
        ) : null}
      </React.Fragment>
    );
  };

  return (
    <View style={styles.container}>
      {groupByDay
        ? Object.entries(matchesByDay).map(([day, dayMatches]) => (
            <View key={day} style={styles.groupWrap}>
              <Text style={styles.dayHeader} testID={`matchday.header.${day}`}>
                {day === POSTPONED_GROUP_KEY
                  ? md('status.postponedDate', 'Data da confermare')
                  : day === UNKNOWN_STATUS_GROUP_KEY
                    ? md('status.dateUnverified', 'Data non verificata')
                    : day}
              </Text>
              {dayMatches.map((match) => renderMatchCard(match))}
            </View>
          ))
        : ordinaryMatches.map((match) => renderMatchCard(match))}
      {hasRecoveryPanel ? (
        <View style={styles.recoverySection} testID="matchday.recoveries">
          <Pressable
            style={styles.recoveryToggle}
            accessibilityRole="button"
            accessibilityLabel={md('recovery.title', 'Recuperi')}
            accessibilityHint={md('recovery.toggleHint', 'Espandi o comprimi i recuperi')}
            accessibilityState={{ expanded: recoveryExpanded }}
            onPress={() => setRecoveryExpanded((expanded) => !expanded)}
            testID="matchday.recoveries.toggle"
          >
            <Clock3 size={22} color={theme.colors.accent} />
            <View style={styles.recoveryHeading}>
              <Text style={styles.recoveryTitle} testID="matchday.recoveries.title">
                {md('recovery.title', 'Recuperi')}
              </Text>
              {recoveryEntries.length > 0 ? (
                <Text style={styles.recoveryCount} testID="matchday.recoveries.count">
                  {recoveryCountLabel}
                </Text>
              ) : hasPartialRecoveryCoverage ? (
                <Text style={styles.recoveryCount} testID="matchday.recoveries.count">
                  {md('recovery.partialShort', 'Dati parziali')}
                </Text>
              ) : null}
            </View>
            <ChevronDown
              size={20}
              color={theme.colors.textSecondary}
              style={recoveryExpanded ? { transform: [{ rotate: '180deg' }] } : undefined}
            />
          </Pressable>
          {recoveryExpanded ? (
            <View testID="matchday.recoveries.content">
              {recoveryModel?.completeness !== 'complete' ? (
                <Text style={styles.recoveryNote} testID="matchday.recoveries.completeness">
                  {recoveryCoverageMessage}
                </Text>
              ) : null}
              {recoveryEntries.map((entry) => {
                return (
                  <View
                    key={entry.fixture.id}
                    style={styles.groupWrap}
                    testID={`matchday.recoveryFixture.${entry.fixture.id}`}
                  >
                    <Text style={styles.dayHeader} testID={`matchday.recoverySignals.${entry.fixture.id}`}>
                      {entry.originRounds.length > 0
                        ? md('recovery.fromRound', 'Recupero della {{round}}', { round: entry.originRounds[0] })
                        : entry.kinds
                        .map((kind) =>
                          kind === 'POSTPONED_STATUS'
                            ? md('recovery.postponed', 'Rinviata')
                            : kind === 'TEMPORAL_OUTLIER'
                              ? md('recovery.temporal', 'Recupero di giornata')
                              : md('recovery.roundOutOfSequence', 'Giornata fuori sequenza'),
                        )
                        .join(' · ')}
                    </Text>
                    {entry.kinds.includes('POSTPONED_STATUS') ? (
                      <Text style={styles.recoveryNote}>
                        {md('status.postponedDate', 'Data da confermare')}
                      </Text>
                    ) : null}
                    {renderMatchCard(entry.fixture, true)}
                  </View>
                );
              })}
            </View>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

export {};
