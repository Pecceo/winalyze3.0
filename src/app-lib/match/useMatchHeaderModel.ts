import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';

import { t } from '@/core/i18n';
import { isHiddenLeagueId } from '@/shared/utils/hiddenLeagues';
import { getMatchPhase, normalizeMatchStatus, type MatchPhase } from '@/shared/utils/matchStatus';
import { formatRoundLabel } from '@/shared/utils/roundLabels';
import { markWinAiValuebetsReturn } from '@/src/modules/homepage/winai/services/navigationState';
import { md } from '@/src/modules/leagues/matchday/i18n/register';

import {
  type MatchData,
  type MatchEventItem,
  type PenaltyShootoutAttempt,
  useMatchContext,
} from './MatchContext';

const MAX_SCORERS_VISIBLE = 3;
const WINAI_VALUEBETS_RETURN = 'winai-valuebets';
const EMPTY_MATCH_EVENT_ITEMS: MatchEventItem[] = [];
const EMPTY_SHOOTOUT_ATTEMPTS: PenaltyShootoutAttempt[] = [];

type MatchHeaderRouteParams = { returnTo?: string | string[] };

export type MatchHeaderModel = {
  centerLabel: string | null;
  headerCollapsed: boolean;
  dateAccessibilityLabel: string;
  dayMonthLabel: string;
  formattedTime: string;
  handleBackPress: () => void;
  hasMoreScorers: boolean;
  hasPenaltyShootout: boolean;
  hasScorers: boolean;
  headerMeta: string;
  isFinished: boolean;
  phase: MatchPhase;
  matchData: MatchData;
  penaltyScoreLabel: string;
  refereeLabel: string;
  roundLabel: string;
  safeAwayShootout: PenaltyShootoutAttempt[];
  safeHomeShootout: PenaltyShootoutAttempt[];
  setShowAllScorers: React.Dispatch<React.SetStateAction<boolean>>;
  showAllScorers: boolean;
  showHeaderMeta: boolean;
  showInfoRow: boolean;
  shootoutTitle: string;
  stadiumLabel: string;
  statusLabel: string;
  scoreIsVisible: boolean;
  visibleAwayEvents: MatchEventItem[];
  visibleHomeEvents: MatchEventItem[];
};

const statusLabelFor = (phase: MatchPhase, status: string): string => {
  if (phase === 'pre_match') return 'Pre-partita';
  if (phase === 'live') return 'Partita in corso';
  if (phase === 'completed')
    return status === 'AET'
      ? 'Dopo supplementari'
      : ['FTP', 'FT_PEN', 'PEN'].includes(status)
        ? 'Dopo i rigori'
        : 'Terminata';
  if (phase === 'anomalous') {
    const labels: Record<string, string> = {
      AWARDED: 'Risultato assegnato',
      CANCL: 'Annullata',
      CANCELLED: 'Annullata',
      POST: 'Rinviata',
      POSTPONED: 'Rinviata',
      SUSPENDED: 'Sospesa',
    };
    return labels[status] ?? 'Stato della partita da verificare';
  }
  return 'Stato della partita da verificare';
};

const capitalize = (value: string): string =>
  value ? value.charAt(0).toUpperCase() + value.slice(1) : value;

const getRoundValue = (round?: string | number | null): string | null => {
  if (round === null || round === undefined) return null;
  const raw = String(round).trim();
  if (!raw) return null;
  const matches = raw.match(/\d+/g);
  return matches?.length ? matches[matches.length - 1] : raw;
};

