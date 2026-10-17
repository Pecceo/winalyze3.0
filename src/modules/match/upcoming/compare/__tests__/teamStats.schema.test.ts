import { TeamStatsSchema } from '../schemas/teamStats';

describe('TeamStatsSchema', () => {
  it('keeps numeric coercion and defaults unchanged', () => {
    const result = TeamStatsSchema.parse({ avg_goals_for: '2.5' });

    expect(result.avg_goals_for).toBe(2.5);
    expect(result.avg_goals_against).toBeNull();
  });

  it('keeps the schema strict', () => {
    expect(() => TeamStatsSchema.parse({ unexpected: true })).toThrow();
  });
});
