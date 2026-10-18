import { getTeamRankReferenceOption, isDomesticCupCompetition } from '../competitionRank';

const options = [
  {
    leagueId: 10,
    leagueName: 'Serie A',
    subType: 'domestic',
    leaguePosition: 3,
  },
  {
    leagueId: 20,
    leagueName: 'Coppa Italia',
    subType: 'domestic_cup',
    leaguePosition: null,
  },
];

describe('team competition rank helpers', () => {
  it('uses the domestic league rank for all competitions', () => {
    expect(getTeamRankReferenceOption(options, null)).toEqual(options[0]);
  });

  it('uses the selected domestic league rank', () => {
    expect(getTeamRankReferenceOption(options, 10)).toEqual(options[0]);
  });

  it('hides rank for domestic cups', () => {
    expect(getTeamRankReferenceOption(options, 20)).toBeNull();
    expect(isDomesticCupCompetition(options[1])).toBe(true);
  });
});
