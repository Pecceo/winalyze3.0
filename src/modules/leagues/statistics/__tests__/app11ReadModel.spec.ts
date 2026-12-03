import {
  aggregatePlayerGoals,
  calculatePer90,
  calculateWeightedPercentage,
  createApp11Snapshot,
  queryPlayerGoalPage,
  rankTeamGoals,
  type App11FixtureFact,
  type App11PlayerGoalContribution,
} from '../services/app11ReadModel';

const contribution = (
  partial: Partial<App11PlayerGoalContribution> & Pick<App11PlayerGoalContribution, 'playerId'>,
): App11PlayerGoalContribution => ({
  playerId: partial.playerId,
  playerName: partial.playerName ?? partial.playerId,
  teamId: partial.teamId ?? 'team-a',
  teamName: partial.teamName ?? partial.teamId ?? 'team-a',
  personalGoals: partial.personalGoals === undefined ? 0 : partial.personalGoals,
  personalGoalsVerified: partial.personalGoalsVerified ?? true,
  ownGoals: partial.ownGoals === undefined ? 0 : partial.ownGoals,
  ownGoalsVerified: partial.ownGoalsVerified ?? true,
  appearance: partial.appearance === undefined ? true : partial.appearance,
  appearanceVerified: partial.appearanceVerified ?? true,
  minutes: partial.minutes === undefined ? 90 : partial.minutes,
  minutesVerified: partial.minutesVerified ?? true,
});

const fixture = (
  partial: Partial<App11FixtureFact> & Pick<App11FixtureFact, 'fixtureId'>,
): App11FixtureFact => {
  const playerContributions = partial.playerContributions ?? [];
  return {
    fixtureId: partial.fixtureId,
    finalized: partial.finalized ?? true,
    stageId: partial.stageId === undefined ? 'stage-1' : partial.stageId,
    phaseMetadataVerified: partial.phaseMetadataVerified ?? true,
    homeTeamId: partial.homeTeamId ?? 'team-a',
    homeTeamName: partial.homeTeamName ?? 'Alpha',
    awayTeamId: partial.awayTeamId ?? 'team-b',
    awayTeamName: partial.awayTeamName ?? 'Beta',
    goalMetricEligibility: partial.goalMetricEligibility ?? 'eligible',
    teamGoalSource: partial.teamGoalSource ?? 'played_score',
    homeGoals: partial.homeGoals === undefined ? 1 : partial.homeGoals,
    awayGoals: partial.awayGoals === undefined ? 0 : partial.awayGoals,
    // Synthetic tests declare their full expected player population explicitly.
    playerGoalCoverage: partial.playerGoalCoverage ?? {
      basis: 'synthetic_explicit',
      expectedObservations: playerContributions.length,
      expectedPlayers: playerContributions.map((row) => ({
        playerId: row.playerId,
        teamId: row.teamId,
        teamName: row.teamName,
      })),
      observedVerifiedObservations: playerContributions.filter((row) => row.personalGoalsVerified)
        .length,
    },
    playerContributions,
  };
};

function snapshot(
  fixtures: readonly App11FixtureFact[],
  snapshotId = 'snapshot-a',
  generation = 1,
) {
  return createApp11Snapshot({
    snapshotId,
    generation,
    leagueId: 'league-1',
    seasonId: 'season-1',
    capturedAt: '2026-12-01T10:00:00.000Z',
    definitionVersion: 'goals-v1',
    eligibilityPolicyVersion: 'finality-v1',
    fixtures: [...fixtures],
  });
}

const classifyByTwoObservedMatches = (player: ReturnType<typeof aggregatePlayerGoals>[number]) => ({
  classification:
    player.observedGoalMatches >= 2 ? ('classified' as const) : ('provisional' as const),
  reason: player.observedGoalMatches >= 2 ? null : 'synthetic test sample policy',
});

