// File: src/app-lib/team/competitionRank.ts
// Descrizione: Helper per decidere se e quale classifica mostrare nell'header squadra.

export type TeamRankCompetitionOption = {
  leagueId: number;
  leagueName: string;
  subType?: string | null;
  leaguePosition?: number | null;
};

export function normalizeCompetitionSubType(value?: string | null) {
  return (value ?? '').trim().toLowerCase();
}

export function isDomesticCompetition(option?: TeamRankCompetitionOption | null) {
  return normalizeCompetitionSubType(option?.subType) === 'domestic';
}

export function isDomesticCupCompetition(option?: TeamRankCompetitionOption | null) {
  return normalizeCompetitionSubType(option?.subType) === 'domestic_cup';
}

export function getTeamRankReferenceOption(
  options: TeamRankCompetitionOption[],
  selectedCompetitionId: number | null,
): TeamRankCompetitionOption | null {
  if (selectedCompetitionId === null) {
    return options.find(isDomesticCompetition) ?? null;
  }

  const selected = options.find((option) => option.leagueId === selectedCompetitionId) ?? null;
  return isDomesticCompetition(selected) ? selected : null;
}
