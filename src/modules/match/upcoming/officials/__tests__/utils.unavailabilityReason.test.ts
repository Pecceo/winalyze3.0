import { setLocale } from '@/core/i18n';

import {
  translateUnavailabilityReason,
  translateUnavailabilityType,
} from '../utils/unavailabilityReason';

describe('translateUnavailabilityType', () => {
  afterEach(() => {
    setLocale('it');
  });

  it('translates critical sidelined type names in all supported locales', () => {
    expect(translateUnavailabilityType('Meniscus Damage', 'it')).toBe('Danno al menisco');
    expect(translateUnavailabilityType('Meniscus Damage', 'en')).toBe('Meniscus damage');
    expect(translateUnavailabilityType('Meniscus Damage', 'de')).toBe('Meniskusschaden');
    expect(translateUnavailabilityType('Meniscus Damage', 'fr')).toBe('Lésion du ménisque');
    expect(translateUnavailabilityType('Meniscus Damage', 'es')).toBe('Daño en el menisco');
    expect(translateUnavailabilityType('Meniscus Damage', 'pt')).toBe('Lesão no menisco');
  });

  it('translates suspension and unavailable reasons without using injury fallbacks', () => {
    expect(translateUnavailabilityType('Doping Ban', 'it')).toBe('Squalifica per doping');
    expect(translateUnavailabilityType('Doping Ban', 'de')).toBe('Dopingsperre');
    expect(translateUnavailabilityType('Special Leave', 'fr')).toBe('Congé spécial');
    expect(translateUnavailabilityType('No Eligibility', 'es')).toBe('No elegible');
    expect(translateUnavailabilityType('Called Up To National Team', 'pt')).toBe(
      'Convocado para a seleção nacional',
    );
  });

  it('generates localized medical fallbacks for the long tail', () => {
    expect(translateUnavailabilityType('Cervical Vertebra Fracture', 'it')).toBe(
      'Frattura alla schiena',
    );
    expect(translateUnavailabilityType('Cervical Vertebra Fracture', 'de')).toBe(
      'Fraktur (Rücken)',
    );
    expect(translateUnavailabilityType('Cervical Vertebra Fracture', 'es')).toBe(
      'Fractura de espalda',
    );
    expect(translateUnavailabilityType('Cancer', 'it')).toBe('Malattia');
    expect(translateUnavailabilityType('Gunshot Wound', 'es')).toBe('Herida');
    expect(translateUnavailabilityType('Fissure Of The Fibula', 'it')).toBe('Frattura al perone');
    expect(translateUnavailabilityType('Balance Disorder', 'fr')).toBe('Problème');
  });
});

describe('translateUnavailabilityReason', () => {
  it('prefers specific type_name over generic category', () => {
    expect(
      translateUnavailabilityReason({
        typeName: 'Knee Injury',
        category: 'injury',
        kind: 'injury',
        fallback: 'Infortunio',
        locale: 'it',
      }),
    ).toBe('Infortunio al ginocchio');
  });

  it('uses the localized fallback when no useful reason is available', () => {
    expect(
      translateUnavailabilityReason({
        typeName: null,
        category: 'injury',
        kind: 'injury',
        fallback: 'Infortunio',
        locale: 'it',
      }),
    ).toBe('Infortunio');
  });
});
