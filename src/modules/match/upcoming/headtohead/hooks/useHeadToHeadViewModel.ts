// File: src/modules/match/upcoming/headtohead/hooks/useHeadToHeadViewModel.ts
// Descrizione: Stato derivato condiviso dalle due viste del testa a testa.
// Responsabilità: Filtro campo, sintesi, costanti, medie e righe ordinate per la famiglia scelta.
// Utilizzo: Consumato da HeadToHeadView. Nessuna chiamata di rete.

import { useMemo, useState } from 'react';

import type { ConstantFamily, ConstantsResult } from '../types/constants';
import type { HeadToHeadModel } from '../types/domain';
import type { AverageComputation } from '../utils/averages';
import { computeAverages } from '../utils/averages';
import { computeConstants } from '../utils/constantsEngine';
import type { OrientedMeeting } from '../utils/orient';
import { orientMeeting } from '../utils/orient';
import type { H2HSummary } from '../utils/summary';
import { computeSummary, filterByVenue } from '../utils/summary';

export type HeadToHeadViewModel = {
  /** Il modello ristretto dal filtro campo. Le altre proprietà derivano da questo. */
  scoped: HeadToHeadModel;
  summary: H2HSummary;
  constants: ConstantsResult;
  averages: AverageComputation[];
  /** Sfide orientate, dalla più recente alla più vecchia. */
  rows: OrientedMeeting[];
  onlyUpcomingVenue: boolean;
  setOnlyUpcomingVenue: (value: boolean) => void;
};

export function useHeadToHeadViewModel(
  model: HeadToHeadModel,
  family: ConstantFamily,
): HeadToHeadViewModel {
  const [onlyUpcomingVenue, setOnlyUpcomingVenue] = useState(false);

  const scoped = useMemo(() => filterByVenue(model, onlyUpcomingVenue), [model, onlyUpcomingVenue]);
  const summary = useMemo(() => computeSummary(scoped), [scoped]);
  const constants = useMemo(() => computeConstants(scoped, family), [scoped, family]);
  const averages = useMemo(() => computeAverages(scoped, family), [scoped, family]);
  const rows = useMemo(
    () =>
      scoped.meetings
        .map((meeting) => orientMeeting(meeting, scoped.orientation))
        .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()),
    [scoped],
  );

  return {
    scoped,
    summary,
    constants,
    averages,
    rows,
    onlyUpcomingVenue,
    setOnlyUpcomingVenue,
  };
}
