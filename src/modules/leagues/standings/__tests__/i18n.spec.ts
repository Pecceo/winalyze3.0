import { STANDING_RULES } from '../constants/standingRules';
import de from '../i18n/de.json';
import en from '../i18n/en.json';
import es from '../i18n/es.json';
import fr from '../i18n/fr.json';
import italian from '../i18n/it.json';
import pt from '../i18n/pt.json';

const bundles = { de, en, es, fr, italian, pt };
const sortLabelKeys = [
  'position',
  'played',
  'won',
  'draw',
  'lost',
  'goalsFor',
  'goalsAgainst',
  'goalDifference',
  'points',
  'formPoints',
] as const;
describe('standings translations', () => {
  it.each(Object.entries(bundles))(
    '%s covers the new controls and rule labels',
    (_locale, bundle) => {
      expect(bundle.view.simple).toBeTruthy();
      expect(bundle.view.full).toBeTruthy();
      expect(bundle.view.switchToSimple).toBeTruthy();
      expect(bundle.view.switchToFull).toBeTruthy();
      expect(bundle.context.group).toBeTruthy();
      expect(bundle.context.championshipGroup).toBeTruthy();
      expect(bundle.context.relegationGroup).toBeTruthy();
      expect(bundle.context.easternConference).toBeTruthy();
      expect(bundle.context.westernConference).toBeTruthy();
      expect(bundle.sort.defaultStandings).toBeTruthy();
      expect(bundle.sort.defaultView).toBeTruthy();

      for (const key of sortLabelKeys) {
        expect(bundle.sort[key]).toBeTruthy();
      }
      expect('lastFive' in bundle.table).toBe(false);
      expect('scoreOrder' in bundle.table).toBe(false);
      for (const rule of Object.values(STANDING_RULES)) {
        const key = rule.labelKey.replace(/^rules\./, '') as keyof typeof bundle.rules;
        expect(bundle.rules[key]).toBeTruthy();
      }
      expect('scrollHint' in bundle.table).toBe(false);
    },
  );
});
