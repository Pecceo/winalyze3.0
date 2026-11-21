import { StandingSchema, TeamJoinSchema } from '../services/schemas';

describe('standings schemas', () => {
  it('does not expose malformed team joins as valid team metadata', () => {
    expect(TeamJoinSchema.parse({ id: 1, name: 'Team', unexpected: true })).toBeNull();
  });

  it('keeps standing rows strict', () => {
    expect(() =>
      StandingSchema.parse({
        team_id: 1,
        league_id: 2,
        unexpected: true,
      }),
    ).toThrow();
  });
});
