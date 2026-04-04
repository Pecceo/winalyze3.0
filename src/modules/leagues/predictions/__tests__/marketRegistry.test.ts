import {
  diffRegistryAgainstDeveloperNames,
  getPredictionMarketDefinitionsByScope,
  getRegistryDeveloperNames,
} from '../services/marketRegistry';

describe('market registry', () => {
  test('keeps match totals separate from true referee markets', () => {
    const refereeKeys = getPredictionMarketDefinitionsByScope('referee').map(
      (definition) => definition.key,
    );
    const teamKeys = getPredictionMarketDefinitionsByScope('team').map(
      (definition) => definition.key,
    );
    const matchKeys = getPredictionMarketDefinitionsByScope('match').map(
      (definition) => definition.key,
    );

    expect(refereeKeys).toEqual(
      expect.arrayContaining(['ref_match_fouls', 'ref_match_yellow_cards', 'ref_match_red_cards']),
    );
    expect(teamKeys).not.toEqual(
      expect.arrayContaining(['team_attacks', 'team_dangerous_attacks', 'team_crosses']),
    );
    expect(refereeKeys.some((key) => String(key).startsWith('match_total_'))).toBe(false);
    expect(matchKeys).toEqual(expect.arrayContaining(['match_total_shots', 'match_total_cards']));
  });

  test('registry developer names round-trip cleanly against markets references', () => {
    const developerNames = getRegistryDeveloperNames();

    expect(diffRegistryAgainstDeveloperNames(developerNames)).toEqual([]);
    expect(diffRegistryAgainstDeveloperNames(developerNames.slice(1))).toEqual(
      expect.arrayContaining([developerNames[0]]),
    );
  });
});
