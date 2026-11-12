import { personalCountries } from '../services/personalCountries';
describe('personal country catalogue', () => {
  it('keeps original IDs, localizes verified territories, excludes aggregates and unknown codes', () => {
    const values = personalCountries(
      [
        { id: 251, name: 'Italy', code: 'IT', flagImage: null },
        { id: 41, name: 'Europe', code: 'EU', flagImage: null },
        { id: 999, name: 'World', code: '', flagImage: null },
      ],
      'it',
    );
    expect(values).toEqual([{ id: 251, name: 'Italia', code: 'IT', flagImage: null }]);
  });
});

it('does not mislabel UK subdivisions or silently reassign legacy Virgin Islands IDs', () => {
  expect(
    personalCountries(
      [
        { id: 462, name: 'England', code: 'EN', flagImage: null },
        { id: 491, name: 'Northern Ireland', code: 'GB', flagImage: null },
        { id: 1161, name: 'Scotland', code: 'GB', flagImage: null },
        { id: 870106, name: 'British Virgin Islands', code: 'VI', flagImage: null },
      ],
      'it',
    ).map(({ id, name }) => ({ id, name })),
  ).toEqual([
    { id: 462, name: 'Inghilterra' },
    { id: 491, name: 'Irlanda del Nord' },
    { id: 1161, name: 'Scozia' },
  ]);
});
