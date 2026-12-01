const STAGE_PREFIX = /^(?:stage|phase|fase|etapa)\s*/i;

export type StandingGroupLabels = {
  group: string;
  championship: string;
  relegation: string;
  easternConference: string;
  westernConference: string;
};

export function formatStandingStageLabel(name?: string | null, id?: string | null) {
  const cleanedName = name?.trim().replace(STAGE_PREFIX, '').trim();
  return cleanedName || id?.trim() || '—';
}

export function formatStandingGroupLabel(
  name: string | null | undefined,
  id: string | null | undefined,
  labels: StandingGroupLabels,
) {
  const value = name?.trim() || id?.trim() || '';
  const normalized = value.toLowerCase();
  if (normalized === 'eastern conference') return labels.easternConference;
  if (normalized === 'western conference') return labels.westernConference;
  if (normalized === 'championship group') return labels.championship;
  if (normalized === 'relegation group') return labels.relegation;

  const genericGroup = value.match(/^(?:group|gruppo|girone|grupo|groupe|gruppe)\s+([a-z0-9]+)$/i);
  if (genericGroup) return `${labels.group} ${genericGroup[1]}`;
  if (!name?.trim() && id?.trim()) return `${labels.group} ${id.trim()}`;
  return value || labels.group;
}
