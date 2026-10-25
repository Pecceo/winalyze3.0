import { z } from 'zod';

const NullableTextSchema = z.string().nullable().optional();

const CountrySchema = z
  .object({
    name: NullableTextSchema,
    flag_image: NullableTextSchema,
  })
  .nullable();

const TypeNameSchema = z
  .object({
    id: z.number().nullable().optional(),
    name: NullableTextSchema,
  })
  .nullable();

const CompetitionOptionSchema = z.object({
  leagueId: z.number(),
  leagueName: z.string(),
  seasonId: z.number().nullable().optional(),
  seasonName: NullableTextSchema,
  subType: NullableTextSchema,
  leaguePosition: z.number().nullable().optional(),
  isCurrentSeason: z.boolean().nullable().optional(),
  startingAt: NullableTextSchema,
  endingAt: NullableTextSchema,
});

const CompetitionOptionsSchema = z.preprocess(
  (value) => (value === null || value === undefined ? [] : value),
  z.array(CompetitionOptionSchema),
);

export const TeamHeaderTeamSchema = z.object({
  id: z.union([z.number(), z.string()]),
  name: z.string().nullable().optional(),
  logo: NullableTextSchema,
  founded: z.union([z.number(), z.string()]).nullable().optional(),
  city: NullableTextSchema,
  venue_name: NullableTextSchema,
  venue_capacity: z.number().nullable().optional(),
  league_id: z.number().nullable().optional(),
  leagueName: NullableTextSchema,
  leaguePosition: z.number().nullable().optional(),
  primaryColor: NullableTextSchema,
  secondaryColor: NullableTextSchema,
  textColor: NullableTextSchema,
  country: CountrySchema,
});

export const TeamHeaderReadModelRowsSchema = z.array(
  z.object({
    team: TeamHeaderTeamSchema.nullable(),
    competition_options: CompetitionOptionsSchema,
  }),
);

const PlayerTeamSchema = z
  .object({
    id: z.union([z.number(), z.string()]).optional(),
    logo: NullableTextSchema,
    name: NullableTextSchema,
    shortCode: NullableTextSchema,
    primaryColor: NullableTextSchema,
    textColor: NullableTextSchema,
  })
  .nullable();

export const PlayerHeaderPlayerSchema = z.object({
  id: z.union([z.number(), z.string()]),
  image_path: NullableTextSchema,
  display_name: z.string(),
  captain: z.boolean().nullable().optional(),
  country: CountrySchema,
  position: TypeNameSchema,
  detailed_position: TypeNameSchema,
  jersey: z.union([z.number(), z.string()]).nullable().optional(),
  date_of_birth: NullableTextSchema,
  start: NullableTextSchema,
  end: NullableTextSchema,
  height: z.number().nullable().optional(),
  weight: z.number().nullable().optional(),
  team: PlayerTeamSchema,
});

export const PlayerHeaderReadModelRowsSchema = z.array(
  z.object({
    player: PlayerHeaderPlayerSchema.nullable(),
    competition_options: CompetitionOptionsSchema,
  }),
);

const LeagueLeaderSchema = z
  .object({
    teamId: z.string(),
    name: NullableTextSchema,
    logo: NullableTextSchema,
    points: z.number().nullable().optional(),
    played: z.number().nullable().optional(),
  })
  .nullable();

const LeagueTopScorerSchema = z
  .object({
    playerId: z.string(),
    name: NullableTextSchema,
    image: NullableTextSchema,
    goals: z.number().nullable().optional(),
  })
  .nullable();

const LeagueProgressSchema = z
  .object({
    playedMatches: z.number().nullable().optional(),
    totalMatches: z.number().nullable().optional(),
    currentRound: z.number().nullable().optional(),
    totalRounds: z.number().nullable().optional(),
    avgGoals: z.number().nullable().optional(),
  })
  .nullable();

