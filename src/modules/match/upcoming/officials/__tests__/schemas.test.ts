import {
  FrequentLineupRowSchema,
  LineupRowSchema,
  PlayerRefSchema,
  PlayerStatsRowSchema,
  SidelinedRowSchema,
} from '../services/schemas';

describe('officials schemas', () => {
  it.each([
    ['player reference', PlayerRefSchema, { id: 1, provider_field: 'kept' }],
    [
      'frequent lineup row',
      FrequentLineupRowSchema,
      { team_id: 1, player_id: 2, provider_field: 'kept' },
    ],
    [
      'lineup row',
      LineupRowSchema,
      { fixture_id: 1, team_id: 2, player_id: 3, provider_field: 'kept' },
    ],
    [
      'player stats row',
      PlayerStatsRowSchema,
      { fixture_id: 1, player_id: 2, provider_field: 'kept' },
    ],
    ['sidelined row', SidelinedRowSchema, { fixture_id: 1, provider_field: 'kept' }],
  ])('keeps unknown provider fields on %s', (_label, schema, input) => {
    expect(schema.parse(input)).toMatchObject({ provider_field: 'kept' });
  });
});
