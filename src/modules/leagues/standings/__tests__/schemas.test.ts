import { StandingSchema, TeamJoinSchema } from '../services/schemas';

describe('standings schemas', () => {
  it('keeps team joins strict', () => {
    expect(() => TeamJoinSchema.parse({ id: 1, name: 'Team', unexpected: true })).toThrow();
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
