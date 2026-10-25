import { createHash } from 'node:crypto';

import approved from '../lib/a2ApprovedPalettes.json';
import tokens from '../lib/a2VisualTokens.json';
import {
  A2_APPROVED_GRADIENTS,
  normalizeCardHex,
  resolvePremiumLeaguePalette,
} from '../lib/leagueCardPremiumPalette';

describe('A2 approved registry', () => {
  it('covers the exact 30 IDs, with 60 valid frozen HEX values and all geometries', () => {
    expect(createHash('sha256').update(JSON.stringify(approved)).digest('hex')).toBe(
      '3198d5fcc13db8777f5d8d316fa4d692ee2ce106ace73788061d1d79edfb3be3',
    );
    expect(approved.leagues).toHaveLength(30);
    expect(new Set(approved.leagues.map((row) => row.id)).size).toBe(30);
    expect(Object.keys(tokens.leagues).sort()).toEqual(Object.keys(A2_APPROVED_GRADIENTS).sort());
    for (const row of approved.leagues) {
      expect(row.gradient_start_color).toMatch(/^#[0-9A-F]{6}$/);
      expect(row.gradient_end_color).toMatch(/^#[0-9A-F]{6}$/);
      expect(resolvePremiumLeaguePalette({ id: row.id })).toEqual({
        gradientStartColor: row.gradient_start_color,
        gradientEndColor: row.gradient_end_color,
        logoBackplateColor: null,
      });
    }
  });

  it.each([
    ['244', '#2869A2', '#102243'],
    ['85', '#EAF6FF', '#719EC0'],
    ['208', '#D7FFF0', '#72ACA9'],
  ])('keeps final variant A for %s despite stale optional DB fields', (id, start, end) => {
    expect(
      resolvePremiumLeaguePalette({
        id,
        gradientStartColor: '#000000',
        gradientEndColor: '#FFFFFF',
        logoBackplateColor: '#FFFFFF',
      }),
    ).toEqual({
      gradientStartColor: start,
      gradientEndColor: end,
      logoBackplateColor: null,
    });
    expect(A2_APPROVED_GRADIENTS['82']).not.toEqual(A2_APPROVED_GRADIENTS['85']);
  });

  it('freezes all seven Round 5 geometries independently of formatting', () => {
    const geometries: Record<string, unknown> = tokens.leagues;
    const seven = ['8', '564', '384', '82', '301', '72', '462'].map((id) => geometries[id]);
    expect(createHash('sha256').update(JSON.stringify(seven)).digest('hex')).toBe(
      '8bb79a3ba43f84c13ba38efda6c017ed194261f6259b6c6e3b9a58b0b8a1310e',
    );
  });

  it('normalizes optional values without accepting malformed colors', () => {
    expect(normalizeCardHex(' abc ')).toBe('#AABBCC');
    expect(normalizeCardHex('#abcdef')).toBe('#ABCDEF');
    for (const value of [null, undefined, 23, '', '#12345G', 'red'])
      expect(normalizeCardHex(value)).toBeUndefined();
  });

  it('keeps unknown leagues visible with complete optional pair or legacy/neutral fallback', () => {
    expect(
      resolvePremiumLeaguePalette({
        id: 'unknown',
        gradientStartColor: '#abc',
        gradientEndColor: '123456',
      }),
    ).toMatchObject({ gradientStartColor: '#AABBCC', gradientEndColor: '#123456' });
    expect(
      resolvePremiumLeaguePalette({
        id: 'unknown',
        legacyColor: '#abc',
        gradientStartColor: '#123456',
      }),
    ).toEqual(resolvePremiumLeaguePalette({ id: 'unknown', legacyColor: '#abc' }));
    expect(resolvePremiumLeaguePalette({ id: 'unknown', legacyColor: 'invalid' })).toEqual(
      resolvePremiumLeaguePalette({ id: 'unknown' }),
    );
    expect(resolvePremiumLeaguePalette({ id: 'toString' })).toEqual(
      resolvePremiumLeaguePalette({ id: 'unknown' }),
    );
  });
});
