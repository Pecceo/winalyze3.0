export type App11LeaderboardSampleClass = 'classified' | 'provisional' | 'unavailable';

export type App11LeaderboardRow = {
  id: string;
  label: string;
  subLabel?: string | null;
  imageUri?: string | null;
  value: number;
  rank: number | null;
  sampleClass: App11LeaderboardSampleClass;
  sampleLabel?: string | null;
  sampleReason?: string | null;
  secondaryValue?: string | null;
  evidence?: App11LeaderboardEvidence | null;
};

export type App11LeaderboardEvidence = {
  numerator: number | null;
  denominator: number | null;
  sampleCount: number | null;
  expectedSampleCount: number | null;
  coverageStatus: 'complete' | 'partial' | 'missing' | 'unknown';
  reason: string | null;
};

export type App11BarScale = {
  minimum: number;
  maximum: number;
  direction: 'asc' | 'desc';
};

export type App11PodiumGroup<T> = {
  rank: number;
  participants: readonly T[];
};

export function app11PodiumGroups<
  T extends { rank: number | null; value: number; sampleClass?: App11LeaderboardSampleClass },
>(rows: readonly T[], sampleClass: App11LeaderboardSampleClass): App11PodiumGroup<T>[] {
  const eligibleRows = rows.filter(
    (row) => row.sampleClass === undefined || row.sampleClass === sampleClass,
  );
  if (
    sampleClass !== 'classified' ||
    eligibleRows.length === 0 ||
    eligibleRows.every((row) => row.value === 0)
  ) {
    return [];
  }

  const grouped = new Map<number, T[]>();
  eligibleRows.forEach((row) => {
    if (row.rank === null || !Number.isSafeInteger(row.rank) || row.rank < 1 || row.rank > 3)
      return;
    grouped.set(row.rank, [...(grouped.get(row.rank) ?? []), row]);
  });
  return Array.from(grouped.entries())
    .sort(([left], [right]) => left - right)
    .map(([rank, participants]) => ({ rank, participants }));
}

export function app11BarRatio(value: number, scale: App11BarScale): number | null {
  if (
    !Number.isFinite(value) ||
    !Number.isFinite(scale.minimum) ||
    !Number.isFinite(scale.maximum) ||
    scale.maximum < scale.minimum ||
    value < scale.minimum ||
    value > scale.maximum
  ) {
    return null;
  }
  if (scale.maximum === scale.minimum) return 1;

  const normalized = (value - scale.minimum) / (scale.maximum - scale.minimum);
  return scale.direction === 'desc' ? normalized : 1 - normalized;
}