describe('APP-11 deterministic read-model contract: goals vertical slice', () => {
  it('aggregates transferred stints globally and filters the historical club before aggregation', () => {
    const data = snapshot([
      fixture({
        fixtureId: 'f1',
        playerContributions: [
          contribution({ playerId: 'p1', teamId: 'team-a', personalGoals: 15 }),
        ],
      }),
      fixture({
        fixtureId: 'f2',
        playerContributions: [
          contribution({ playerId: 'p1', teamId: 'team-b', teamName: 'Beta', personalGoals: 1 }),
        ],
      }),
    ]);

    expect(aggregatePlayerGoals(data)).toEqual([
      expect.objectContaining({
        playerId: 'p1',
        totalGoals: 16,
        observedGoalMatches: 2,
        eligibleAppearances: 2,
      }),
    ]);
    expect(aggregatePlayerGoals(data, { teamId: 'team-a' })).toEqual([
      expect.objectContaining({
        playerId: 'p1',
        totalGoals: 15,
        observedGoalMatches: 1,
        eligibleAppearances: 1,
      }),
    ]);
    expect(aggregatePlayerGoals(data, { teamId: 'team-b' })).toEqual([
      expect.objectContaining({
        playerId: 'p1',
        totalGoals: 1,
        observedGoalMatches: 1,
        eligibleAppearances: 1,
      }),
    ]);
  });

  it('keeps verified zero distinct from missing observations and omits unavailable rows', () => {
    const data = snapshot([
      fixture({
        fixtureId: 'zero',
        playerContributions: [contribution({ playerId: 'zero-player', personalGoals: 0 })],
      }),
      fixture({
        fixtureId: 'missing',
        playerContributions: [
          contribution({
            playerId: 'missing-player',
            personalGoals: null,
            personalGoalsVerified: false,
            appearance: true,
          }),
        ],
      }),
    ]);

    expect(aggregatePlayerGoals(data)).toEqual([
      expect.objectContaining({
        playerId: 'missing-player',
        totalGoals: null,
        eligibleAppearances: 1,
        observedGoalMatches: 0,
      }),
      expect.objectContaining({
        playerId: 'zero-player',
        totalGoals: 0,
        eligibleAppearances: 1,
        observedGoalMatches: 1,
      }),
    ]);
    expect(
      queryPlayerGoalPage(
        snapshot([
          fixture({
            fixtureId: 'partial-only',
            playerContributions: [contribution({ playerId: 'partial-player', personalGoals: 1 })],
            playerGoalCoverage: {
              basis: 'synthetic_explicit',
              expectedObservations: 2,
              expectedPlayers: [
                { playerId: 'partial-player', teamId: 'team-a', teamName: 'Alpha' },
                { playerId: 'missing-player', teamId: 'team-b', teamName: 'Beta' },
              ],
              observedVerifiedObservations: 1,
            },
          }),
        ]),
        {
          direction: 'desc',
          bucket: 'classified',
          pageSize: 10,
          policyVersion: 'synthetic-v1',
          classify: classifyByTwoObservedMatches,
        },
      ),
    ).toMatchObject({ availability: 'partial', items: [], podium: [], nextCursor: null });
  });

  it('keeps club coverage local to the selected club and reports its denominator', () => {
    const data = snapshot([
      fixture({
        fixtureId: 'club-coverage',
        playerContributions: [
          contribution({ playerId: 'complete-a', teamId: 'team-a', personalGoals: 1 }),
          contribution({
            playerId: 'missing-b',
            teamId: 'team-b',
            personalGoals: null,
            personalGoalsVerified: false,
            ownGoals: null,
            ownGoalsVerified: false,
            appearance: true,
          }),
        ],
      }),
    ]);

    expect(data.playerGoalCoverage).toBe('partial');
    expect(
      queryPlayerGoalPage(data, {
        direction: 'desc',
        bucket: 'provisional',
        pageSize: 10,
        policyVersion: 'synthetic-v1',
        teamId: 'team-a',
        classify: classifyByTwoObservedMatches,
      }),
    ).toMatchObject({
      availability: 'ready',
      coverage: {
        basisKnown: true,
        expectedObservations: 1,
        observedObservations: 1,
        missingObservations: 0,
      },
      items: [expect.objectContaining({ playerId: 'complete-a', totalGoals: 1 })],
    });
  });

  it('suppresses Player Goals when a relevant fixture eligibility is unverified', () => {
    const data = snapshot([
      fixture({
        fixtureId: 'unverified-eligibility',
        goalMetricEligibility: 'unverified',
        teamGoalSource: 'unverified',
        playerContributions: [],
      }),
    ]);

    expect(
      queryPlayerGoalPage(data, {
        direction: 'desc',
        bucket: 'classified',
        pageSize: 10,
        policyVersion: 'synthetic-v1',
        classify: classifyByTwoObservedMatches,
      }),
    ).toMatchObject({
      availability: 'unavailable',
      availabilityReason: 'player_goal_eligibility_unverified',
      coverage: { basisKnown: false, expectedObservations: null, observedObservations: 0 },
      items: [],
    });
  });

  it('rejects a verified false appearance that contradicts the expected population', () => {
    expect(() =>
      snapshot([
        fixture({
          fixtureId: 'appearance-contradiction',
          playerContributions: [
            contribution({
              playerId: 'p1',
              appearance: false,
              appearanceVerified: true,
            }),
          ],
        }),
      ]),
    ).toThrow(/contradicts the expected appearance population/);
  });

  it('requires an independently declared expected population before publishing player ranks', () => {
    const unknownCoverage = snapshot([
      fixture({
        fixtureId: 'unknown-coverage',
        playerContributions: [contribution({ playerId: 'p1', personalGoals: 3 })],
        playerGoalCoverage: {
          basis: 'unknown',
          expectedObservations: null,
          expectedPlayers: null,
          observedVerifiedObservations: 1,
        },
      }),
    ]);
    expect(unknownCoverage.playerGoalCoverage).toBe('unknown');
    expect(
      queryPlayerGoalPage(unknownCoverage, {
        direction: 'desc',
        bucket: 'classified',
        pageSize: 10,
        policyVersion: 'synthetic-v1',
        classify: classifyByTwoObservedMatches,
      }),
    ).toMatchObject({
      availability: 'unavailable',
      availabilityReason: 'player_goal_coverage_unverified',
      items: [],
    });

    expect(() =>
      snapshot([
        fixture({
          fixtureId: 'inconsistent-coverage',
          playerContributions: [contribution({ playerId: 'p1', personalGoals: 3 })],
          playerGoalCoverage: {
            basis: 'synthetic_explicit',
            expectedObservations: 0,
            expectedPlayers: [],
            observedVerifiedObservations: 1,
          },
        }),
      ]),
    ).toThrow(
      /inconsistent expected player identities|more verified rows than its expected population/,
    );
  });

  it('does not count own goals as player goals or use shootout/admin results as played team goals', () => {
    const ownGoalAndPenaltyResult = snapshot([
      fixture({
        fixtureId: 'own-goal',
        homeGoals: 3,
        awayGoals: 1,
        shootoutScore: { home: 4, away: 2 },
        playerContributions: [
          contribution({
            playerId: 'own-goal-player',
            teamId: 'team-b',
            personalGoals: 0,
            ownGoals: 1,
          }),
        ],
      }),
      fixture({
        fixtureId: 'awarded',
        goalMetricEligibility: 'excluded',
        teamGoalSource: 'administrative_only',
        homeGoals: 3,
        awayGoals: 0,
      }),
    ]);

    expect(aggregatePlayerGoals(ownGoalAndPenaltyResult)[0]).toMatchObject({
      totalGoals: 0,
      observedGoalMatches: 1,
    });
    expect(
      rankTeamGoals(ownGoalAndPenaltyResult, { direction: 'desc', measure: 'total', venue: 'all' }),
    ).toMatchObject({
      comparable: true,
      items: expect.arrayContaining([
        expect.objectContaining({ teamId: 'team-a', totalGoalsFor: 3 }),
      ]),
    });
    expect(ownGoalAndPenaltyResult.finalizedFixtureCount).toBe(1);

    const administrativeMisclassified = snapshot([
      fixture({
        fixtureId: 'administrative-marked-eligible',
        goalMetricEligibility: 'eligible',
        teamGoalSource: 'administrative_only',
        homeGoals: 3,
        awayGoals: 0,
        playerContributions: [],
      }),
    ]);
    expect(
      rankTeamGoals(administrativeMisclassified, {
        direction: 'desc',
        measure: 'total',
        venue: 'all',
      }),
    ).toMatchObject({ comparable: false, items: [] });
  });

  it('excludes non-final fixtures and flags unverified phase metadata instead of claiming season comparability', () => {
    const data = snapshot([
      fixture({ fixtureId: 'phase-1', stageId: 'regular', playerContributions: [] }),
      fixture({ fixtureId: 'phase-2', stageId: 'playoff', playerContributions: [] }),
      fixture({
        fixtureId: 'live',
        finalized: false,
        stageId: 'live-stage',
        homeGoals: 8,
        playerContributions: [],
      }),
    ]);
    const unknownPhase = snapshot([
      fixture({
        fixtureId: 'phase-unknown',
        stageId: null,
        phaseMetadataVerified: false,
        playerContributions: [],
      }),
    ]);

    expect(data.phaseCoverage).toBe('multi_phase');
    expect(data.finalizedFixtureCount).toBe(2);
    expect(unknownPhase.phaseCoverage).toBe('unknown');
  });

  it('uses exact competition ranking and preserves global ranks through search and paging', () => {
    const data = snapshot([
      fixture({
        fixtureId: 'a',
        playerContributions: [
          contribution({ playerId: 'p1', playerName: 'Ada', personalGoals: 8 }),
        ],
      }),
      fixture({
        fixtureId: 'b',
        playerContributions: [
          contribution({ playerId: 'p1', playerName: 'Ada', personalGoals: 0 }),
        ],
      }),
      fixture({
        fixtureId: 'c',
        playerContributions: [
          contribution({ playerId: 'p2', playerName: 'Bela', personalGoals: 8 }),
        ],
      }),
      fixture({
        fixtureId: 'd',
        playerContributions: [
          contribution({ playerId: 'p2', playerName: 'Bela', personalGoals: 0 }),
        ],
      }),
      fixture({
        fixtureId: 'e',
        playerContributions: [
          contribution({ playerId: 'p3', playerName: 'Carlo', personalGoals: 6 }),
        ],
      }),
      fixture({
        fixtureId: 'f',
        playerContributions: [
          contribution({ playerId: 'p3', playerName: 'Carlo', personalGoals: 0 }),
        ],
      }),
    ]);
    const query = {
      direction: 'desc' as const,
      bucket: 'classified' as const,
      pageSize: 1,
      policyVersion: 'synthetic-v1',
      classify: classifyByTwoObservedMatches,
    };
    const page1 = queryPlayerGoalPage(data, query);
    const searched = queryPlayerGoalPage(data, { ...query, search: 'Carlo' });
    const page2 = queryPlayerGoalPage(data, { ...query, cursor: page1.nextCursor });

    expect(page1.items[0]).toMatchObject({ playerId: 'p1', rank: 1 });
    expect(page2.items[0]).toMatchObject({ playerId: 'p2', rank: 1 });
    expect(searched.items[0]).toMatchObject({ playerId: 'p3', rank: 3 });
    expect(page1.podium.map((group) => group.rank)).toEqual([1, 3]);
    expect(page1.podium[0]?.participants).toHaveLength(2);
  });

  it('uses the selected player-goal denominator and reports unavailable per90 values', () => {
    const data = snapshot([
      fixture({
        fixtureId: 'measure-a',
        playerContributions: [
          contribution({ playerId: 'p1', personalGoals: 2, minutes: 90 }),
          contribution({ playerId: 'p2', personalGoals: 1, minutes: 90 }),
          contribution({ playerId: 'p3', personalGoals: 2, minutes: null, minutesVerified: false }),
        ],
      }),
      fixture({
        fixtureId: 'measure-b',
        playerContributions: [
          contribution({ playerId: 'p1', personalGoals: 4, minutes: 180 }),
          contribution({ playerId: 'p2', personalGoals: 1, minutes: 90 }),
          contribution({ playerId: 'p3', personalGoals: 2, minutes: 90 }),
        ],
      }),
    ]);
    const query = {
      direction: 'desc' as const,
      bucket: 'classified' as const,
      pageSize: 10,
      policyVersion: 'synthetic-v1',
      classify: classifyByTwoObservedMatches,
    };
    const perMatch = queryPlayerGoalPage(data, { ...query, measure: 'per_match' });
    expect(perMatch.items).toMatchObject([
      { playerId: 'p1', totalGoals: 6, value: 3, rank: 1 },
      { playerId: 'p3', totalGoals: 4, value: 2, rank: 2 },
      { playerId: 'p2', totalGoals: 2, value: 1, rank: 3 },
    ]);

    const per90 = queryPlayerGoalPage(data, { ...query, measure: 'per90' });
    expect(per90.items).toMatchObject([
      { playerId: 'p1', value: 2, rank: 1 },
      { playerId: 'p2', value: 1, rank: 2 },
    ]);
    expect(per90).toMatchObject({ classifiedCount: 2, unavailableCount: 1, totalMatching: 2 });
  });

  it('matches the staged SQL goals fixture across players, clubs, ties and team totals', () => {
    const data = snapshot([
      fixture({
        fixtureId: '98111001',
        homeTeamId: '98112001',
        homeTeamName: 'Alpha',
        awayTeamId: '98112002',
        awayTeamName: 'Beta',
        homeGoals: 3,
        awayGoals: 1,
        playerContributions: [
          contribution({
            playerId: '98113001',
            playerName: 'Álvaro',
            teamId: '98112001',
            teamName: 'Alpha',
            personalGoals: 2,
          }),
          contribution({
            playerId: '98113002',
            playerName: 'Zero',
            teamId: '98112002',
            teamName: 'Beta',
            personalGoals: 0,
          }),
          contribution({
            playerId: '98113003',
            playerName: 'Álvaro',
            teamId: '98112001',
            teamName: 'Alpha',
            personalGoals: 1,
          }),
          contribution({
            playerId: '98113004',
            playerName: 'Autogol',
            teamId: '98112002',
            teamName: 'Beta',
            personalGoals: 1,
            ownGoals: 1,
          }),
        ],
      }),
      fixture({
        fixtureId: '98111002',
        homeTeamId: '98112002',
        homeTeamName: 'Beta',
        awayTeamId: '98112003',
        awayTeamName: 'Gamma',
        homeGoals: 2,
        awayGoals: 1,
        stageId: 'stage-2',
        playerContributions: [
          contribution({
            playerId: '98113001',
            playerName: 'Álvaro',
            teamId: '98112003',
            teamName: 'Gamma',
            personalGoals: 1,
          }),
          contribution({
            playerId: '98113002',
            playerName: 'Zero',
            teamId: '98112002',
            teamName: 'Beta',
            personalGoals: 0,
          }),
          contribution({
            playerId: '98113003',
            playerName: 'Álvaro',
            teamId: '98112002',
            teamName: 'Beta',
            personalGoals: 2,
          }),
          contribution({
            playerId: '98113004',
            playerName: 'Autogol',
            teamId: '98112002',
            teamName: 'Beta',
            personalGoals: 0,
          }),
        ],
      }),
    ]);
    const players = aggregatePlayerGoals(data);
    expect(players.find((player) => player.playerId === '98113001')).toMatchObject({
      totalGoals: 3,
      observedGoalMatches: 2,
      clubs: [
        {
          teamId: '98112001',
          goals: 2,
          observedGoalMatches: 1,
          expectedGoalObservations: 1,
          appearances: 1,
        },
        {
          teamId: '98112003',
          goals: 1,
          observedGoalMatches: 1,
          expectedGoalObservations: 1,
          appearances: 1,
        },
      ],
    });

    const playerPage = queryPlayerGoalPage(data, {
      direction: 'desc',
      bucket: 'classified',
      pageSize: 20,
      policyVersion: 'synthetic-v1',
      classify: classifyByTwoObservedMatches,
    });
    expect(
      playerPage.items.filter((player) => player.rank === 1).map((player) => player.playerId),
    ).toEqual(['98113001', '98113003']);
    expect(playerPage.items.find((player) => player.playerId === '98113002')).toMatchObject({
      totalGoals: 0,
      value: 0,
      rank: 4,
    });
    expect(playerPage.items.find((player) => player.playerId === '98113004')).toMatchObject({
      totalGoals: 1,
      value: 1,
      rank: 3,
    });

    const teams = rankTeamGoals(data, { direction: 'desc', measure: 'total', venue: 'all' });
    expect(teams.items).toMatchObject([
      { teamId: '98112001', value: 3, rank: 1 },
      { teamId: '98112002', value: 3, rank: 1 },
      { teamId: '98112003', value: 1, rank: 3 },
    ]);
  });

  it('rejects pagination cursors from another snapshot, filter set, direction or policy version', () => {
    const data = snapshot([
      fixture({
        fixtureId: 'p1-a',
        playerContributions: [contribution({ playerId: 'p1', personalGoals: 2 })],
      }),
      fixture({
        fixtureId: 'p1-b',
        playerContributions: [contribution({ playerId: 'p1', personalGoals: 2 })],
      }),
      fixture({
        fixtureId: 'p2-a',
        playerContributions: [contribution({ playerId: 'p2', personalGoals: 1 })],
      }),
      fixture({
        fixtureId: 'p2-b',
        playerContributions: [contribution({ playerId: 'p2', personalGoals: 1 })],
      }),
    ]);
    const query = {
      direction: 'desc' as const,
      bucket: 'classified' as const,
      pageSize: 1,
      policyVersion: 'v1',
      classify: classifyByTwoObservedMatches,
    };
    const cursor = queryPlayerGoalPage(data, query).nextCursor;

    expect(cursor).not.toBeNull();
    expect(() =>
      queryPlayerGoalPage(snapshot(data.fixtures, 'snapshot-b', 2), { ...query, cursor }),
    ).toThrow(/snapshot or query filters/);
    expect(() => queryPlayerGoalPage(data, { ...query, teamId: 'team-a', cursor })).toThrow(
      /snapshot or query filters/,
    );
    expect(() => queryPlayerGoalPage(data, { ...query, policyVersion: 'v2', cursor })).toThrow(
      /snapshot or query filters/,
    );
    expect(() => queryPlayerGoalPage(data, { ...query, direction: 'asc', cursor })).toThrow(
      /snapshot or query filters/,
    );
    expect(() => queryPlayerGoalPage(data, { ...query, measure: 'per_match', cursor })).toThrow(
      /snapshot or query filters/,
    );
    expect(() => queryPlayerGoalPage(data, { ...query, pageSize: 2, cursor })).toThrow(
      /snapshot or query filters/,
    );
    const cursorPayload = JSON.parse(decodeURIComponent(cursor!)) as { offset: number };
    const nullOffsetCursor = encodeURIComponent(JSON.stringify({ ...cursorPayload, offset: null }));
    const oversizedOffsetCursor = encodeURIComponent(
      JSON.stringify({ ...cursorPayload, offset: 2_147_483_648 }),
    );
    expect(() => queryPlayerGoalPage(data, { ...query, cursor: nullOffsetCursor })).toThrow(
      /Invalid APP-11 pagination cursor/,
    );
    expect(() => queryPlayerGoalPage(data, { ...query, cursor: oversizedOffsetCursor })).toThrow(
      /Invalid APP-11 pagination cursor/,
    );
  });

  it('requires a new snapshot identity when a definition changes and keeps published inputs immutable', () => {
    const sourceFixture = fixture({
      fixtureId: 'immutable',
      playerContributions: [contribution({ playerId: 'p1', personalGoals: 2 })],
    });
    const first = snapshot([sourceFixture]);
    sourceFixture.playerContributions[0]!.personalGoals = 99;
    const second = createApp11Snapshot({
      snapshotId: 'snapshot-definition-v2',
      generation: 2,
      leagueId: 'league-1',
      seasonId: 'season-1',
      capturedAt: '2026-12-01T10:05:00.000Z',
      definitionVersion: 'goals-v2',
      eligibilityPolicyVersion: 'finality-v1',
      fixtures: [
        fixture({
          fixtureId: 'immutable',
          playerContributions: [contribution({ playerId: 'p1', personalGoals: 2 })],
        }),
      ],
    });

    expect(aggregatePlayerGoals(first)[0]?.totalGoals).toBe(2);
    expect(first.definitionVersion).toBe('goals-v1');
    expect(second.definitionVersion).toBe('goals-v2');
    expect(second.snapshotId).not.toBe(first.snapshotId);
  });

  it('rejects duplicate fixture and per-fixture player keys', () => {
    const duplicatePlayerFixture = fixture({
      fixtureId: 'duplicate-player',
      playerContributions: [
        contribution({ playerId: 'p1', teamId: 'team-a' }),
        contribution({ playerId: 'p1', teamId: 'team-b' }),
      ],
    });
    expect(() => snapshot([duplicatePlayerFixture])).toThrow(/Duplicate player contribution/);
    expect(() =>
      snapshot([fixture({ fixtureId: 'same' }), fixture({ fixtureId: 'same' })]),
    ).toThrow(/Duplicate fixture/);
  });

  it('does not rank partial team goal coverage and recalculates venue samples before ranking', () => {
    const partial = snapshot([
      fixture({
        fixtureId: 'complete',
        homeTeamId: 'team-a',
        awayTeamId: 'team-b',
        homeGoals: 2,
        awayGoals: 0,
      }),
      fixture({
        fixtureId: 'unknown',
        homeTeamId: 'team-a',
        awayTeamId: 'team-c',
        teamGoalSource: 'missing',
        homeGoals: null,
        awayGoals: null,
      }),
    ]);
    const partialResult = rankTeamGoals(partial, {
      direction: 'desc',
      measure: 'per_match',
      venue: 'all',
    });
    expect(partialResult).toMatchObject({
      comparable: false,
      items: [],
      reason: 'missing_goal_observations',
    });

    const unknownEligibility = snapshot([
      fixture({
        fixtureId: 'unknown-eligibility',
        goalMetricEligibility: 'unverified',
        teamGoalSource: 'unverified',
        homeGoals: null,
        awayGoals: null,
      }),
    ]);
    expect(
      rankTeamGoals(unknownEligibility, { direction: 'desc', measure: 'total', venue: 'all' }),
    ).toMatchObject({
      comparable: false,
      items: [],
    });

    const complete = snapshot([
      fixture({
        fixtureId: 'home-a',
        homeTeamId: 'team-a',
        awayTeamId: 'team-b',
        homeGoals: 2,
        awayGoals: 1,
      }),
      fixture({
        fixtureId: 'home-b',
        homeTeamId: 'team-b',
        awayTeamId: 'team-a',
        homeGoals: 3,
        awayGoals: 0,
      }),
    ]);
    const home = rankTeamGoals(complete, {
      direction: 'desc',
      measure: 'per_match',
      venue: 'home',
    });
    expect(home.items).toMatchObject([
      expect.objectContaining({ teamId: 'team-b', value: 3, rank: 1, eligibleFixtures: 1 }),
      expect.objectContaining({ teamId: 'team-a', value: 2, rank: 2, eligibleFixtures: 1 }),
    ]);
  });

  it('keeps denominator contracts explicit for per90 and weighted percentages', () => {
    expect(calculatePer90(16, 120)).toBe(12);
    expect(calculatePer90(5, 0)).toBeNull();
    expect(calculatePer90(null, 90)).toBeNull();
    expect(calculateWeightedPercentage(51, 101)).toBeCloseTo(50.495, 2);
    expect(calculateWeightedPercentage(1, 0)).toBeNull();
    expect(calculateWeightedPercentage(6, 5)).toBeNull();
    expect(calculateWeightedPercentage(null, 5)).toBeNull();
  });
});
