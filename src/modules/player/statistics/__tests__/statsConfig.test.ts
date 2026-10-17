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

  it('keeps goalkeeper-only defense metrics out of non-goalkeeper ranking fields', () => {
    const outfieldKeys = buildRankFields('_avg', false).map((field) => String(field.key));
    const goalkeeperKeys = buildRankFields('_avg', true).map((field) => String(field.key));

    expect(outfieldKeys).not.toContain('goals_conceded_avg');
    expect(outfieldKeys).not.toContain('cleansheets_avg');
    expect(goalkeeperKeys).toEqual(
      expect.arrayContaining(['goals_conceded_avg', 'cleansheets_avg']),
    );
  });

  it('includes the expanded useful stat set without expected metrics', () => {
    const fields = buildRankFields('_avg', true);
    const keys = fields.map((field) => String(field.key));

    expect(keys).toContain('big_chances_created_avg');
    expect(keys).toContain('yellow_cards_avg');
    expect(keys).toContain('saves_inside_box_avg');
    expect(keys).not.toContain('expected_goals_avg');
    expect(keys).not.toContain('expected_assists_avg');
  });
});
