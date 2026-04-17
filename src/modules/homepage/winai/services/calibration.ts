import type { WinAiCalibrationRunSummary, WinAiValuebetRow } from './schemas';

type CalibrationAccumulator = {
  activatedAt: string | null;
  losses: number;
  voids: number;
  wins: number;
};

export function sortCalibrationRuns(
  runs: WinAiCalibrationRunSummary[],
): WinAiCalibrationRunSummary[] {
  return [...runs].sort((left, right) => {
    const leftTs = Date.parse(left.activatedAt ?? '') || 0;
    const rightTs = Date.parse(right.activatedAt ?? '') || 0;
    if (leftTs !== rightTs) return leftTs - rightTs;
    return left.runId - right.runId;
  });
}

export function aggregateCalibrationRunsFromValuebets(
  rows: WinAiValuebetRow[],
): WinAiCalibrationRunSummary[] {
  const grouped = new Map<number, CalibrationAccumulator>();

  for (const row of rows) {
    if (
      row.calibrationRunId === null ||
      row.calibrationRunId === undefined ||
      (row.outcome !== 'win' && row.outcome !== 'loss' && row.outcome !== 'void')
    ) {
      continue;
    }

    const current = grouped.get(row.calibrationRunId) ?? {
      activatedAt: row.createdAt ?? row.kickoffAt ?? null,
      wins: 0,
      losses: 0,
      voids: 0,
    };

    if (!current.activatedAt) {
      current.activatedAt = row.createdAt ?? row.kickoffAt ?? null;
    }

    if (row.outcome === 'win') current.wins += 1;
    if (row.outcome === 'loss') current.losses += 1;
    if (row.outcome === 'void') current.voids += 1;

    grouped.set(row.calibrationRunId, current);
  }

  return sortCalibrationRuns(
    Array.from(grouped.entries()).map(([runId, summary]) => {
      const settledCount = summary.wins + summary.losses + summary.voids;
      const decisive = summary.wins + summary.losses;
      return {
        runId,
        activatedAt: summary.activatedAt,
        label: `Run ${runId}`,
        wins: summary.wins,
        losses: summary.losses,
        voids: summary.voids,
        settledCount,
        winrate: decisive > 0 ? summary.wins / decisive : 0,
      };
    }),
  );
}
