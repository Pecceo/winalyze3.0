import { translateDetailedPosition, translatePosition } from '../index';

jest.mock('@/core/i18n', () => ({
  getLocale: () => 'it',
}));

describe('player utils translations', () => {
  it('translates base positions from db values', () => {
    expect(translatePosition('Midfielder')).toBe('Centrocampista');
    expect(translateDetailedPosition('Midfielder')).toBe('Centrocampista');
  });

  it('translates the detailed position names actually used by players in the db', () => {
    expect(translateDetailedPosition('Central Midfield')).toBe('Centrocampista Centrale');
    expect(translateDetailedPosition('Central Midfielder')).toBe('Centrocampista Centrale');
    expect(translateDetailedPosition('Coach')).toBe('Allenatore');
    expect(translateDetailedPosition('Assistant Coach')).toBe('Vice Allenatore');
    expect(translateDetailedPosition('Goalkeeping Coach')).toBe('Allenatore dei Portieri');
    expect(translateDetailedPosition('Caretaker Manager')).toBe('Allenatore ad interim');
  });
});
