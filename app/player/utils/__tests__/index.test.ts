import { translateDetailedPosition, translatePosition } from '../index';

let mockLocale = 'it';

jest.mock('@/core/i18n', () => ({
  getLocale: () => mockLocale,
}));

describe('player utils translations', () => {
  beforeEach(() => {
    mockLocale = 'it';
  });

  it('translates base positions from db values', () => {
    expect(translatePosition('Midfielder')).toBe('Centrocampista');
    expect(translateDetailedPosition('Midfielder')).toBe('Centrocampista');
  });

  it('translates the detailed position names actually used by players in the db', () => {
    expect(translateDetailedPosition('Central Midfield')).toBe('Centr. Centrale');
    expect(translateDetailedPosition('Central Midfielder')).toBe('Centr. Centrale');
    expect(translateDetailedPosition('Left Back')).toBe('Ter. Sinistro');
    expect(translateDetailedPosition('Right Back')).toBe('Ter. Destro');
    expect(translateDetailedPosition('Centre Back')).toBe('Dif. Centrale');
    expect(translateDetailedPosition('Coach')).toBe('Allenatore');
    expect(translateDetailedPosition('Assistant Coach')).toBe('Vice Allenatore');
    expect(translateDetailedPosition('Goalkeeping Coach')).toBe('Allenatore dei Portieri');
    expect(translateDetailedPosition('Caretaker Manager')).toBe('Allenatore ad interim');
  });

  it('keeps long midfield labels compact in other locales too', () => {
    mockLocale = 'en';
    expect(translateDetailedPosition('Central Midfield')).toBe('Central Mid.');
    expect(translateDetailedPosition('Defensive Midfield')).toBe('Defensive Mid.');
    expect(translateDetailedPosition('Attacking Midfield')).toBe('Attacking Mid.');

    mockLocale = 'es';
    expect(translateDetailedPosition('Central Midfielder')).toBe('Centr. central');
    expect(translateDetailedPosition('Centre Back')).toBe('Def. central');
  });
});
