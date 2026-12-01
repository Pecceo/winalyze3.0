import { formatStandingGroupLabel, formatStandingStageLabel } from '../utils/contextLabels';

describe('standings filter labels', () => {
  it('shows a competition stage without a generic stage prefix', () => {
    expect(formatStandingStageLabel('Clausura', '20')).toBe('Clausura');
    expect(formatStandingStageLabel('Fase 2', '20')).toBe('2');
  });

  it('uses the translated group word and removes provider prefixes', () => {
    const labels = {
      group: 'Gruppo',
      championship: 'Gruppo campionato',
      relegation: 'Gruppo retrocessione',
      easternConference: 'Conferenza Est',
      westernConference: 'Conferenza Ovest',
    };
    expect(formatStandingGroupLabel('Group B', '20', labels)).toBe('Gruppo B');
    expect(formatStandingGroupLabel('Girone B', '20', labels)).toBe('Gruppo B');
    expect(formatStandingGroupLabel('B', '20', labels)).toBe('B');
    expect(formatStandingGroupLabel('Eastern Conference', '20', labels)).toBe('Conferenza Est');
    expect(formatStandingGroupLabel('Championship Group', '20', labels)).toBe('Gruppo campionato');
    expect(formatStandingGroupLabel('Liga Profesional Zone 1', '20', labels)).toBe(
      'Liga Profesional Zone 1',
    );
  });
});
