import { performanceQueryKeys } from '../services/queryKeys';

describe('performanceQueryKeys', () => {
  it('versiona il contratto persistito mantenendo il prefisso di invalidazione', () => {
    const key = performanceQueryKeys.stats.byLeague('135', 'generale', 25646);

    expect(key).toEqual([
      ...performanceQueryKeys.stats.all,
      'v2',
      '135',
      'generale',
      'season',
      25646,
    ]);
  });

  it('distingue stagione e modalità senza oggetti instabili', () => {
    const general = performanceQueryKeys.stats.byLeague('135', 'generale', 25646);
    const home = performanceQueryKeys.stats.byLeague('135', 'casa', 25646);
    const previousSeason = performanceQueryKeys.stats.byLeague('135', 'generale', 25543);

    expect(general).not.toEqual(home);
    expect(general).not.toEqual(previousSeason);
    general.forEach((part) => {
      expect(['string', 'number']).toContain(typeof part);
    });
  });
});
