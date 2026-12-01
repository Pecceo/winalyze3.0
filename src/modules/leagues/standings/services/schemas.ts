import { z } from 'zod';
import type { infer as ZInfer } from 'zod';

const requiredId = z.union([z.number().int(), z.string().min(1)]).transform(String);
const nullableId = z
  .union([z.number().int(), z.string().min(1)])
  .transform(String)
  .nullable()
  .catch(null);
const nullableNumber = z.coerce.number().finite().nullable().catch(null);

export const TeamJoinSchema = z
  .strictObject({
    id: requiredId,
    name: z.string().min(1),
    logo: z.string().nullable().optional().catch(null),
  })
  .nullable()
  .catch(null);

export const StandingSchema = z.strictObject({
  id: z.coerce.number().int(),
  team_id: requiredId,
  league_id: requiredId,
  season_id: nullableId,
  stage_id: nullableId,
  stage_name: z.string().nullable().catch(null),
  group_id: nullableId,
  group_name: z.string().nullable().catch(null),
  provider_standing_id: nullableId,
  standing_rule_id: nullableId,
  last_updated: z.string().nullable().catch(null),
  standing_rule_type_id: nullableNumber,
  points: nullableNumber,
  played: nullableNumber,
  won: nullableNumber,
  draw: nullableNumber,
  lost: nullableNumber,
  goals_for: nullableNumber,
  goals_against: nullableNumber,
  position: z.coerce.number().int().positive().nullable().catch(null),
  form: z.string().nullable().catch(null),
  team: TeamJoinSchema,
});

export type StandingBase = ZInfer<typeof StandingSchema>;

export type Standing = StandingBase & {
  goalDifference: number | null;
};

export type StandingContext = {
  key: string;
  stageId: string | null;
  stageName: string | null;
  groupId: string | null;
  groupName: string | null;
  rows: Standing[];
};

export class InsufficientStandingsDataError extends Error {
  readonly code = 'insufficient-data';

  constructor(message: string) {
    super(message);
    this.name = 'InsufficientStandingsDataError';
  }
}
