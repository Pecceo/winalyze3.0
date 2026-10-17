import { useEffect, useState } from 'react';

import { type TeamSide } from '@/modules/match/upcoming/classic';
import type {
  ClassicMatchLinePreset,
  ClassicMultigolPreset,
  ClassicTeamLinePreset,
} from '@/shared/markets/types';

import {
  COMBO_CHANCE_OPTIONS,
  COMBO_OPTIONS,
  MARKET_OPTIONS,
  MATCH_LINES_FIRST_HALF,
  MATCH_LINES_FULL,
  TEAM_LINES_FIRST_HALF,
  TEAM_LINES_FULL,
} from '../constants';
import type { ComboChanceMarketKey, ComboMarketKey, UoPeriod } from '../types';

export function useClassicMarketSelection() {
  const [selectedMarketIndex, setSelectedMarketIndex] = useState(0);
  const [matchLine, setMatchLine] = useState<ClassicMatchLinePreset>(2.5);
  const [teamLine, setTeamLine] = useState<ClassicTeamLinePreset>(1.5);
  const [multigolLine, setMultigolLine] = useState<ClassicMultigolPreset>('1-3');
  const [comboKey, setComboKey] = useState<ComboMarketKey>(COMBO_OPTIONS[0]?.key ?? 'c01_1x2_uo');
  const [comboChanceKey, setComboChanceKey] = useState<ComboChanceMarketKey>(
    COMBO_CHANCE_OPTIONS[0]?.key ?? 'cc_goal_or_over',
  );
  const [comboSegnaSide, setComboSegnaSide] = useState<TeamSide>('home');
  const [uoPeriod, setUoPeriod] = useState<UoPeriod>('full');
  const [isComboMenuOpen, setIsComboMenuOpen] = useState(false);
  const option = MARKET_OPTIONS[selectedMarketIndex] ?? MARKET_OPTIONS[0]!;
  const selectedMarket = option.key;
  const comboOption = COMBO_OPTIONS.find((item) => item.key === comboKey) ?? COMBO_OPTIONS[0]!;
  const comboChanceOption =
    COMBO_CHANCE_OPTIONS.find((item) => item.key === comboChanceKey) ?? COMBO_CHANCE_OPTIONS[0]!;
  const isComboMarket = selectedMarket === 'combo_base' || selectedMarket === 'combo_chance';
  const comboUoLines =
    comboOption.requiresUoLine === '1t' || comboOption.requiresUoLine === '2t'
      ? MATCH_LINES_FIRST_HALF
      : MATCH_LINES_FULL;
  const activeMatchLines = uoPeriod === 'first_half' ? MATCH_LINES_FIRST_HALF : MATCH_LINES_FULL;
  const activeTeamLines = uoPeriod === 'first_half' ? TEAM_LINES_FIRST_HALF : TEAM_LINES_FULL;
  useEffect(() => {
    if (!activeTeamLines.includes(teamLine)) setTeamLine(activeTeamLines.at(-1) ?? 1.5);
  }, [activeTeamLines, teamLine]);
  useEffect(() => {
    if (isComboMarket && !comboUoLines.includes(matchLine))
      setMatchLine(comboUoLines.at(-1) ?? 2.5);
    else if (!activeMatchLines.includes(matchLine)) setMatchLine(activeMatchLines.at(-1) ?? 2.5);
  }, [activeMatchLines, comboUoLines, isComboMarket, matchLine]);
  const selectMarket = (next: number) => {
    setIsComboMenuOpen(false);
    setSelectedMarketIndex(next);
  };
  return {
    activeMatchLines,
    activeTeamLines,
    comboChanceKey,
    comboChanceOption,
    comboKey,
    comboOption,
    comboSegnaSide,
    comboUoLines,
    isComboMarket,
    isComboMenuOpen,
    matchLine,
    multigolLine,
    option,
    selectMarket,
    selectedMarket,
    selectedMarketIndex,
    setComboChanceKey,
    setComboKey,
    setComboSegnaSide,
    setIsComboMenuOpen,
    setMatchLine,
    setMultigolLine,
    setTeamLine,
    setUoPeriod,
    teamLine,
    uoPeriod,
  };
}
