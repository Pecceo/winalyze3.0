import {
  INJURY_TYPE_IDS,
  SUSPENDED_TYPE_IDS,
  UNAVAILABLE_TYPE_IDS,
  getUnavailabilityIcon,
  kindFromTypeId,
} from '../utils/icons';
import { toId } from '../utils/normalize';

describe('icons utils', () => {
  it('classifica correttamente i type_id', () => {
    expect(kindFromTypeId(INJURY_TYPE_IDS[0])).toBe('injury');
    expect(kindFromTypeId(SUSPENDED_TYPE_IDS[0])).toBe('suspended');
    expect(kindFromTypeId(UNAVAILABLE_TYPE_IDS[0])).toBe('unavailable');
    expect(kindFromTypeId(999999)).toBe('unknown');
    expect(kindFromTypeId(null)).toBe('unknown');
  });

  it('ritorna icona corretta per ogni categoria', () => {
    expect(getUnavailabilityIcon(INJURY_TYPE_IDS[0])).toBe(23);
    expect(getUnavailabilityIcon(UNAVAILABLE_TYPE_IDS[0])).toBe(1609);
    expect(getUnavailabilityIcon(SUSPENDED_TYPE_IDS[0])).toBe(20);
    expect(getUnavailabilityIcon(999999)).toBeNull();
  });
});

describe('normalize utils', () => {
  it('toId converte number/string e gestisce nullish', () => {
    expect(toId(7)).toBe('7');
    expect(toId('abc')).toBe('abc');
    expect(toId(null)).toBe('');
    expect(toId(undefined)).toBe('');
  });
});
