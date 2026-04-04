// File: src/modules/homepage/account/constants/index.ts
// Descrizione: Copy e stringhe per la tab Account.

import { ha } from '../i18n/register';

function createLiveCopy<const T extends Record<string, readonly [string, string]>>(entries: T) {
  return new Proxy({} as { readonly [K in keyof T]: string }, {
    get: (_target, prop: string | symbol) => {
      if (typeof prop !== 'string') return undefined;
      const entry = entries[prop as keyof T];
      return entry ? ha(entry[0], entry[1]) : undefined;
    },
  });
}

export const COPY = createLiveCopy({
  logout: ['logout.label', "Esci dall'Account"],
  logoutConfirmTitle: ['logout.confirmTitle', 'Confermi logout?'],
  logoutConfirmMessage: [
    'logout.confirmMessage',
    'Uscendo verrai reindirizzato alla schermata di login.',
  ],
  logoutCancel: ['logout.cancel', 'Annulla'],
  logoutOk: ['logout.ok', 'Esci'],
  disabled: ['disabled', 'Funzione temporaneamente disabilitata'],
  back: ['back', 'Torna Indietro'],
  home: ['home', 'Home'],
  preferencesSave: ['preferences.save', 'Salva modifiche'],
  preferencesSaved: ['preferences.saved', 'Preferenze salvate'],
  changeEmailTitle: ['email.changeTitle', 'Cambia Email'],
  changeEmailCta: ['email.changeCta', 'Cambia Email'],
  newEmailPlaceholder: ['email.newPlaceholder', 'Nuova email'],
  emailVerifyTitle: ['email.verifyTitle', 'Verifica Email'],
  emailVerifyMessage: [
    'email.verifyMessage',
    'Se necessario, controlla la tua nuova email per confermare il cambio.',
  ],
  changePasswordTitle: ['password.changeTitle', 'Cambia Password'],
  changePasswordCta: ['password.changeCta', 'Cambia Password'],
  newPasswordPlaceholder: ['password.newPlaceholder', 'Nuova password'],
  confirmPasswordPlaceholder: ['password.confirmPlaceholder', 'Conferma password'],
  passwordsMismatchTitle: ['password.mismatchTitle', 'Errore'],
  passwordsMismatchMessage: ['password.mismatchMessage', 'Le password non coincidono'],
  passwordChangedTitle: ['password.changedTitle', 'Password aggiornata'],
  passwordChangedMessage: ['password.changedMessage', 'La tua password è stata aggiornata.'],
  backupCodesTitle: ['backupCodes.title', 'Codici di backup'],
  backupCodesCaption: ['backupCodes.caption', 'Usa un codice se non puoi accedere al 2FA.'],
  backupCodesRegenerateCta: ['backupCodes.regenerateCta', 'Rigenera codici'],
  backupCodesRegeneratedTitle: ['backupCodes.regeneratedTitle', 'Nuovi codici generati'],
  backupCodesRegeneratedMessage: ['backupCodes.regeneratedMessage', 'Salvali in un luogo sicuro.'],
  menuProfileTitle: ['menu.profile.title', 'Profilo Personale'],
  menuProfileSubtitle: ['menu.profile.subtitle', 'Modifica le tue informazioni'],
  menuChangePasswordTitle: ['menu.changePassword.title', 'Cambia Password'],
  menuChangePasswordSubtitle: ['menu.changePassword.subtitle', 'Aggiorna la tua password'],
  menuChangeEmailTitle: ['menu.changeEmail.title', 'Cambia Email'],
  menuChangeEmailSubtitle: ['menu.changeEmail.subtitle', 'Modifica il tuo indirizzo email'],
  menuBackupCodesTitle: ['menu.backupCodes.title', 'Codici di Backup'],
  menuBackupCodesSubtitle: ['menu.backupCodes.subtitle', 'Genera e salva i codici di emergenza'],
  menuDeleteAccountTitle: ['menu.deleteAccount.title', 'Elimina account'],
  menuDeleteAccountSubtitle: [
    'menu.deleteAccount.subtitle',
    'Elimina definitivamente account e dati associati',
  ],
  deleteAccountTitle: ['deleteAccount.title', 'Elimina account'],
  deleteAccountBody: [
    'deleteAccount.body',
    'Questa azione elimina immediatamente il tuo account WinAlyze e i dati associati visibili in questa applicazione. Non può essere annullata.',
  ],
  deleteAccountConfirmationLabel: [
    'deleteAccount.confirmation.label',
    'Scrivi ELIMINA per confermare',
  ],
  deleteAccountConfirmationPlaceholder: ['deleteAccount.confirmation.placeholder', 'ELIMINA'],
  deleteAccountConfirmationError: [
    'deleteAccount.confirmation.error',
    'Scrivi ELIMINA per confermare la cancellazione definitiva.',
  ],
  deleteAccountSubmit: ['deleteAccount.submit', 'Elimina definitivamente'],
  deleteAccountPublicPageHint: [
    'deleteAccount.publicPage.hint',
    'Se non riesci più ad accedere all’app, puoi usare anche la pagina pubblica di supporto.',
  ],
  deleteAccountPublicPageCta: ['deleteAccount.publicPage.cta', 'Apri pagina pubblica'],
  deleteAccountPublicPageError: [
    'deleteAccount.publicPage.error',
    'Impossibile aprire la pagina pubblica in questo momento.',
  ],
  profileTitle: ['profile.title', 'Profilo'],
  birthDateTitle: ['profile.birthDate.title', 'Data di nascita'],
  birthDatePlaceholder: ['profile.birthDate.placeholder', 'GG-MM-YYYY'],
  birthDateMissing: ['profile.birthDate.missing', 'Non impostata'],
  birthDateInvalid: ['profile.birthDate.invalid', 'Data non valida'],
  birthDateCta: ['profile.birthDate.cta', 'Salva data'],
  birthDateSaved: ['profile.birthDate.saved', 'Data di nascita aggiornata'],
  minorBadge: ['profile.badge.minor', 'Accesso limitato'],
  adultBadge: ['profile.badge.adult', '18+'],
  sectionPreferences: ['sections.preferences', 'Preferenze'],
  sectionSecurity: ['sections.security', 'Sicurezza'],
  sectionLegal: ['sections.legal', 'Legale'],
  languageTitle: ['language.title', 'Lingua'],
  languageSubtitle: ['language.subtitle', 'Seleziona la lingua preferita'],
  languagePlaceholder: ['language.placeholder', 'Seleziona una lingua'],
  languageItalian: ['language.it', 'Italiano'],
  languageEnglish: ['language.en', 'Inglese'],
  languageGerman: ['language.de', 'Tedesco'],
  languageFrench: ['language.fr', 'Francese'],
  languageSpanish: ['language.es', 'Spagnolo'],
  languagePortuguese: ['language.pt', 'Portoghese'],
  biometricTitle: ['biometric.title', 'Accesso biometrico'],
  biometricSubtitleEnabled: [
    'biometric.subtitleEnabled',
    "L'accesso biometrico è attivo per questo account.",
  ],
  biometricSubtitleDisabled: [
    'biometric.subtitleDisabled',
    "Attiva l'accesso biometrico per sbloccare più velocemente l'app.",
  ],
  biometricSubtitleUnavailable: [
    'biometric.subtitleUnavailable',
    'Biometria non disponibile su questo dispositivo.',
  ],
  biometricSavedEnabled: ['biometric.savedEnabled', 'Accesso biometrico attivato'],
  biometricSavedDisabled: ['biometric.savedDisabled', 'Accesso biometrico disattivato'],
  legalTerms: ['legal.terms', 'Termini di Servizio'],
  legalPrivacy: ['legal.privacy', 'Privacy Policy'],
  legalResponsible: ['legal.responsible', 'Gioco Responsabile'],
  userUnknownName: ['user.unknownName', 'Utente'],
  demoEmail: ['user.demoEmail', 'demo@winalyze.com'],
  planLabel: ['plan.label', 'Piano'],
  planUnknown: ['plan.unknown', 'Non disponibile'],
  planFreeLabel: ['plan.free', 'Piano Free'],
  genericErrorTitle: ['error.genericTitle', 'Errore'],
  loading: ['loading', 'Caricamento…'],
  emptyTitle: ['empty.title', 'Nessun dato disponibile'],
  emptySubtitle: ['empty.subtitle', 'Non ci sono informazioni da mostrare in questo momento.'],
  emptyCta: ['empty.cta', 'Riprova'],
  errorTitle: ['error.title', 'Si è verificato un errore'],
  errorSubtitle: ['error.subtitle', 'Qualcosa è andato storto. Riprova più tardi.'],
  errorNetwork: ['error.network', 'Problema di connessione. Controlla la rete e riprova.'],
  errorSession: ['error.session', 'Sessione scaduta o non valida. Esegui nuovamente l’accesso.'],
  errorRateLimit: ['error.rateLimit', 'Troppe richieste. Attendi qualche istante e riprova.'],
  retry: ['retry', 'Riprova'],
  themeTitle: ['theme.title', 'Tema'],
  themeSubtitle: ['theme.subtitle', 'Scegli la modalità chiara o scura'],
  themeDark: ['theme.dark', 'Scuro'],
  themeLight: ['theme.light', 'Chiaro'],
} as const);

export const DELETE_ACCOUNT_CONFIRMATION_VALUE = 'ELIMINA' as const;
