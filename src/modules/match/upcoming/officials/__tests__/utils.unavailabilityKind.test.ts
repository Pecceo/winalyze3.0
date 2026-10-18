import {
  kindFromCategory,
  kindFromTypeId,
  kindFromTypeName,
  resolveUnavailabilityKind,
  suspensionCardColor,
} from '../utils/icons';

describe('kindFromCategory', () => {
  it('classifies suspensions from card / ban wording', () => {
    expect(kindFromCategory('Yellow Card Suspension')).toBe('suspended');
    expect(kindFromCategory('Red Card Suspension')).toBe('suspended');
    expect(kindFromCategory('Suspended')).toBe('suspended');
    expect(kindFromCategory('Doping Ban')).toBe('suspended');
  });

  it('classifies non-medical absences as unavailable', () => {
    expect(kindFromCategory('Called Up To National Team')).toBe('unavailable');
    expect(kindFromCategory('No Eligibility')).toBe('unavailable');
    expect(kindFromCategory('Doubtful')).toBe('unavailable');
  });

  it('treats the medical long tail as injury', () => {
    expect(kindFromCategory('Hamstring Injury')).toBe('injury');
    expect(kindFromCategory('Cruciate Ligament Tear')).toBe('injury');
    expect(kindFromCategory('Muscle Fatigue')).toBe('injury');
    expect(kindFromCategory('Meniscus Damage')).toBe('injury');
    expect(kindFromCategory('COVID 19')).toBe('injury');
    expect(kindFromCategory('Gunshot Wound')).toBe('injury');
    expect(kindFromCategory('Balance Disorder')).toBe('injury');
  });

  it('returns unknown for empty category', () => {
    expect(kindFromCategory('')).toBe('unknown');
    expect(kindFromCategory(null)).toBe('unknown');
  });
});

describe('kindFromTypeId', () => {
  it('classifies real sidelined ids that were missing from the old compact map', () => {
    expect(kindFromTypeId(696)).toBe('injury');
    expect(kindFromTypeId(561)).toBe('suspended');
    expect(kindFromTypeId(1615)).toBe('suspended');
    expect(kindFromTypeId(1616)).toBe('suspended');
    expect(kindFromTypeId(1682)).toBe('unavailable');
  });

  it('does not treat event/icon ids as sidelined reason ids', () => {
    expect(kindFromTypeId(20)).toBe('unknown');
    expect(kindFromTypeId(21)).toBe('unknown');
    expect(kindFromTypeId(23)).toBe('unknown');
  });
});

describe('kindFromTypeName', () => {
  it('classifies type names when an unseen type_id arrives', () => {
    expect(kindFromTypeName('Tear Of The Lateral Meniscus')).toBe('injury');
    expect(kindFromTypeName('Suspension Through Sports Court')).toBe('suspended');
    expect(kindFromTypeName('Special Leave')).toBe('unavailable');
  });

  it('covers future medical type names from the full type table', () => {
    expect(kindFromTypeName('COVID 19')).toBe('injury');
    expect(kindFromTypeName('Cancer')).toBe('injury');
    expect(kindFromTypeName('Fissure Of The Fibula')).toBe('injury');
    expect(kindFromTypeName('Patella Problems')).toBe('injury');
    expect(kindFromTypeName('Pinched Nerve')).toBe('injury');
    expect(kindFromTypeName('Blood Clot In The Lungs')).toBe('injury');
    expect(kindFromTypeName('Gunshot Wound')).toBe('injury');
    expect(kindFromTypeName('Balance Disorder')).toBe('injury');
    expect(kindFromTypeName('Varicose Vein')).toBe('injury');
  });

  it('does not classify bare card event names as suspensions', () => {
    expect(kindFromTypeName('Redcard')).toBe('unknown');
    expect(kindFromTypeName('Yellow/Red card')).toBe('unknown');
    expect(kindFromTypeName('Red Card Suspension')).toBe('suspended');
  });
});

describe('resolveUnavailabilityKind', () => {
  it('uses category only after type_id and type_name are unavailable', () => {
    expect(resolveUnavailabilityKind('Knee Injury', null)).toBe('injury');
    expect(resolveUnavailabilityKind(null, 696)).toBe('injury');
    expect(resolveUnavailabilityKind(null, 561)).toBe('suspended');
    expect(resolveUnavailabilityKind('Suspended', 20, 'Redcard')).toBe('suspended');
  });

  it('lets explicit type_id/type_name override noisy categories', () => {
    expect(resolveUnavailabilityKind('suspended', 1614, 'Special Leave')).toBe('unavailable');
    expect(resolveUnavailabilityKind(null, 696, 'Meniscus Damage')).toBe('injury');
  });
});

describe('suspensionCardColor', () => {
  it('is yellow only when the wording says so', () => {
    expect(suspensionCardColor('Yellow Card Suspension')).toBe('yellow');
    expect(suspensionCardColor('Red Card Suspension')).toBe('red');
    expect(suspensionCardColor('Suspended')).toBe('red');
  });
});