export const LeagueHeaderLeagueSchema = z.object({
  id: z.string(),
  name: z.string(),
  country: z.string(),
  logo: NullableTextSchema,
  countryFlag: NullableTextSchema,
  subType: NullableTextSchema,
  currentSeasonName: NullableTextSchema,
  season: z.number().nullable().optional(),
  startingAt: NullableTextSchema,
  endingAt: NullableTextSchema,
  lastUpdated: NullableTextSchema,
  backgroundColor: NullableTextSchema,
  textColor: NullableTextSchema,
  teamsCount: z.number().nullable().optional(),
  leader: LeagueLeaderSchema.optional(),
  topScorer: LeagueTopScorerSchema.optional(),
  progress: LeagueProgressSchema.optional(),
});

export const LeagueSeasonOptionSchema = z.object({
  id: z.number(),
  name: z.string(),
  current: z.boolean().default(false),
  startingAt: NullableTextSchema,
  endingAt: NullableTextSchema,
});

const LeagueSeasonOptionsSchema = z.preprocess(
  (value) => (value === null || value === undefined ? [] : value),
  z.array(LeagueSeasonOptionSchema),
);

export const LeagueHeaderReadModelRowsSchema = z.array(
  z.object({
    league: LeagueHeaderLeagueSchema.nullable(),
    season_options: LeagueSeasonOptionsSchema,
  }),
);

const MatchTeamSchema = z
  .object({
    id: z.number(),
    name: NullableTextSchema,
    logo: NullableTextSchema,
    venue_name: NullableTextSchema,
  })
  .nullable();

const MatchRefereeSchema = z
  .object({
    common_name: NullableTextSchema,
  })
  .nullable();

const MatchLeagueSchema = z
  .object({
    id: z.number().nullable().optional(),
    name: NullableTextSchema,
    sub_type: NullableTextSchema,
    season: z.number().nullable().optional(),
    current_season_name: NullableTextSchema,
  })
  .nullable();

export const MatchHeaderMatchSchema = z.object({
  id: z.number(),
  status: z.string(),
  date: z.string().nullable(),
  league_id: z.number().nullable(),
  season_id: z.number().nullable().optional(),
  season_name: NullableTextSchema,
  home_team_id: z.number().nullable(),
  away_team_id: z.number().nullable(),
  referee_id: z.number().nullable().optional(),
  round: NullableTextSchema,
  name_round: NullableTextSchema,
  score_home: z.number().nullable().optional(),
  score_away: z.number().nullable().optional(),
  home_team: MatchTeamSchema,
  away_team: MatchTeamSchema,
  referee: MatchRefereeSchema,
  league: MatchLeagueSchema,
});

const MatchEventItemSchema = z.object({
  id: z.number(),
  type: z.number().nullable().optional(),
  name: NullableTextSchema,
  display_name: NullableTextSchema,
  minute: z.union([z.number(), z.string()]),
  player_id: z.number().nullable().optional(),
});

const MatchEventsSchema = z.object({
  home: z.array(MatchEventItemSchema).default([]),
  away: z.array(MatchEventItemSchema).default([]),
});

const PenaltyShootoutAttemptSchema = z.object({
  id: z.number(),
  player_id: z.number().nullable(),
  playerName: z.string().nullable(),
  team_id: z.number().nullable(),
  order: z.number(),
  teamAttemptNumber: z.number(),
  scored: z.boolean(),
});

const PenaltyShootoutSchema = z.object({
  home: z.array(PenaltyShootoutAttemptSchema).default([]),
  away: z.array(PenaltyShootoutAttemptSchema).default([]),
});

export const MatchHeaderReadModelRowsSchema = z.array(
  z.object({
    match: MatchHeaderMatchSchema.nullable(),
    events: z
      .preprocess(
        (value) => (value === null || value === undefined ? { home: [], away: [] } : value),
        MatchEventsSchema,
      )
      .default({ home: [], away: [] }),
    penalty_shootout: z
      .preprocess(
        (value) => (value === null || value === undefined ? { home: [], away: [] } : value),
        PenaltyShootoutSchema,
      )
      .default({ home: [], away: [] }),
  }),
);
