import { LineupRowSchema } from '../services/schemas';

describe('team formation schemas', () => {
  it('keeps unknown provider fields on lineup rows', () => {
    const result = LineupRowSchema.parse({
      fixture_id: 1,
      team_id: 2,
      player_id: 3,
      provider_field: 'kept',
    });

    expect(result.provider_field).toBe('kept');
  });
});
