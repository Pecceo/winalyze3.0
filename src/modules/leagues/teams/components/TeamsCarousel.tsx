// File: src/modules/leagues/teams/components/TeamsCarousel.tsx
// Descrizione: Coordina lo stato e la presentazione della vetrina delle squadre.

import type { TeamDirectoryRow } from '../hooks/useTeamsDirectory';

import { TeamsCarouselContent } from './TeamsCarouselContent';
import { useTeamsCarouselModel } from './useTeamsCarouselModel';

type TeamsCarouselProps = {
  onTeamPress: (id: string) => void;
  rows: TeamDirectoryRow[];
};

export function TeamsCarousel({ rows, onTeamPress }: TeamsCarouselProps) {
  const model = useTeamsCarouselModel({ onTeamPress, rows });

  return <TeamsCarouselContent model={model} rows={rows} />;
}

export { TeamsCarousel as DefaultTeamsCarousel };
