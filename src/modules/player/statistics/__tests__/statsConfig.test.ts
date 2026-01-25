import { buildRankFields } from '../constants/statsConfig';

describe('statsConfig', () => {
  it('deduplicates repeated fields across sections', () => {
    const fields = buildRankFields('_avg', false);
    const keys = fields.map((field) => String(field.key));
    const occurrences = keys.filter((key) => key === 'accurate_passes_avg').length;
    expect(occurrences).toBe(1);
  });

  it('adds goalkeeper fields when requested', () => {
    const fields = buildRankFields('_avg', true);
    const keys = fields.map((field) => String(field.key));
    expect(keys).toContain('saves_avg');
  });
});