export function useMatchHeaderModel(): MatchHeaderModel | null {
  const match = useMatchContext();
  const params = useLocalSearchParams<MatchHeaderRouteParams>();
  const [showAllScorers, setShowAllScorers] = useState(false);
  const matchData = match?.matchData;
  const safeHomeEvents = match?.matchEvents?.home ?? EMPTY_MATCH_EVENT_ITEMS;
  const safeAwayEvents = match?.matchEvents?.away ?? EMPTY_MATCH_EVENT_ITEMS;
  const safeHomeShootout = match?.penaltyShootout?.home ?? EMPTY_SHOOTOUT_ATTEMPTS;
  const safeAwayShootout = match?.penaltyShootout?.away ?? EMPTY_SHOOTOUT_ATTEMPTS;
  const visibleHomeEvents = useMemo(
    () => (showAllScorers ? safeHomeEvents : safeHomeEvents.slice(0, MAX_SCORERS_VISIBLE)),
    [safeHomeEvents, showAllScorers],
  );
  const visibleAwayEvents = useMemo(
    () => (showAllScorers ? safeAwayEvents : safeAwayEvents.slice(0, MAX_SCORERS_VISIBLE)),
    [safeAwayEvents, showAllScorers],
  );

  if (!match || !matchData) return null;

  const isSyntheticMatch = Boolean(matchData.isSynthetic);
  const matchDate = new Date(matchData.date);
  const weekdayLabel = capitalize(
    matchDate.toLocaleDateString('it-IT', { weekday: 'short' }).replace(/\./g, ''),
  );
  const dayMonthLabel = matchDate.toLocaleDateString('it-IT', { day: '2-digit', month: '2-digit' });
  const isDomesticCup = matchData.league?.sub_type?.trim().toLowerCase() === 'domestic_cup';
  const rawRound = isDomesticCup
    ? matchData.name_round?.trim() || matchData.round
    : getRoundValue(matchData.round);
  const leagueLabel = isHiddenLeagueId(matchData.league_id)
    ? t('match.header.leagueUnknown', 'Campionato')
    : matchData.league?.name?.trim() || t('match.header.leagueUnknown', 'Campionato');
  const seasonLabel = matchData.season_name?.trim() || 'Stagione non disponibile';
  const homeShootoutGoals = safeHomeShootout.filter((attempt) => attempt.scored).length;
  const awayShootoutGoals = safeAwayShootout.filter((attempt) => attempt.scored).length;
  const returnTo = Array.isArray(params.returnTo) ? params.returnTo[0] : params.returnTo;
  const centerLabel = matchData.centerLabel?.trim();
  const phase = getMatchPhase(matchData.status);
  const normalizedStatus = normalizeMatchStatus(matchData.status);
  const scoreIsVisible =
    phase === 'completed' &&
    Number.isInteger(matchData.score_home) &&
    Number(matchData.score_home) >= 0 &&
    Number.isInteger(matchData.score_away) &&
    Number(matchData.score_away) >= 0;

  return {
    centerLabel: centerLabel && !/^finale$/i.test(centerLabel) ? centerLabel : null,
    headerCollapsed: match.headerCollapsed,
    dateAccessibilityLabel: `${weekdayLabel} ${dayMonthLabel}`,
    dayMonthLabel,
    formattedTime: matchDate.toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' }),
    handleBackPress: () => {
      if (returnTo === WINAI_VALUEBETS_RETURN) {
        markWinAiValuebetsReturn();
        router.replace({ pathname: '/homepage/winai', params: { view: 'valuebets' } });
        return;
      }
      router.back();
    },
    hasMoreScorers:
      safeHomeEvents.length > MAX_SCORERS_VISIBLE || safeAwayEvents.length > MAX_SCORERS_VISIBLE,
    hasPenaltyShootout: safeHomeShootout.length > 0 || safeAwayShootout.length > 0,
    hasScorers: safeHomeEvents.length > 0 || safeAwayEvents.length > 0,
    headerMeta: [leagueLabel, seasonLabel].join(' | '),
    isFinished: match.isFinished,
    phase,
    matchData,
    penaltyScoreLabel: `${homeShootoutGoals} - ${awayShootoutGoals} · tentativi registrati`,
    refereeLabel: matchData.referee?.common_name?.trim() || 'N/D',
    roundLabel: rawRound
      ? formatRoundLabel(String(rawRound), { isDomesticCup, translate: md })
      : 'N/D',
    safeAwayShootout,
    safeHomeShootout,
    setShowAllScorers,
    showAllScorers,
    showHeaderMeta: !isSyntheticMatch,
    showInfoRow: !isSyntheticMatch,
    shootoutTitle: t('match.header.penaltyShootoutTitle', 'Calci di rigore'),
    stadiumLabel: 'Sede non disponibile',
    statusLabel: isSyntheticMatch ? '' : statusLabelFor(phase, normalizedStatus),
    scoreIsVisible,
    visibleAwayEvents,
    visibleHomeEvents,
  };
}
