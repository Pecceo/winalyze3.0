import { useMemo } from 'react';

import { toPercent, type ClassicMarketOutcome } from '@/modules/match/upcoming/classic';

import {
  buildComboChanceOutcomeDefinitions,
  buildComboOutcomeDefinitions,
  computeComboProbability,
} from '../comboEngine';
import {
  buildBttsProbabilities,
  buildDoubleChanceFirstHalfOutcomes,
  buildMultigolMatchProbabilities,
  buildOneXTwoFirstHalfOutcomes,
  buildPrimaryMarketOutcomes,
  buildUoTeamProbabilities,
} from '../marketOutcomes';

type Options = {
  activeUoMatrix: number[][] | null;
  comboChanceKey: string;
  comboKey: string;
  comboSegnaSide: 'home' | 'away';
  firstHalfMatrix: number[][] | null;
  homeTeamName: string;
  awayTeamName: string;
  matchLine: number;
  model: { matrix: number[][] } | null;
  multigolLine: string;
  secondHalfMatrix: number[][] | null;
  selectedMarket: string;
  teamLine: number;
};

export function useClassicMarketOutcomes(options: Options) {
  const comboOutcomes = useMemo<ClassicMarketOutcome[]>(() => {
    if (
      !options.firstHalfMatrix ||
      !options.secondHalfMatrix ||
      options.selectedMarket !== 'combo_base'
    )
      return [];
    return buildComboOutcomeDefinitions({
      comboKey: options.comboKey as never,
      comboLine: options.matchLine as never,
      comboTeamLine: options.teamLine as never,
      multigolLine: options.multigolLine as never,
      segnaSide: options.comboSegnaSide,
      homeLabel: options.homeTeamName,
      awayLabel: options.awayTeamName,
    }).map((definition) => ({
      id: definition.id,
      label: definition.label,
      probability: computeComboProbability(
        options.firstHalfMatrix!,
        options.secondHalfMatrix!,
        definition.predicate,
      ),
      selection: { market: 'one_x_two', pick: 'home' },
    }));
  }, [options]);

  const comboChanceOutcomes = useMemo<ClassicMarketOutcome[]>(() => {
    if (
      !options.firstHalfMatrix ||
      !options.secondHalfMatrix ||
      options.selectedMarket !== 'combo_chance'
    )
      return [];
    return buildComboChanceOutcomeDefinitions({
      comboChanceKey: options.comboChanceKey as never,
      comboLine: options.matchLine as never,
    }).map((definition) => ({
      id: definition.id,
      label: definition.label,
      probability: computeComboProbability(
        options.firstHalfMatrix!,
        options.secondHalfMatrix!,
        definition.predicate,
      ),
      selection: { market: 'one_x_two', pick: 'home' },
    }));
  }, [options]);

  const outcomes = useMemo<ClassicMarketOutcome[]>(() => {
    if (!options.model) return [];
    return buildPrimaryMarketOutcomes({
      selectedMarket: options.selectedMarket as never,
      modelMatrix: options.model.matrix,
      activeUoMatrix: options.activeUoMatrix,
      matchLine: options.matchLine as never,
      multigolLine: options.multigolLine as never,
      homeTeamName: options.homeTeamName,
      awayTeamName: options.awayTeamName,
    });
  }, [options]);

  const oneXTwoFirstHalfOutcomes = useMemo(
    () =>
      buildOneXTwoFirstHalfOutcomes({
        selectedMarket: options.selectedMarket as never,
        firstHalfMatrix: options.firstHalfMatrix,
      }),
    [options],
  );
  const doubleChanceFirstHalfOutcomes = useMemo(
    () =>
      buildDoubleChanceFirstHalfOutcomes({
        selectedMarket: options.selectedMarket as never,
        firstHalfMatrix: options.firstHalfMatrix,
      }),
    [options],
  );
  const bttsProbabilities = useMemo(
    () =>
      options.model
        ? buildBttsProbabilities({
            selectedMarket: options.selectedMarket as never,
            modelMatrix: options.model.matrix,
          })
        : null,
    [options],
  );
  const multigolMatchProbabilities = useMemo(
    () =>
      options.model
        ? buildMultigolMatchProbabilities({
            selectedMarket: options.selectedMarket as never,
            modelMatrix: options.model.matrix,
            multigolLine: options.multigolLine as never,
          })
        : null,
    [options],
  );
  const uoTeamProbabilities = useMemo(
    () =>
      options.model
        ? buildUoTeamProbabilities({
            selectedMarket: options.selectedMarket as never,
            activeUoMatrix: options.activeUoMatrix,
            teamLine: options.teamLine as never,
          })
        : null,
    [options],
  );
  const outcomeValues = useMemo<Record<string, number>>(
    () =>
      outcomes.reduce<Record<string, number>>(
        (all, outcome) => ({ ...all, [outcome.id]: toPercent(outcome.probability) }),
        {},
      ),
    [outcomes],
  );

  return {
    bttsProbabilities,
    comboChanceOutcomes,
    comboOutcomes,
    doubleChanceFirstHalfOutcomes,
    multigolMatchProbabilities,
    oneXTwoFirstHalfOutcomes,
    outcomeValues,
    outcomes,
    uoTeamProbabilities,
  };
}
