import { standingsKeys } from '../services/queryKeys';

describe('standings query scopes', () => {
  it('isolates standings by league and season', () => {
    expect(standingsKeys.league('636', 26808)).not.toEqual(standingsKeys.league('636', 26809));
    expect(standingsKeys.league('636', 26808)).not.toEqual(standingsKeys.league('779', 26808));
  });

  it('shares stage fixture pages across groups but isolates each stage', () => {
    const apertureStage = standingsKeys.fixtureStats('636', 26808, '77479709');
    const clausuraStage = standingsKeys.fixtureStats('636', 26808, '77479710');

    expect(apertureStage).not.toEqual(clausuraStage);
    expect(apertureStage).toEqual(['leagues', 'standings', 'fixtures', '636', '26808', '77479709']);
  });

  it('isolates derived view data by stage, group and view', () => {
    const groupA = standingsKeys.view('636', 26808, '77479709', '253454', 'home');
    const groupB = standingsKeys.view('636', 26808, '77479709', '253455', 'home');
    const away = standingsKeys.view('636', 26808, '77479709', '253454', 'away');

    expect(groupA).not.toEqual(groupB);
    expect(groupA).not.toEqual(away);
    expect(groupA).not.toEqual(standingsKeys.view('636', 26808, '77479710', '253454', 'home'));
  });
});
