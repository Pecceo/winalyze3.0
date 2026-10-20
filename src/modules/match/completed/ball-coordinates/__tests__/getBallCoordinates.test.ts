import type { SupabaseClientType } from '@/core/supabase';

import { getBallCoordinates } from '../services/getBallCoordinates';

jest.mock('@/core/logger/logger', () => ({
  logger: { debug: jest.fn(), error: jest.fn(), info: jest.fn(), warn: jest.fn() },
}));

type Response = { data: unknown[] | null; error: { code?: string; message?: string } | null };

function clientFor(response: Response, abortError?: Error) {
  const query: Record<string, unknown> = {};
  for (const method of ['select', 'eq', 'order', 'limit']) {
    query[method] = jest.fn(() => query);
  }
  query.abortSignal = jest.fn(() =>
    abortError ? Promise.reject(abortError) : Promise.resolve(response),
  );
  query.then = (resolve: (value: Response) => unknown, reject?: (reason: unknown) => unknown) =>
    Promise.resolve(response).then(resolve, reject);
  const from = jest.fn(() => query);
  return { client: { from } as unknown as SupabaseClientType, from };
}

const validRow = {
  id: 1,
  fixture_id: 10,
  team_id: 20,
  playercoordinates_x: 12,
  playercoordinates_y: 55,
  goalmouthcoordinates_x: 0,
  goalmouthcoordinates_y: 45.8,
  goalmouthcoordinates_z: 6,
  shottype: 'goal',
  situation: 'regular',
  bodypart: 'right-foot',
  time: 90,
  xg: '0.42',
  xgot: '0.78',
  is_goal: true,
  goalmouth_location: 'low-right',
  player: { id: 30, display_name: 'Test', jersey: 9 },
  team: { id: 20, name: 'Home', logo: null },
};

describe('getBallCoordinates', () => {
  test('usa una sola query e restituisce success tipizzato', async () => {
    const { client, from } = clientFor({ data: [validRow], error: null });
    const result = await getBallCoordinates(10, undefined, client);
    expect(from).toHaveBeenCalledTimes(1);
    expect(result.status).toBe('success');
    if (result.status === 'success') expect(result.shots[0]?.xg).toBeCloseTo(0.42);
  });

  test('distingue empty, tableMissing, backend e validation', async () => {
    await expect(
      getBallCoordinates(10, undefined, clientFor({ data: [], error: null }).client),
    ).resolves.toEqual({ status: 'empty', shots: [] });
    await expect(
      getBallCoordinates(
        10,
        undefined,
        clientFor({ data: null, error: { message: 'relation ballcoordinates does not exist' } })
          .client,
      ),
    ).resolves.toEqual({ status: 'tableMissing', shots: [] });
    await expect(
      getBallCoordinates(
        10,
        undefined,
        clientFor({ data: null, error: { message: 'network unavailable' } }).client,
      ),
    ).resolves.toEqual({ status: 'error', shots: [], errorKind: 'backend' });
    await expect(
      getBallCoordinates(10, undefined, clientFor({ data: [{ nope: true }], error: null }).client),
    ).resolves.toEqual({ status: 'error', shots: [], errorKind: 'validation' });
  });

  test('classifica una query annullata senza trasformarla in empty', async () => {
    const abort = new Error('cancelled');
    abort.name = 'AbortError';
    const { client } = clientFor({ data: [], error: null }, abort);
    const result = await getBallCoordinates(10, new AbortController().signal, client);
    expect(result).toEqual({ status: 'error', shots: [], errorKind: 'aborted' });
  });
});
