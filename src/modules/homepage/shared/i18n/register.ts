// File: src/modules/homepage/shared/i18n/register.ts
// Descrizione: Registrazione risorse i18n per le tab della homepage.
// Responsabilità: Aggiungere i bundle it/en nel namespace dedicato.
// Utilizzo: invocato da getHomepageTabs prima di leggere le stringhe.

import i18next from 'i18next';

import { t } from '@/core/i18n';

import de from './de.json';
import en from './en.json';
import es from './es.json';
import fr from './fr.json';
import it from './it.json';
import pt from './pt.json';

export const HOMEPAGE_I18N_NAMESPACE = 'homepage';

let registered = false;

export function registerHomepageI18n() {
  if (registered) return;
  try {
    // Inizializza i18next se non è pronto
    void t('common.vs');
  i18next.addResourceBundle('it', HOMEPAGE_I18N_NAMESPACE, it, true, true);
  i18next.addResourceBundle('en', HOMEPAGE_I18N_NAMESPACE, en, true, true);
  i18next.addResourceBundle('de', HOMEPAGE_I18N_NAMESPACE, de, true, true);
  i18next.addResourceBundle('fr', HOMEPAGE_I18N_NAMESPACE, fr, true, true);
  i18next.addResourceBundle('es', HOMEPAGE_I18N_NAMESPACE, es, true, true);
  i18next.addResourceBundle('pt', HOMEPAGE_I18N_NAMESPACE, pt, true, true);
    registered = true;
  } catch {
    // ignore
  }
}
