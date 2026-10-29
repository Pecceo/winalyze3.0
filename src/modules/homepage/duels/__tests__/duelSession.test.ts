jest.mock('expo-router', () => ({ useFocusEffect: jest.fn() }));

import { canPrepare, createDuelSession } from '../hooks/useDuelPreparation';
import type { PreparedDuel, TeamContext, Validation } from '../services/preparation';

const team = (teamId = 1, leagueId = 8): TeamContext => ({
  teamId,
  name: `Team ${teamId}`,
  logo: null,
  leagueId,
  leagueName: `League ${leagueId}`,
  country: null,
  flag: null,
  seasonId: leagueId * 10,
  seasonName: '2026/2027',
  verifiedAt: '',
});
const valid = (): Promise<Validation> => Promise.resolve({ status: 'valid' });
const deferred = <T>() => {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((r) => {
    resolve = r;
  });
  return { promise, resolve };
};

describe('APP-04 runtime session', () => {
  it('starts empty, allows away first, blocks duplicate IDs and preserves independent contexts', async () => {
    const session = createDuelSession(valid);
    expect(canPrepare(session.getSnapshot())).toBe(false);
    await session.choose('away', team(2, 384));
    await session.choose('home', team(2));
    expect(session.getSnapshot().home.team).toBeNull();
    await session.choose('home', team(1));
    expect(canPrepare(session.getSnapshot())).toBe(true);
    const previousRevision = session.getSnapshot().revision;
    session.swap();
    expect(session.getSnapshot().revision).toBeGreaterThan(previousRevision);
    expect(session.getSnapshot().home.team).toMatchObject({
      teamId: 2,
      leagueId: 384,
      seasonId: 3840,
    });
    expect(session.getSnapshot().away.team?.teamId).toBe(1);
    session.swap();
    expect(session.getSnapshot().revision).toBeGreaterThan(previousRevision + 1);
  });
  it('keeps per-side browsing on remove, resets everything on restart and starts new sessions empty', async () => {
    const session = createDuelSession(valid);
    session.browse('home', { filter: 'leagues', leagueId: 8 });
    session.browse('away', { filter: 'favorites' });
    await session.choose('home', team(1));
    await session.choose('away', team(2));
    session.remove('home');
    expect(session.getSnapshot().away.team?.teamId).toBe(2);
    expect(session.getSnapshot().browsing.home).toEqual({ filter: 'leagues', leagueId: 8 });
    session.reset();
    expect(session.getSnapshot().browsing).toEqual({
      home: { filter: 'all' },
      away: { filter: 'all' },
    });
    expect(createDuelSession(valid).getSnapshot().away.team).toBeNull();
  });
  it('discards stale side validations after a newer choice, removal and reset', async () => {
    const old = deferred<Validation>();
    const verify = jest.fn().mockReturnValueOnce(old.promise).mockImplementation(valid);
    const session = createDuelSession(verify);
    const pending = session.choose('home', team(1));
    await session.choose('home', team(2));
    old.resolve({ status: 'valid' });
    await pending;
    expect(session.getSnapshot().home.team?.teamId).toBe(2);
    const wait = deferred<Validation>();
    verify.mockReturnValueOnce(wait.promise);
    const refresh = session.refresh();
    session.remove('home');
    wait.resolve({ status: 'valid' });
    await refresh;
    expect(session.getSnapshot().home.team).toBeNull();
  });
  it('failed replacement preserves the previous valid team and other slot', async () => {
    const verify = jest.fn().mockImplementation(valid);
    const session = createDuelSession(verify);
    await session.choose('home', team(1));
    await session.choose('away', team(2));
    verify.mockResolvedValueOnce({ status: 'invalid', reason: 'seasonExpired' });
    await session.choose('home', team(3));
    expect(session.getSnapshot().home).toMatchObject({ team: { teamId: 1 }, status: 'valid' });
    expect(session.getSnapshot().away.team?.teamId).toBe(2);
  });
  it('keeps invalid selections visible after a focus refresh and blocks preparation', async () => {
    const verify = jest.fn().mockImplementation(valid);
    const session = createDuelSession(verify);
    await session.choose('home', team(1));
    await session.choose('away', team(2));
    verify.mockResolvedValueOnce({ status: 'invalid', reason: 'seasonExpired' });
    await session.refresh();
    expect(session.getSnapshot().home).toMatchObject({
      team: { teamId: 1, seasonId: 80 },
      status: 'invalid',
      reason: 'seasonExpired',
    });
    expect(canPrepare(session.getSnapshot())).toBe(false);
  });
  it('distinguishes network uncertainty from invalid eligibility', async () => {
    const verify = jest.fn().mockImplementation(valid);
    const session = createDuelSession(verify);
    await session.choose('home', team(1));
    verify.mockRejectedValueOnce(new Error('offline'));
    await session.refresh();
    expect(session.getSnapshot().home).toMatchObject({
      status: 'unverifiable',
      reason: 'network',
      team: { teamId: 1 },
    });
  });
  it('prevents double delivery, captures a coherent interleague snapshot and recovers from adapter errors', async () => {
    const session = createDuelSession(valid);
    await session.choose('home', team(1));
    await session.choose('away', team(2, 384));
    const gate = deferred<void>();
    const deliver = jest.fn<Promise<void>, [PreparedDuel]>(() => gate.promise);
    const first = session.prepare(deliver);
    await session.prepare(deliver);
    await Promise.resolve();
    expect(deliver).toHaveBeenCalledTimes(1);
    session.swap();
    session.remove('home');
    session.reset();
    expect(session.getSnapshot().home.team?.teamId).toBe(1);
    gate.resolve();
    await first;
    expect(deliver.mock.calls[0][0]).toMatchObject({
      kind: 'free-duel',
      home: { side: 'home', leagueId: 8, seasonId: 80 },
      away: { side: 'away', leagueId: 384, seasonId: 3840 },
    });
    expect(deliver.mock.calls[0][0]).not.toHaveProperty('fixtureId');
    await session.prepare(async () => {
      throw new Error('handoff failed');
    });
    expect(session.getSnapshot()).toMatchObject({
      busy: false,
      feedback: 'failed',
      home: { team: { teamId: 1 } },
    });
    expect(canPrepare(session.getSnapshot())).toBe(true);
  });
  it('reports missing integration honestly, and revalidates both sides before preparing', async () => {
    const verify = jest.fn().mockImplementation(valid);
    const session = createDuelSession(verify);
    await session.choose('home', team(1));
    await session.choose('away', team(2));
    await session.prepare();
    expect(session.getSnapshot().feedback).toBe('unavailable');
    verify.mockResolvedValueOnce({ status: 'invalid', reason: 'seasonExpired' });
    const deliver = jest.fn();
    await session.prepare(deliver);
    expect(deliver).not.toHaveBeenCalled();
    expect(session.getSnapshot().prepared).toBeNull();
    expect(session.getSnapshot().home.status).toBe('invalid');
  });
});
