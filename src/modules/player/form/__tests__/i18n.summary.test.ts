import de from '../i18n/de.json';
import en from '../i18n/en.json';
import es from '../i18n/es.json';
import fr from '../i18n/fr.json';
import itLocale from '../i18n/it.json';
import pt from '../i18n/pt.json';

const expectedSummaryLabels = {
  de: { substitute: 'Eingewechselt', absent: 'Nicht gespielt' },
  en: { substitute: 'Subbed on', absent: 'Did not play' },
  es: { substitute: 'Entró', absent: 'Sin jugar' },
  fr: { substitute: 'Entré en jeu', absent: "N'a pas joué" },
  it: { substitute: 'Subentrato', absent: 'Fuori' },
  pt: { substitute: 'Entrou', absent: 'Não jogou' },
} as const;

const bundles = { de, en, es, fr, it: itLocale, pt } as const;

describe('Player Form summary i18n', () => {
  it.each(Object.entries(expectedSummaryLabels))(
    '%s defines the clarified substitute and absent labels without fallback',
    (locale, expected) => {
      const bundle = bundles[locale as keyof typeof bundles];

      expect(bundle['summary.substitute']).toBe(expected.substitute);
      expect(bundle['summary.absent']).toBe(expected.absent);
    },
  );
});
